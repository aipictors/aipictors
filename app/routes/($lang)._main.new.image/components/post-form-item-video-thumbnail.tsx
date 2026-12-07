import { useLingui } from "@lingui/react/macro"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ImageIcon,
  SkipBackIcon,
  SkipForwardIcon,
} from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { cn } from "~/lib/utils"
import {
  captureVideoFrameAt,
  drawVideoFrame,
} from "~/utils/capture-video-thumbnail"

/** 1 コマ送りの幅（秒）。多くの動画は 30fps 前後なので 1/30 秒にする */
const FRAME_STEP_SECONDS = 1 / 30

/** コマの帯に並べる見本の数 */
const STRIP_FRAME_COUNT = 10

type Props = {
  /** 動画の URL（選んだファイルの blob: か、投稿済みの動画の https:） */
  videoSrc: string
  /** いまのサムネイル（DataURL か https:） */
  thumbnailSrc: string | null
  /** コマを選んだとき。DataURL（PNG）と、そのコマの時刻（秒） */
  onSelect(dataUrl: string, timeSeconds: number): void
}

/**
 * 動画のサムネイル（一覧に出る画像）。いまのサムネイルと「コマを選ぶ」ボタン
 */
export function PostFormItemVideoThumbnail(props: Props) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)
  const [selectedTime, setSelectedTime] = useState<number | null>(null)

  return (
    <div className="flex items-center gap-3 border-zinc-700 border-t px-4 py-3 text-white">
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="relative size-20 shrink-0 overflow-hidden rounded-md border border-zinc-600 bg-zinc-900 transition hover:border-clear-bright-blue focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-clear-bright-blue"
        aria-label={t`サムネイルにするコマを選ぶ`}
      >
        {props.thumbnailSrc ? (
          <img
            src={props.thumbnailSrc}
            alt=""
            className="size-full object-cover"
          />
        ) : (
          <ImageIcon className="m-auto size-6 text-zinc-500" />
        )}
      </button>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-sm">{t`サムネイル`}</p>
        <p className="text-xs text-zinc-300">
          {selectedTime === null
            ? t`一覧に表示される画像です。ネタバレしないコマを選べます`
            : t`${formatTime(selectedTime)} のコマを使います`}
        </p>
      </div>
      <Button
        type="button"
        variant="secondary"
        className="h-10 shrink-0"
        onClick={() => setIsOpen(true)}
      >
        {t`コマを選ぶ`}
      </Button>
      <VideoFramePickerDialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        videoSrc={props.videoSrc}
        initialTime={selectedTime}
        onSelect={(dataUrl, time) => {
          setSelectedTime(time)
          props.onSelect(dataUrl, time)
          setIsOpen(false)
        }}
      />
    </div>
  )
}

type DialogProps = {
  isOpen: boolean
  onOpenChange(isOpen: boolean): void
  videoSrc: string
  initialTime: number | null
  onSelect(dataUrl: string, timeSeconds: number): void
}

/**
 * サムネイルにするコマを選ぶ画面
 * - 大きなプレビューと、動画のコマを並べた帯。帯を指やマウスでなぞると、その位置のコマに切り替わる
 * - 1 コマ送り・先頭・最後のボタン（指で押しやすい大きさ）
 * - PC は ← → で 1 コマ、Shift と一緒に押すと 1 秒、Enter で決定
 */
