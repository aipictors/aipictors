import { useLingui } from "@lingui/react/macro"
import {
  Clapperboard,
  DownloadIcon,
  Maximize2Icon,
  PlayIcon,
  Trash2Icon,
  Volume2Icon,
  VolumeXIcon,
  WandSparklesIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import { openPostPage } from "~/routes/($lang).generation._index/utils/open-post-page"
import {
  MagicBurst,
  MagicSparkles,
  MagicSweep,
} from "~/routes/($lang).video-generation._index/components/video-magic-effects"
import {
  isActiveVideoStatus,
  toVideoPostPath,
  type VideoQuality,
  type VideoStatus,
} from "~/routes/($lang).video-generation._index/utils/video-generation-utils"

export type VideoTaskView = {
  nanoid: string
  durationSec: number
  width: number
  height: number
  quality: VideoQuality
  prompt: string
  status: VideoStatus
  progress: number | null
  costCoins: number
  isFree: boolean
  resultUrl: string | null
  thumbUrl: string | null
  error: string | null
}

type Props = {
  task: VideoTaskView
  /** 依頼したときの画像（この画面で依頼した分だけ分かる） */
  previewSrc?: string
  /** 生成中から完成に変わったところを見た（はじける演出を 1 回出す） */
  justCompleted?: boolean
  isBusy: boolean
  onCancel: (nanoid: string) => void
  onDelete: (nanoid: string) => void
}

type FullscreenVideo = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void
}

/**
 * 完成した動画。ホバー（PC）かタップで再生、ミュートが既定。
 * できたばかりの動画はその場で動き出し、全画面では音つき・操作バーつきで見られる
 */
function VideoPlayer(props: {
  task: VideoTaskView
  resultUrl: string
  autoPlay?: boolean
}) {
  const { t } = useLingui()
  const ref = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(true)

  const play = () => {
    void ref.current?.play().catch(() => {
      // 自動再生が止められたときは再生ボタンのまま
    })
  }
  const pause = () => ref.current?.pause()

  // 完成を見届けたら、押さなくても動いているところを見せる（再生できると分かるように）
  useEffect(() => {
    if (props.autoPlay) play()
  }, [props.autoPlay])

  const openFullscreen = () => {
    const video = ref.current as FullscreenVideo | null
    if (!video) return
    video.controls = true
    setIsMuted(false)
    if (video.requestFullscreen) {
      void video.requestFullscreen().then(play, () => {
        video.controls = false
      })
    } else if (video.webkitEnterFullscreen) {
      // iPhone の Safari は video 要素だけ全画面にできる
      video.webkitEnterFullscreen()
      play()
    }
  }

  useEffect(() => {
    const video = ref.current
    if (!video) return
    const onChange = () => {
      if (document.fullscreenElement === video) return
      video.controls = false
    }
    document.addEventListener("fullscreenchange", onChange)
    video.addEventListener("webkitendfullscreen", onChange)
    return () => {
      document.removeEventListener("fullscreenchange", onChange)
      video.removeEventListener("webkitendfullscreen", onChange)
    }
  }, [])

  return (
    <div
      className="group relative size-full"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") play()
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") pause()
      }}
    >
      <video
        ref={ref}
        src={props.resultUrl}
        poster={props.task.thumbUrl ?? undefined}
        muted={isMuted}
        loop
        playsInline
        preload="metadata"
        className="size-full object-contain"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        data-testid="video-player"
      >
        <track kind="captions" />
      </video>
      <button
        type="button"
        aria-label={isPlaying ? t`一時停止` : t`再生`}
        onClick={() => (isPlaying ? pause() : play())}
        className="absolute inset-0 flex items-center justify-center"
      >
        {!isPlaying && (
          <span className="flex items-center gap-1.5 rounded-full bg-black/60 py-2.5 pr-5 pl-4 font-semibold text-sm text-white shadow-lg backdrop-blur-sm transition-transform group-hover:scale-105">
            <PlayIcon className="size-5 fill-current" />
            {t`再生`}
          </span>
        )}
      </button>
      <button
        type="button"
        aria-label={t`全画面`}
        title={t`全画面`}
        onClick={openFullscreen}
        className="absolute bottom-2 left-2 flex size-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm"
        data-testid="video-fullscreen"
      >
        <Maximize2Icon className="size-4" />
      </button>
      <button
        type="button"
        aria-label={isMuted ? t`音を出す` : t`ミュートにする`}
        onClick={() => setIsMuted((value) => !value)}
        className="absolute right-2 bottom-2 flex size-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm"
      >
        {isMuted ? (
          <VolumeXIcon className="size-4" />
        ) : (
          <Volume2Icon className="size-4" />
        )}
      </button>
    </div>
  )
}

