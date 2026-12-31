import { useLocation } from "@remix-run/react"
import { Volume2Icon, VolumeXIcon, XIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import {
  fetchClockOffset,
  getNewYearPhase,
  getPreviewSeconds,
  NEW_YEAR_AT,
  type NewYearPhase,
} from "~/components/new-year/new-year-clock"
import { NewYearFireworks } from "~/components/new-year/new-year-fireworks"
import { NEW_YEAR_MESSAGES } from "~/components/new-year/new-year-messages"
import { newYearSound } from "~/components/new-year/new-year-sound"
import { getPathLocale } from "~/utils/locale-path"

const SHOWN_KEY = "aip-new-year-2027-shown"

const wasShown = () => {
  try {
    return window.localStorage.getItem(SHOWN_KEY) !== null
  } catch {
    return false
  }
}

/**
 * 年越しのカウントダウン（残り 1 分から）と、0:00 の花火。
 * 下の画面の操作は止めない（押せるのは音と閉じるボタンだけ）
 */
export function NewYearCountdown() {
  const { pathname } = useLocation()
  const messages = NEW_YEAR_MESSAGES[getPathLocale(pathname)]
  const [phase, setPhase] = useState<NewYearPhase>({ type: "waiting" })
  const [isClosed, setIsClosed] = useState(false)
  const [hasSound, setHasSound] = useState(false)
  const [isMotionReduced, setIsMotionReduced] = useState(false)
  const lastSecondRef = useRef(0)

  useEffect(() => {
    setIsMotionReduced(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    )
    const preview = getPreviewSeconds(window.location.search)
    if (preview === null && wasShown()) return

    let isActive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const start = (offset: number) => {
      if (!isActive) return
      const openedAt = Date.now() + offset
      const target = preview === null ? NEW_YEAR_AT : openedAt + preview * 1000
      const update = () => {
        const now = Date.now() + offset
        const next = getNewYearPhase(now, target, openedAt)
        setPhase(next)
        if (
          next.type === "counting" &&
          next.seconds <= 10 &&
          next.seconds !== lastSecondRef.current
        ) {
          lastSecondRef.current = next.seconds
          newYearSound.tick(next.seconds === 1)
        }
        if (next.type === "over") {
          if (preview === null) {
            try {
              window.localStorage.setItem(SHOWN_KEY, "1")
            } catch {
              // 保存できなければ、読み込み直したときにもう一度出るだけ
            }
          }
          return
        }
        // 秒の変わり目に合わせる
        const rest = (target - now) % 1000
        timer = setTimeout(update, (rest > 0 ? rest : 1000 + rest) + 5)
      }
      update()
    }
    if (preview === null) fetchClockOffset().then(start)
    else start(0)

    return () => {
      isActive = false
      clearTimeout(timer)
      newYearSound.disable()
    }
  }, [])

  const isVisible =
    !isClosed && (phase.type === "counting" || phase.type === "celebrating")
  if (!isVisible) return null

  const toggleSound = () => {
    if (hasSound) newYearSound.disable()
    else newYearSound.enable()
    setHasSound(!hasSound)
  }
  const close = () => {
    newYearSound.disable()
    setIsClosed(true)
  }

  const SoundIcon = hasSound ? Volume2Icon : VolumeXIcon
  const isFinal = phase.type === "counting" && phase.seconds <= 10

  return (
    <div className="pointer-events-none fixed inset-0 z-[190] overflow-hidden">
      {phase.type === "celebrating" && (
        <>
          <div className="fade-in absolute inset-0 animate-in bg-[#070618]/70 duration-700" />
          {!isMotionReduced && <NewYearFireworks />}
          <output className="fade-in zoom-in-90 absolute inset-0 flex animate-in flex-col items-center justify-center gap-3 px-4 text-center text-white duration-700">
            <span className="bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500 bg-clip-text font-black text-8xl text-transparent tabular-nums drop-shadow-lg md:text-9xl">
              2027
            </span>
            <span className="font-bold text-xl drop-shadow md:text-3xl">
              {messages.greeting}
            </span>
            <span className="font-bold text-lg drop-shadow md:text-2xl">
              {messages.thanks}
            </span>
          </output>
        </>
      )}
      {isFinal && (
        <div
          key={phase.seconds}
          aria-hidden
          className="zoom-in-150 fade-in absolute inset-0 flex animate-in items-center justify-center duration-300 motion-reduce:animate-none"
        >
          <span
            className="font-black text-[11rem] text-amber-300 tabular-nums leading-none md:text-[18rem]"
            style={{
              WebkitTextStroke: "3px #7c2d12",
              textShadow: "0 6px 30px rgb(0 0 0 / 0.55)",
            }}
          >
            {phase.seconds}
          </span>
        </div>
      )}
      <div className="absolute inset-x-0 top-16 flex justify-center px-3">
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-amber-300/60 bg-[#1b1440]/95 py-1 pr-1 pl-4 text-white shadow-xl">
          {phase.type === "counting" && (
            <span role="timer" className="mr-1 text-sm">
              {messages.until}{" "}
              <b className="inline-block min-w-8 text-center text-amber-300 text-xl tabular-nums">
                {phase.seconds}
              </b>
              {messages === NEW_YEAR_MESSAGES.ja ? "秒" : "s"}
            </span>
          )}
          <button
            type="button"
            aria-pressed={hasSound}
            onClick={toggleSound}
            className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs hover:bg-white/25"
          >
            <SoundIcon aria-hidden className="size-4" />
            {hasSound ? messages.soundOff : messages.soundOn}
          </button>
          <button
            type="button"
            aria-label={messages.close}
            onClick={close}
            className="rounded-full p-2 hover:bg-white/15"
          >
            <XIcon aria-hidden className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
