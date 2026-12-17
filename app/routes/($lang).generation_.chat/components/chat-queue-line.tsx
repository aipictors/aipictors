import { useLingui } from "@lingui/react/macro"
import { ArrowRightIcon, ClockIcon, CrownIcon, UsersIcon } from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { Link } from "~/lib/app/locale-router"
import {
  estimateQueueSeconds,
  nextQueueSlots,
  type QueueSlot,
  removeLeft,
} from "~/routes/($lang).generation_.chat/utils/queue-line-slots"
import { GenerationQueryContext } from "~/routes/($lang).generation._index/contexts/generation-query-context"
import {
  trackGrowthEvent,
  trackGrowthEventOnce,
} from "~/utils/track-growth-event"

type Props = {
  /** 自分を含む待ち人数（viewer.imageGenerationWaitCount） */
  count: number
}

/** 並べて見せる最大の人数（それより多いときは「+N」） */
const MAX_VISIBLE = 7

/** 先頭が抜けていく・残りが詰まる時間（ms） */
const SHIFT_MS = 700

/** 1 人の大きさと、隣との間隔（重ねて密着させる） */
const SPRITE_WIDTH = 84
const SPRITE_HEIGHT = 96
const STEP = 58
/** 幅が狭い（スマホ）ときはもっと詰めて重ねる */
const NARROW_STEP = 46
const NARROW_WIDTH = 420

/** 「+N」を置く幅 */
const OVERFLOW_BADGE_WIDTH = 40

/** 1 人ずつの絵（id の順にくり返す）。先頭（id 0）は手を振っている */
const POSES = [
  "wave",
  "book",
  "mug",
  "sleep",
  "game",
  "phone",
  "draw",
  "yawn",
] as const

const poseOf = (id: number) => POSES[id % POSES.length]

const toPoseUrl = (pose: string) => `/images/pictor-chan/queue/${pose}.webp`

/**
 * 生成の順番待ち（会話の生成タスクの下）。待っている人の数だけ SD のぴくたーちゃんが横に並び、
 * 先頭が終わると左へ抜けて残りが詰まる。カードにはせず会話の流れの一部として出す
 * 無料・ライトの人には、待たずに作れるプランの案内を添える
 */