/**
 * 動画生成の履歴 1 件（生成中の演出・完成した動画・ダウンロード・投稿・削除）
 */
export function VideoTaskCard(props: Props) {
  const { t } = useLingui()
  const { task } = props
  const durationSec = task.durationSec
  const cost = task.costCoins
  const isActive = isActiveVideoStatus(task.status)
  const [showBurst, setShowBurst] = useState(props.justCompleted === true)

  useEffect(() => {
    if (!props.justCompleted) return
    setShowBurst(true)
    const id = setTimeout(() => setShowBurst(false), 1200)
    return () => clearTimeout(id)
  }, [props.justCompleted])

  return (
    <article
      className="flex flex-col gap-2 overflow-hidden rounded-xl border bg-card p-3"
      data-testid="video-task-card"
      data-status={task.status}
    >
      <div
        className="relative mx-auto w-full overflow-hidden rounded-lg bg-muted"
        style={{
          aspectRatio: `${task.width} / ${task.height}`,
          maxHeight: "60vh",
        }}
      >
        {task.status === "DONE" && task.resultUrl ? (
          <>
            <VideoPlayer
              task={task}
              resultUrl={task.resultUrl}
              autoPlay={props.justCompleted === true}
            />
            {showBurst && <MagicBurst />}
          </>
        ) : isActive ? (
          <div
            className="aip-magic-frame relative size-full"
            data-testid="video-task-magic"
          >
            {props.previewSrc ? (
              <img
                src={props.previewSrc}
                alt=""
                className="size-full object-contain opacity-90"
              />
            ) : (
              <div className="size-full bg-gradient-to-br from-violet-200 via-fuchsia-100 to-sky-100 dark:from-violet-900/70 dark:via-fuchsia-900/40 dark:to-sky-900/40" />
            )}
            <MagicSweep />
            <MagicSparkles count={12} />
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-0.5 bg-gradient-to-t from-black/60 to-transparent px-3 pt-8 pb-3 text-center text-white">
              <span className="flex items-center gap-1.5 font-semibold text-sm">
                <WandSparklesIcon className="size-4" />
                {task.status === "WAIT" ? t`順番待ち` : t`生成中`}
              </span>
              <span className="text-xs opacity-90">
                {t`ふつう1分ほどで完成します`}
              </span>
            </div>
          </div>
        ) : task.status === "ERROR" ? (
          <div className="flex size-full items-center justify-center p-4 text-center text-muted-foreground text-sm">
            <span>
              {task.error || t`生成に失敗しました。コインは返却されます。`}
            </span>
          </div>
        ) : (
          <div className="flex size-full items-center justify-center p-4 text-center text-muted-foreground text-sm">
            <span>{t`キャンセルしました`}</span>
          </div>
        )}
      </div>
      <p className="line-clamp-2 text-sm">
        {task.prompt || t`（プロンプトなし）`}
      </p>
      <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground text-xs">
        {task.isFree && (
          <Badge className="bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white hover:from-fuchsia-500">
            {t`無料枠`}
          </Badge>
        )}
        <Badge variant="secondary">{t`${durationSec}秒`}</Badge>
        {task.quality === "PRO" && (
          <Badge variant="secondary">{t`高画質`}</Badge>
        )}
        {!task.isFree && <span>{t`${cost}コイン`}</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        {task.status === "DONE" && task.resultUrl && (
          <>
            <Button
              size="sm"
              onClick={() =>
                openPostPage(toVideoPostPath(task.resultUrl ?? ""))
              }
              data-testid="video-post-button"
            >
              <Clapperboard className="mr-1 size-4" />
              {t`作品として投稿`}
            </Button>
            <Button size="sm" variant="secondary" asChild>
              <a
                href={task.resultUrl}
                download={`aipictors-video-${task.nanoid}.mp4`}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="video-download"
              >
                <DownloadIcon className="mr-1 size-4" />
                {t`ダウンロード`}
              </a>
            </Button>
          </>
        )}
        {task.status === "WAIT" && (
          <Button
            size="sm"
            variant="secondary"
            disabled={props.isBusy}
            onClick={() => props.onCancel(task.nanoid)}
          >
            <XIcon className="mr-1 size-4" />
            {t`キャンセル`}
          </Button>
        )}
        {!isActive && (
          <Button
            size="sm"
            variant="ghost"
            disabled={props.isBusy}
            onClick={() => props.onDelete(task.nanoid)}
          >
            <Trash2Icon className="mr-1 size-4" />
            {t`削除`}
          </Button>
        )}
      </div>
    </article>
  )
}
