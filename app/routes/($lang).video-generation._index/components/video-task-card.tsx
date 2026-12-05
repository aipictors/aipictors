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
import { Button } from "~/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { cn } from "~/lib/utils"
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

/**
 * 一覧のプレビュー。PC はマウスを乗せると、スマホは画面に入った 1 件が音なしで動く。押すと詳細を開く
 */
function VideoTilePreview(props: {
  task: VideoTaskView
  resultUrl: string
  shouldPlay: boolean
  onOpen: () => void
  onVisibleChange?: (visible: boolean) => void
}) {
  const { t } = useLingui()
  const ref = useRef<HTMLVideoElement>(null)
  const [isHovered, setIsHovered] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const playing = props.shouldPlay || isHovered

  useEffect(() => {
    const video = ref.current
    if (!video) return
    if (playing) {
      void video.play().catch(() => {
        // 自動再生が止められたときは静止画のまま
      })
    } else {
      video.pause()
    }
  }, [playing])

  const onVisibleChange = props.onVisibleChange
  useEffect(() => {
    const video = ref.current
    if (!video || !onVisibleChange) return
    if (typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      ([entry]) => onVisibleChange(entry.intersectionRatio >= 0.7),
      { threshold: [0, 0.7] },
    )
    observer.observe(video)
    return () => {
      observer.disconnect()
      onVisibleChange(false)
    }
  }, [onVisibleChange])

  return (
    <button
      type="button"
      aria-label={t`大きく見る`}
      onClick={props.onOpen}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setIsHovered(true)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setIsHovered(false)
      }}
      className="group/preview relative block size-full cursor-zoom-in"
      data-testid="video-tile-preview"
    >
      <video
        ref={ref}
        src={props.resultUrl}
        poster={props.task.thumbUrl ?? undefined}
        muted
        loop
        playsInline
        preload="metadata"
        className="size-full object-cover"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        data-testid="video-player"
      >
        <track kind="captions" />
      </video>
      <span
        className={cn(
          "pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity",
          isPlaying ? "opacity-0" : "opacity-100",
        )}
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-black/55 text-white shadow-lg backdrop-blur-sm transition-transform group-hover/preview:scale-110">
          <PlayIcon className="ml-0.5 size-5 fill-current" />
        </span>
      </span>
    </button>
  )
}

/**
 * 動画生成の履歴 1 件（タイル）。生成中の演出・完成した動画のプレビュー・もう一度作る・保存・投稿・削除
 */
