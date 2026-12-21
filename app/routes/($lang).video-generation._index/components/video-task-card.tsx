import { useLingui } from "@lingui/react/macro"
import {
  Clapperboard,
  CopyIcon,
  DownloadIcon,
  ImageIcon,
  MoreHorizontalIcon,
  PlayIcon,
  RotateCcwIcon,
  Trash2Icon,
  TypeIcon,
  WandSparklesIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { cn } from "~/lib/utils"
import { VideoBlurOverlay } from "~/routes/($lang).video-generation._index/components/video-blur-overlay"
import {
  MagicBurst,
  MagicSparkles,
  MagicSweep,
} from "~/routes/($lang).video-generation._index/components/video-magic-effects"
import {
  isActiveVideoStatus,
  type VideoAspect,
  type VideoMode,
  type VideoQuality,
  isAllAgesRetryTask,
  isNsfwRetryTask,
  type VideoStatus,
} from "~/routes/($lang).video-generation._index/utils/video-generation-utils"

export type VideoTaskView = {
  nanoid: string
  mode: VideoMode
  durationSec: number
  width: number
  height: number
  aspect: VideoAspect
  quality: VideoQuality
  prompt: string
  status: VideoStatus
  progress: number | null
  costCoins: number
  isFree: boolean
  resultUrl: string | null
  thumbUrl: string | null
  startImageUrl?: string | null
  error: string | null
  createdAt: number
}

export type VideoTaskActions = {
  /** 詳細（大きな再生・プロンプト全文）を開く */
  onOpen: (nanoid: string) => void
  /** 同じ内容をフォームに入れる（画像からは元画像も） */
  onReuse: (task: VideoTaskView) => void
  onPost: (task: VideoTaskView) => void
  onCopyPrompt: (task: VideoTaskView) => void
  onCancel: (nanoid: string) => void
  onDelete: (nanoid: string) => void
}

type Props = VideoTaskActions & {
  /** 成人向けのサムネイルをぼかす（ぼかしている間はマウスを乗せても再生しない） */
  isBlurred?: boolean
  /** R18 の画像で止まった動画を、確認のうえ NSFW モードで作り直す（NSFW を使えるときだけ渡す） */
  onRetryNsfw?: (task: VideoTaskView) => void
  /** 水着など、Studio の全年齢向けなら作れる画像で止まった動画を、全年齢向け（Studio）で作り直す（Studio を使えるときだけ渡す） */
  onRetryAllAges?: (task: VideoTaskView) => void
  task: VideoTaskView
  /** 依頼したときの画像（この画面で依頼した分だけ分かる） */
  previewSrc?: string
  /** 生成中から完成に変わったところを見た（はじける演出を 1 回出す） */
  justCompleted?: boolean
  /** スマホで画面の中ほどに入った 1 件だけ、押さなくても動かす */
  isAutoPlaying?: boolean
  onVisibleChange?: (nanoid: string, visible: boolean) => void
  timeLabel: string
  isBusy: boolean
}

const overlayButton =
  "flex size-7 shrink-0 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/80 disabled:opacity-50"

/**
 * 動画生成の履歴 1 件。正方形の枠に元の縦横比のまま載せる。
 * PC はマウスを乗せると音なしで再生、スマホは画面に入った 1 件が動く。押すと詳細を開く
 */
export function VideoTaskCard(props: Props) {
  const { t } = useLingui()
  const { task } = props
  const isActive = isActiveVideoStatus(task.status)
  const isDone = task.status === "DONE" && task.resultUrl !== null
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isHovered, setIsHovered] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [showBurst, setShowBurst] = useState(props.justCompleted === true)
  const shouldPlay =
    !props.isBlurred &&
    (isHovered || props.isAutoPlaying === true || props.justCompleted === true)

  useEffect(() => {
    if (!props.justCompleted) return
    setShowBurst(true)
    const id = setTimeout(() => setShowBurst(false), 1200)
    return () => clearTimeout(id)
  }, [props.justCompleted])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (shouldPlay) {
      void video.play().catch(() => {
        // 自動再生が止められたときは静止画のまま
      })
    } else {
      video.pause()
    }
  }, [shouldPlay])

  const { onVisibleChange } = props
  const nanoid = task.nanoid
  useEffect(() => {
    const video = videoRef.current
    if (!video || !onVisibleChange) return
    if (typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      ([entry]) => onVisibleChange(nanoid, entry.intersectionRatio >= 0.7),
      { threshold: [0, 0.7] },
    )
    observer.observe(video)
    return () => {
      observer.disconnect()
      onVisibleChange(nanoid, false)
    }
  }, [onVisibleChange, nanoid, isDone])

  const ModeIcon = task.mode === "I2V" ? ImageIcon : TypeIcon
  const imageSrc = props.previewSrc ?? task.startImageUrl ?? undefined

  return (
    <article
      className="group @container relative aspect-square min-w-0 overflow-hidden rounded-lg bg-zinc-100 ring-1 ring-black/5 dark:bg-zinc-900 dark:ring-white/10"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setIsHovered(true)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setIsHovered(false)
      }}
      data-testid="video-task-card"
      data-status={task.status}
      title={task.prompt || undefined}
    >
      {/* 枠全体が「詳細を開く」。上に重ねたボタンだけ別の操作 */}
      <button
        type="button"
        aria-label={t`大きく見る`}
        onClick={() => props.onOpen(task.nanoid)}
        className="absolute inset-0 size-full cursor-zoom-in"
        data-testid="video-tile-preview"
      >
        {isDone && task.resultUrl ? (
          <video
            ref={videoRef}
            src={task.resultUrl}
            poster={task.thumbUrl ?? undefined}
            muted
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
        ) : isActive ? (
          <span
            className="aip-magic-frame relative block size-full"
            data-testid="video-task-magic"
          >
            {imageSrc ? (
              <img
                src={imageSrc}
                alt=""
                className="size-full object-contain opacity-90"
              />
            ) : (
              <span className="block size-full bg-gradient-to-br from-violet-200 via-fuchsia-100 to-sky-100 dark:from-violet-900/70 dark:via-fuchsia-900/40 dark:to-sky-900/40" />
            )}
            <MagicSweep />
            <MagicSparkles count={8} />
            <span className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-0.5 bg-gradient-to-t from-black/65 to-transparent px-2 pt-6 pb-2 text-center text-white">
              <span className="flex items-center gap-1 font-semibold text-xs @[9rem]:text-sm">
                <WandSparklesIcon className="size-3.5" />
                {task.status === "WAIT" ? t`順番待ち` : t`生成中`}
              </span>
              <span className="hidden text-[11px] opacity-90 @[11rem]:block">
                {t`ふつう1分ほどで完成します`}
              </span>
            </span>
          </span>
        ) : (
          <span className="flex size-full items-center justify-center p-2 text-center text-[11px] text-muted-foreground @[9rem]:text-xs">
            <span className="line-clamp-4">
              {task.status === "ERROR"
                ? task.error || t`生成に失敗しました。コインは返却されます。`
                : t`キャンセルしました`}
            </span>
          </span>
        )}
      </button>

      {props.isBlurred && <VideoBlurOverlay />}

      {showBurst && <MagicBurst />}

      {/* 再生できる目印（動いているあいだと、マウスを乗せたあいだは消す） */}
      {isDone && !props.isBlurred && (
        <span
          className={cn(
            "pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity",
            isPlaying || isHovered ? "opacity-0" : "opacity-100",
          )}
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm @[10rem]:size-10">
            <PlayIcon className="ml-0.5 size-4 fill-current @[10rem]:size-5" />
          </span>
        </span>
      )}

      {/* 種類・長さ・画質（小さい枠では秒数だけ） */}
      <div className="pointer-events-none absolute top-1 left-1 flex flex-wrap gap-1">
        <span
          className="flex items-center gap-0.5 rounded-full bg-black/55 px-1.5 py-0.5 font-medium text-[10px] text-white backdrop-blur-sm @[9rem]:text-[11px]"
          title={task.mode === "I2V" ? t`画像から` : t`文章から`}
        >
          <ModeIcon className="hidden size-3 @[7rem]:block" />
          {t`${task.durationSec}秒`}
        </span>
        {task.quality === "PRO" && (
          <span className="hidden rounded-full bg-black/55 px-1.5 py-0.5 font-medium text-[11px] text-white backdrop-blur-sm @[10rem]:block">
            {t`高画質`}
          </span>
        )}
        {task.isFree && (
          <span className="hidden rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 px-1.5 py-0.5 font-medium text-[11px] text-white @[10rem]:block">
            {t`無料枠`}
          </span>
        )}
      </div>

      {/* 操作。PC はマウスを乗せたとき、スマホ（マウスなし）は常に出す */}
      <div className="absolute inset-x-0 bottom-0 flex items-end gap-1 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-1 pt-6 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:bg-none [@media(hover:none)]:pt-1 [@media(hover:none)]:opacity-100">
        <p className="pointer-events-none mr-auto hidden min-w-0 flex-1 truncate pb-1 pl-1 text-[11px] text-white @[12rem]:block [@media(hover:none)]:invisible">
          {task.prompt}
        </p>
        <span className="ml-auto flex gap-1">
          {props.onRetryAllAges && isAllAgesRetryTask(task) && (
            <button
              type="button"
              className="flex h-7 shrink-0 items-center rounded-full bg-violet-600 px-2.5 font-medium text-[11px] text-white transition-colors hover:bg-violet-700"
              onClick={() => props.onRetryAllAges?.(task)}
              data-testid="video-retry-allages-button"
            >
              {t`全年齢向けで作り直す`}
            </button>
          )}
          {props.onRetryNsfw &&
            (isNsfwRetryTask(task) || isAllAgesRetryTask(task)) && (
              <button
                type="button"
                className="flex h-7 shrink-0 items-center rounded-full bg-rose-600 px-2.5 font-medium text-[11px] text-white transition-colors hover:bg-rose-700"
                onClick={() => props.onRetryNsfw?.(task)}
                data-testid="video-retry-nsfw-button"
              >
                {t`NSFWで作り直す`}
              </button>
            )}
          {!isActive && (
            <button
              type="button"
              className={overlayButton}
              onClick={() => props.onReuse(task)}
              aria-label={t`この内容でもう一度作る`}
              title={t`この内容でもう一度作る`}
              data-testid="video-reuse-button"
            >
              <RotateCcwIcon className="size-3.5" />
            </button>
          )}
          {isDone && task.resultUrl && (
            <a
              href={task.resultUrl}
              download={`aipictors-video-${task.nanoid}.mp4`}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(overlayButton, "hidden @[8rem]:flex")}
              aria-label={t`ダウンロード`}
              title={t`ダウンロード`}
              data-testid="video-download"
            >
              <DownloadIcon className="size-3.5" />
            </a>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={overlayButton}
                aria-label={t`その他の操作`}
                disabled={props.isBusy}
                data-testid="video-more-button"
              >
                <MoreHorizontalIcon className="size-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {props.timeLabel && (
                <div className="px-2 py-1 text-muted-foreground text-xs">
                  {props.timeLabel}
                </div>
              )}
              {!isActive && (
                <DropdownMenuItem onSelect={() => props.onReuse(task)}>
                  <RotateCcwIcon className="mr-2 size-4" />
                  {t`この内容でもう一度作る`}
                </DropdownMenuItem>
              )}
              {isDone && (
                <DropdownMenuItem
                  onSelect={() => props.onPost(task)}
                  data-testid="video-post-button"
                >
                  <Clapperboard className="mr-2 size-4" />
                  {t`作品として投稿`}
                </DropdownMenuItem>
              )}
              {isDone && task.resultUrl && (
                <DropdownMenuItem asChild>
                  <a
                    href={task.resultUrl}
                    download={`aipictors-video-${task.nanoid}.mp4`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <DownloadIcon className="mr-2 size-4" />
                    {t`ダウンロード`}
                  </a>
                </DropdownMenuItem>
              )}
              {task.prompt && (
                <DropdownMenuItem onSelect={() => props.onCopyPrompt(task)}>
                  <CopyIcon className="mr-2 size-4" />
                  {t`プロンプトをコピー`}
                </DropdownMenuItem>
              )}
              {task.status === "WAIT" && (
                <DropdownMenuItem onSelect={() => props.onCancel(task.nanoid)}>
                  <XIcon className="mr-2 size-4" />
                  {t`キャンセル`}
                </DropdownMenuItem>
              )}
              {!isActive && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => props.onDelete(task.nanoid)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2Icon className="mr-2 size-4" />
                    {t`削除`}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </span>
      </div>
    </article>
  )
}