export function ChatQueueLine(props: Props) {
  const { t } = useLingui()
  const data = useContext(GenerationQueryContext)
  const passType = data.currentPass?.type ?? null

  // 並べられる人数は幅で決める（スマホでは少なめ。残りは「+N」）
  const lineRef = useRef<HTMLDivElement>(null)
  const [maxVisible, setMaxVisible] = useState(MAX_VISIBLE)
  const [step, setStep] = useState(STEP)
  useEffect(() => {
    const element = lineRef.current
    if (!element || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => {
      const width = element.clientWidth
      const nextStep = width < NARROW_WIDTH ? NARROW_STEP : STEP
      const room = width - 8 - SPRITE_WIDTH - OVERFLOW_BADGE_WIDTH
      setStep(nextStep)
      setMaxVisible(
        Math.max(1, Math.min(MAX_VISIBLE, Math.floor(room / nextStep) + 1)),
      )
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const idRef = useRef(0)
  const takeId = () => idRef.current++
  const [slots, setSlots] = useState<QueueSlot[]>(() =>
    nextQueueSlots([], Math.min(props.count, MAX_VISIBLE), takeId),
  )

  // 人数が減ったら先頭から抜けていき、抜け終わったら列から外す（幅で見せる人数は描くときに絞る）
  useEffect(() => {
    setSlots((prev) =>
      nextQueueSlots(prev, Math.min(props.count, MAX_VISIBLE), takeId),
    )
  }, [props.count])

  const hasLeaving = slots.some((slot) => slot.isLeaving)
  useEffect(() => {
    if (!hasLeaving) return
    const timer = setTimeout(() => setSlots(removeLeft), SHIFT_MS)
    return () => clearTimeout(timer)
  }, [hasLeaving])

  // 見ている間に列が進んだ速さ（1 人あたりの秒数）
  const progressRef = useRef({
    count: props.count,
    firstAt: Date.now(),
    moved: 0,
  })
  const [secondsPerPerson, setSecondsPerPerson] = useState<number | null>(null)
  useEffect(() => {
    const record = progressRef.current
    const now = Date.now()
    if (props.count < record.count) {
      record.moved += record.count - props.count
      // 2 人以上進んだら、その平均を目安にする（1 回だけだと偶然の差が大きい）
      if (record.moved >= 2) {
        setSecondsPerPerson((now - record.firstAt) / 1000 / record.moved)
      }
    }
    record.count = props.count
  }, [props.count])

  const workingGpus = useWorkingGpus()

  const seconds = estimateQueueSeconds({
    count: props.count,
    observedSecondsPerPerson: secondsPerPerson,
    workingGpus,
  })
  const minutes = Math.max(1, Math.ceil(seconds / 60))

  // スタンダード・プレミアムはもう最優先なので案内しない
  const upsell =
    passType === null ? "free" : passType === "LITE" ? "lite" : null

  useEffect(() => {
    if (upsell === null) return
    trackGrowthEventOnce("gen_wait_view", `chat_queue_${upsell}`)
  }, [upsell])

  const visibleCount = Math.min(
    maxVisible,
    slots.filter((slot) => !slot.isLeaving).length,
  )
  const overflow = Math.max(0, props.count - visibleCount)
  let position = 0

  return (
    <div
      className="mt-3 space-y-2.5"
      data-testid="chat-queue-line"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1.5">
          <UsersIcon className="size-4 text-violet-500" />
          {t`待ち人数`}
          <span className="inline-flex items-baseline gap-0.5">
            <span
              key={props.count}
              className="inline-block font-bold text-lg tabular-nums leading-none motion-safe:animate-[queue-count_0.45s_ease-out]"
            >
              {props.count}
            </span>
            {t({ message: `人`, context: "people" })}
          </span>
        </span>
        <span aria-hidden className="h-4 w-px bg-border" />
        <span className="inline-flex items-center gap-1.5">
          <ClockIcon className="size-4 text-violet-500" />
          {t`推定`}
          <span className="font-bold tabular-nums">{t`約${minutes}分`}</span>
        </span>
      </div>

      <div
        ref={lineRef}
        className="relative h-24 overflow-hidden pl-2"
        aria-hidden
      >
        {slots.map((slot) => {
          const index = slot.isLeaving ? 0 : position++
          if (index >= maxVisible) return null
          const isHead = !slot.isLeaving && index === 0
          const pose = poseOf(slot.id)
          return (
            <div
              key={slot.id}
              className="absolute bottom-0 motion-safe:animate-[queue-in_0.5s_ease-out]"
              style={{
                left: `${8 + index * step}px`,
                width: SPRITE_WIDTH,
                height: SPRITE_HEIGHT,
                // 抜ける人は左へ 1 人分すべりながら消え、残りは left の変化で詰まる
                transform: slot.isLeaving
                  ? "translateX(-100%)"
                  : "translateX(0)",
                opacity: slot.isLeaving ? 0 : 1,
                transition: `left ${SHIFT_MS}ms cubic-bezier(.22,.8,.3,1), transform ${SHIFT_MS}ms ease-in, opacity ${SHIFT_MS}ms ease-in`,
                // 左の人が手前（右の人の髪に重なる）
                zIndex: MAX_VISIBLE + 1 - index,
              }}
            >
              {isHead && (
                <span className="absolute top-2 left-0 z-10 flex flex-col gap-1 motion-safe:animate-[queue-spark_1.2s_ease-in-out_infinite]">
                  <span className="block h-1 w-3 rotate-[-35deg] rounded-full bg-amber-400" />
                  <span className="block h-1 w-3.5 rotate-[-10deg] rounded-full bg-amber-400" />
                </span>
              )}
              {pose === "sleep" && !slot.isLeaving && (
                <span className="absolute top-0 right-3 z-10 font-bold text-violet-400 text-xs motion-safe:animate-[queue-zzz_2.4s_ease-in-out_infinite]">
                  z
                </span>
              )}
              <img
                src={toPoseUrl(pose)}
                alt=""
                width={SPRITE_WIDTH}
                height={SPRITE_HEIGHT}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="size-full select-none object-contain object-bottom"
                style={{
                  transformOrigin: "50% 100%",
                  animation: slot.isLeaving
                    ? undefined
                    : `${idleOf(pose)} ${2.4 + (slot.id % 3) * 0.5}s ease-in-out ${(slot.id % 4) * 0.3}s infinite`,
                }}
              />
            </div>
          )
        })}
        {overflow > 0 && (
          <span
            className="absolute bottom-4 rounded-full bg-muted px-2 py-0.5 font-bold text-muted-foreground text-xs tabular-nums"
            style={{
              left: `${8 + (visibleCount - 1) * step + SPRITE_WIDTH + 6}px`,
              transition: `left ${SHIFT_MS}ms ease-out`,
            }}
          >
            +{overflow}
          </span>
        )}
      </div>

      {upsell !== null && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-gradient-to-r from-violet-50 to-fuchsia-50 px-3 py-2.5 dark:from-violet-950/40 dark:to-fuchsia-950/40">
          <CrownIcon className="size-5 shrink-0 text-violet-500" />
          <div className="min-w-0 flex-1 basis-[calc(100%-2rem)] sm:basis-auto">
            <p className="font-bold text-sm">{t`待ち時間をスキップしませんか？`}</p>
            <p className="text-muted-foreground text-xs">
              {upsell === "free"
                ? t`有料プランなら、待ち時間なしで優先的に生成できます。`
                : t`スタンダード以上なら、待ち時間なしで最優先で生成できます。`}
            </p>
          </div>
          <Link
            to="/plus#plans"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackGrowthEvent("gen_wait_click", `chat_queue_${upsell}`)
            }
            className="ml-8 inline-flex shrink-0 items-center gap-1 rounded-full sm:ml-0 bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-2 font-bold text-white text-xs hover:opacity-90"
            data-testid="chat-queue-plan-link"
          >
            {t`プランを確認する`}
            <ArrowRightIcon className="size-3.5" />
          </Link>
        </div>
      )}

      <style>
        {"@keyframes queue-in{0%{opacity:0;transform:translateX(16px)}100%{opacity:1;transform:translateX(0)}}" +
          "@keyframes queue-count{0%{transform:translateY(-60%);opacity:0}100%{transform:translateY(0);opacity:1}}" +
          "@keyframes queue-spark{0%,100%{opacity:1;transform:translate(0,0)}50%{opacity:.4;transform:translate(-2px,-1px)}}" +
          "@keyframes queue-zzz{0%{opacity:0;transform:translate(0,4px)}30%{opacity:1}100%{opacity:0;transform:translate(6px,-10px)}}" +
          "@keyframes queue-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}" +
          "@keyframes queue-breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.025,.985)}}" +
          "@keyframes queue-sway{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}" +
          "@media (prefers-reduced-motion:reduce){[data-testid=chat-queue-line] img{animation:none!important}}"}
      </style>
    </div>
  )
}

/** 待っている間の動き（寝ている子は息をするだけ、本の子はゆらゆら、ほかは小さく弾む） */
const idleOf = (pose: string) =>
  pose === "sleep"
    ? "queue-breathe"
    : pose === "book" || pose === "draw" || pose === "game"
      ? "queue-sway"
      : "queue-bob"

/** 生成できる GPU の台数（推定の目安。API 側で 20 秒キャッシュしている） */
function useWorkingGpus() {
  const [working, setWorking] = useState<number | null>(null)
  useEffect(() => {
    let isCancelled = false
    fetch("/api/generation/status")
      .then(async (response) => {
        if (!response.ok) return
        const body = (await response.json()) as {
          data: { working: number } | null
        }
        if (!isCancelled && body.data && body.data.working > 0) {
          setWorking(body.data.working)
        }
      })
      .catch(() => {})
    return () => {
      isCancelled = true
    }
  }, [])
  return working
}