export function VideoTaskCard(props: Props) {
  const { t } = useLingui()
  const { task } = props
  const isActive = isActiveVideoStatus(task.status)
  const isDone = task.status === "DONE" && task.resultUrl !== null
  const [showBurst, setShowBurst] = useState(props.justCompleted === true)

  useEffect(() => {
    if (!props.justCompleted) return
    setShowBurst(true)
    const id = setTimeout(() => setShowBurst(false), 1200)
    return () => clearTimeout(id)
  }, [props.justCompleted])

  const onVisibleChange = props.onVisibleChange
  const nanoid = task.nanoid
  const [visibleHandler] = useState(
    () => (visible: boolean) => onVisibleChange?.(nanoid, visible),
  )

  const ModeIcon = task.mode === "I2V" ? ImageIcon : TypeIcon

  return (
    <article
      className="group flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md"
      data-testid="video-task-card"
      data-status={task.status}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
        {isDone && task.resultUrl ? (
          <>
            <VideoTilePreview
              task={task}
              resultUrl={task.resultUrl}
              shouldPlay={props.isAutoPlaying === true || props.justCompleted === true}
              onOpen={() => props.onOpen(task.nanoid)}
              onVisibleChange={onVisibleChange ? visibleHandler : undefined}
            />
            {showBurst && <MagicBurst />}
          </>
        ) : isActive ? (
          <div
            className="aip-magic-frame relative size-full"
            data-testid="video-task-magic"
          >
            {props.previewSrc || task.startImageUrl ? (
              <img
                src={props.previewSrc ?? task.startImageUrl ?? undefined}
                alt=""
                className="size-full object-cover opacity-90"
              />
            ) : (
              <div className="size-full bg-gradient-to-br from-violet-200 via-fuchsia-100 to-sky-100 dark:from-violet-900/70 dark:via-fuchsia-900/40 dark:to-sky-900/40" />
            )}
            <MagicSweep />
            <MagicSparkles count={10} />
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-0.5 bg-gradient-to-t from-black/65 to-transparent px-2 pt-8 pb-2.5 text-center text-white">
              <span className="flex items-center gap-1.5 font-semibold text-sm">
                <WandSparklesIcon className="size-4" />
                {task.status === "WAIT" ? t`順番待ち` : t`生成中`}
              </span>
              <span className="text-[11px] opacity-90">
                {t`ふつう1分ほどで完成します`}
              </span>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => props.onOpen(task.nanoid)}
            className="flex size-full items-center justify-center p-3 text-center text-muted-foreground text-xs"
          >
            <span>
              {task.status === "ERROR"
                ? task.error || t`生成に失敗しました。コインは返却されます。`
                : t`キャンセルしました`}
            </span>
          </button>
        )}

        {/* 種類・長さ・画質は動画の上に小さく出す（文字の行を減らして一覧を詰める） */}
        <div className="pointer-events-none absolute top-1.5 left-1.5 flex flex-wrap gap-1">
          <span
            className="flex items-center gap-1 rounded-full bg-black/55 px-1.5 py-0.5 font-medium text-[11px] text-white backdrop-blur-sm"
            title={task.mode === "I2V" ? t`画像から` : t`文章から`}
          >
            <ModeIcon className="size-3" />
            {t`${task.durationSec}秒`}
          </span>
          {task.quality === "PRO" && (
            <span className="rounded-full bg-black/55 px-1.5 py-0.5 font-medium text-[11px] text-white backdrop-blur-sm">
              {t`高画質`}
            </span>
          )}
          {task.isFree && (
            <span className="rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 px-1.5 py-0.5 font-medium text-[11px] text-white">
              {t`無料枠`}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-2">
        <button
          type="button"
          onClick={() => props.onOpen(task.nanoid)}
          className="line-clamp-2 min-h-[2.5em] text-left text-xs leading-[1.25] hover:underline sm:text-sm"
          title={task.prompt}
        >
          {task.prompt || (
            <span className="text-muted-foreground">{t`（プロンプトなし）`}</span>
          )}
        </button>
        <div className="mt-auto flex items-center gap-1">
          <Button
            size="sm"
            variant="secondary"
            className="h-8 min-w-0 flex-1 px-2 text-xs"
            disabled={isActive}
            onClick={() => props.onReuse(task)}
            title={t`この内容でもう一度作る`}
            data-testid="video-reuse-button"
          >
            <RotateCcwIcon className="mr-1 size-3.5 shrink-0" />
            <span className="truncate">{t`もう一度`}</span>
          </Button>
          {isDone && task.resultUrl && (
            <Button
              size="icon"
              variant="ghost"
              className="size-8 shrink-0"
              asChild
            >
              <a
                href={task.resultUrl}
                download={`aipictors-video-${task.nanoid}.mp4`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t`ダウンロード`}
                title={t`ダウンロード`}
                data-testid="video-download"
              >
                <DownloadIcon className="size-4" />
              </a>
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="size-8 shrink-0"
                aria-label={t`その他の操作`}
                disabled={props.isBusy}
                data-testid="video-more-button"
              >
                <MoreHorizontalIcon className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {isDone && (
                <DropdownMenuItem
                  onSelect={() => props.onPost(task)}
                  data-testid="video-post-button"
                >
                  <Clapperboard className="mr-2 size-4" />
                  {t`作品として投稿`}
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
        </div>
        {props.timeLabel && (
          <time className="text-[11px] text-muted-foreground">
            {props.timeLabel}
          </time>
        )}
      </div>
    </article>
  )
}