function VideoFramePickerDialog(props: DialogProps) {
  const { t } = useLingui()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  // ダイアログの中身はポータルで後から付くので、video が付いたことを state で知る
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(
    null,
  )
  const stripRef = useRef<HTMLDivElement>(null)
  const [duration, setDuration] = useState(0)
  const [time, setTime] = useState(0)
  const [isReady, setIsReady] = useState(false)
  const [isCapturing, setIsCapturing] = useState(false)
  const [stripFrames, setStripFrames] = useState<(string | null)[]>(
    Array(STRIP_FRAME_COUNT).fill(null),
  )
  const [aspect, setAspect] = useState(16 / 9)
  const attachVideo = useCallback((element: HTMLVideoElement | null) => {
    videoRef.current = element
    setVideoElement(element)
  }, [])
  const pendingSeek = useRef<number | null>(null)
  const isSeeking = useRef(false)
  const draggingPointer = useRef<number | null>(null)

  const isRemote = props.videoSrc.startsWith("http")

  // シークを 1 つずつ流す（なぞっている間に何十回も currentTime を変えると、スマホで絵が追いつかない）
  const seek = useCallback((next: number) => {
    const video = videoRef.current
    if (!video || !Number.isFinite(video.duration)) return
    const clamped = Math.min(Math.max(next, 0), Math.max(video.duration - 0.01, 0))
    setTime(clamped)
    pendingSeek.current = clamped
    if (isSeeking.current) return
    const run = () => {
      const target = pendingSeek.current
      if (target === null) {
        isSeeking.current = false
        return
      }
      pendingSeek.current = null
      isSeeking.current = true
      const done = () => {
        video.removeEventListener("seeked", done)
        window.clearTimeout(timer)
        run()
      }
      const timer = window.setTimeout(done, 1500)
      video.addEventListener("seeked", done)
      video.currentTime = target
    }
    run()
  }, [])

  // 開いたら動画を読み込み、前に選んだコマ（なければ先頭）を出す
  useEffect(() => {
    if (!props.isOpen) {
      setIsReady(false)
      return
    }
    const video = videoElement
    if (!video) return
    const onLoaded = () => {
      setDuration(video.duration)
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        setAspect(video.videoWidth / video.videoHeight)
      }
      setIsReady(true)
      // Safari は一度も再生していない動画だと、シークしても絵が出ないことがあるので、一瞬だけ再生して止める
      video
        .play()
        .then(() => video.pause())
        .catch(() => {})
        .finally(() => seek(props.initialTime ?? 0))
    }
    if (video.readyState >= 1) {
      onLoaded()
    } else {
      video.addEventListener("loadedmetadata", onLoaded, { once: true })
    }
    return () => video.removeEventListener("loadedmetadata", onLoaded)
  }, [props.isOpen, props.videoSrc, videoElement])

  // コマの帯の見本を、別の video で順に撮る（プレビューの位置を動かさない）
  useEffect(() => {
    if (!props.isOpen || !isReady || duration <= 0) return
    let isCancelled = false
    const video = document.createElement("video")
    video.preload = "auto"
    video.muted = true
    video.playsInline = true
    if (isRemote) video.crossOrigin = "anonymous"
    video.src = props.videoSrc
    const frames: (string | null)[] = Array(STRIP_FRAME_COUNT).fill(null)
    setStripFrames([...frames])
    void (async () => {
      await new Promise<void>((resolve) => {
        if (video.readyState >= 1) resolve()
        else video.addEventListener("loadedmetadata", () => resolve(), { once: true })
      })
      for (let index = 0; index < STRIP_FRAME_COUNT; index++) {
        if (isCancelled) return
        const at = (duration * (index + 0.5)) / STRIP_FRAME_COUNT
        try {
          frames[index] = await captureVideoFrameAt(video, at, {
            maxWidth: 160,
            type: "image/jpeg",
            quality: 0.7,
          })
          if (!isCancelled) setStripFrames([...frames])
        } catch {
          // 撮れないコマは空のまま（帯の操作には影響しない）
        }
      }
    })()
    return () => {
      isCancelled = true
      video.removeAttribute("src")
      video.load()
    }
  }, [props.isOpen, isReady, duration, props.videoSrc])

  const timeFromPointer = (clientX: number) => {
    const strip = stripRef.current
    if (!strip || duration <= 0) return 0
    const rect = strip.getBoundingClientRect()
    const ratio = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1)
    return ratio * duration
  }

  const decide = async () => {
    const video = videoRef.current
    if (!video || isCapturing) return
    setIsCapturing(true)
    try {
      // なぞった直後でまだシークが終わっていないときは、終わるのを待ってから撮る
      const target = pendingSeek.current ?? time
      const dataUrl =
        isSeeking.current || Math.abs(video.currentTime - target) > 0.001
          ? await captureVideoFrameAt(video, target)
          : drawVideoFrame(video)
      props.onSelect(dataUrl, target)
    } catch {
      toast(t`このコマを読み込めませんでした。別のコマでお試しください`)
    } finally {
      setIsCapturing(false)
    }
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!isReady) return
    const step = event.shiftKey ? 1 : FRAME_STEP_SECONDS
    if (event.key === "ArrowLeft") {
      event.preventDefault()
      seek(time - step)
    } else if (event.key === "ArrowRight") {
      event.preventDefault()
      seek(time + step)
    } else if (event.key === "Home") {
      event.preventDefault()
      seek(0)
    } else if (event.key === "End") {
      event.preventDefault()
      seek(duration)
    } else if (
      event.key === "Enter" &&
      !(event.target instanceof HTMLButtonElement)
    ) {
      event.preventDefault()
      void decide()
    }
  }

  const playheadRatio = duration > 0 ? time / duration : 0

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onOpenChange}>
      <DialogContent
        className="flex max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-3xl flex-col gap-3 p-3 sm:p-5"
        onKeyDown={onKeyDown}
      >
        <DialogHeader className="pr-10 text-left">
          <DialogTitle>{t`サムネイルにするコマを選ぶ`}</DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            <span className="sm:hidden">{t`下の帯を指でなぞって、一覧に出したいコマを選んでください`}</span>
            <span className="hidden sm:inline">{t`帯をなぞるかクリックしてコマを選べます。← → で1コマずつ、Shift を押しながらで1秒ずつ動かせます`}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-md bg-black">
          <video
            ref={attachVideo}
            src={props.isOpen ? props.videoSrc : undefined}
            crossOrigin={isRemote ? "anonymous" : undefined}
            preload="auto"
            muted
            playsInline
            className="max-h-[45dvh] w-auto max-w-full object-contain sm:max-h-[52dvh]"
            style={{ aspectRatio: aspect }}
          />
          <span className="pointer-events-none absolute right-2 bottom-2 rounded bg-black/70 px-2 py-0.5 font-mono text-white text-xs tabular-nums">
            {formatTime(time)} / {formatTime(duration)}
          </span>
          {!isReady && (
            <span className="absolute text-sm text-zinc-300">
              {t`動画を読み込んでいます…`}
            </span>
          )}
        </div>

        {/* コマの帯。なぞる・押すとその位置へ。帯の上では縦のスクロールより横の操作を優先する */}
        <div
          ref={stripRef}
          role="slider"
          tabIndex={0}
          aria-label={t`サムネイルにするコマの位置`}
          aria-valuemin={0}
          aria-valuemax={Math.round(duration * 100) / 100}
          aria-valuenow={Math.round(time * 100) / 100}
          aria-valuetext={formatTime(time)}
          className="relative h-14 w-full cursor-pointer touch-none select-none overflow-hidden rounded-md bg-zinc-800 outline-hidden ring-clear-bright-blue focus-visible:ring-2 sm:h-16"
          onPointerDown={(event) => {
            if (!isReady) return
            draggingPointer.current = event.pointerId
            event.currentTarget.setPointerCapture(event.pointerId)
            seek(timeFromPointer(event.clientX))
          }}
          onPointerMove={(event) => {
            if (draggingPointer.current !== event.pointerId) return
            seek(timeFromPointer(event.clientX))
          }}
          onPointerUp={(event) => {
            if (draggingPointer.current === event.pointerId) {
              draggingPointer.current = null
            }
          }}
          onPointerCancel={() => {
            draggingPointer.current = null
          }}
        >
          <div className="flex h-full">
            {stripFrames.map((frame, index) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: 位置で決まる見本
                key={index}
                className="h-full flex-1 border-zinc-900 border-r last:border-r-0"
              >
                {frame ? (
                  <img
                    src={frame}
                    alt=""
                    draggable={false}
                    className="size-full object-cover opacity-80"
                  />
                ) : (
                  <div className="size-full animate-pulse bg-zinc-700" />
                )}
              </div>
            ))}
          </div>
          {/* いまの位置。白い枠でつまみらしく見せる */}
          <div
            className="pointer-events-none absolute inset-y-0 w-3 -translate-x-1/2 rounded-sm border-[3px] border-white bg-white/20 shadow-[0_0_0_1px_rgba(0,0,0,0.6)]"
            style={{ left: `${playheadRatio * 100}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-1">
          <div className="flex gap-1">
            <Button
              type="button"
              variant="secondary"
              className="h-11 px-3"
              disabled={!isReady}
              onClick={() => seek(0)}
            >
              <SkipBackIcon className="size-4" />
              <span className="ml-1 text-xs sm:text-sm">{t`先頭のコマ`}</span>
            </Button>
          </div>
          <div className="flex gap-1">
            <Button
              type="button"
              variant="secondary"
              size="icon"
              className="size-11"
              disabled={!isReady}
              aria-label={t`1コマ戻す`}
              onClick={() => seek(time - FRAME_STEP_SECONDS)}
            >
              <ChevronLeftIcon className="size-5" />
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              className="size-11"
              disabled={!isReady}
              aria-label={t`1コマ進める`}
              onClick={() => seek(time + FRAME_STEP_SECONDS)}
            >
              <ChevronRightIcon className="size-5" />
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              className="size-11"
              disabled={!isReady}
              aria-label={t`最後のコマ`}
              onClick={() => seek(duration)}
            >
              <SkipForwardIcon className="size-4" />
            </Button>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            className="h-11"
            onClick={() => props.onOpenChange(false)}
          >
            {t`キャンセル`}
          </Button>
          <Button
            type="button"
            className={cn("h-11 sm:min-w-48")}
            disabled={!isReady || isCapturing}
            onClick={() => void decide()}
          >
            {isCapturing ? t`読み込み中…` : t`このコマをサムネイルにする`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** 秒を「0:03.4」の形に */
const formatTime = (seconds: number) => {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0
  const minutes = Math.floor(safe / 60)
  const rest = safe - minutes * 60
  return `${minutes}:${rest.toFixed(1).padStart(4, "0")}`
}
