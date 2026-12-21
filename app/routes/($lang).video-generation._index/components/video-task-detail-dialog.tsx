import { useLingui } from "@lingui/react/macro"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  Clapperboard,
  CopyIcon,
  DownloadIcon,
  ImageIcon,
  RotateCcwIcon,
  Trash2Icon,
  TypeIcon,
} from "lucide-react"
import { useEffect } from "react"
import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "~/components/ui/dialog"
import type {
  VideoTaskActions,
  VideoTaskView,
} from "~/routes/($lang).video-generation._index/components/video-task-card"
import {
  isActiveVideoStatus,
  isAipictorsImageUrl,
  isAllAgesRetryTask,
  isNsfwRetryTask,
  VIDEO_ASPECT_OPTIONS,
} from "~/routes/($lang).video-generation._index/utils/video-generation-utils"

type Props = Omit<VideoTaskActions, "onOpen" | "onReuse" | "onCancel"> & {
  task: VideoTaskView | null
  timeLabel: string
  onClose: () => void
  onPrev: (() => void) | null
  onNext: (() => void) | null
  /** 同じ内容でもう一度（withImage: 元画像も入れる） */
  onReuse: (task: VideoTaskView, withImage: boolean) => void
  /** R18 の画像で止まった動画を、確認のうえ NSFW モードで作り直す（NSFW を使えるときだけ渡す） */
  onRetryNsfw?: (task: VideoTaskView) => void
  /** 水着など、Studio の全年齢向けなら作れる画像で止まった動画を、全年齢向け（Studio）で作り直す */
  onRetryAllAges?: (task: VideoTaskView) => void
}

/**
 * 履歴の詳細。音つき・操作バーつきで大きく再生し、プロンプトの全文・設定・元画像を見て、そのまま作り直せる
 */
export function VideoTaskDetailDialog(props: Props) {
  const { t } = useLingui()
  const { task } = props
  const { onPrev, onNext } = props

  // ← → で前後の動画へ
  useEffect(() => {
    if (!task) return
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.closest("input, textarea, video")) return
      if (event.key === "ArrowLeft" && onPrev) onPrev()
      if (event.key === "ArrowRight" && onNext) onNext()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [task, onPrev, onNext])

  const aspectLabel =
    VIDEO_ASPECT_OPTIONS.find((option) => option.value === task?.aspect)
      ?.label ?? (task ? `${task.width}×${task.height}` : "")
  const hasStartImage =
    task?.mode === "I2V" && isAipictorsImageUrl(task.startImageUrl)
  const isDone = task?.status === "DONE" && task.resultUrl !== null

  return (
    <Dialog
      open={task !== null}
      onOpenChange={(open) => {
        if (!open) props.onClose()
      }}
    >
      <DialogContent
        className="top-0 max-h-dvh w-full max-w-5xl translate-y-0 gap-0 overflow-y-auto p-0 sm:top-[50%] sm:max-h-[92dvh] sm:translate-y-[-50%] sm:rounded-xl"
        data-testid="video-task-detail"
      >
        {task && (
          <div className="grid md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="relative flex items-center justify-center bg-black md:min-h-[60dvh]">
              {isDone && task.resultUrl ? (
                <video
                  key={task.nanoid}
                  src={task.resultUrl}
                  poster={task.thumbUrl ?? undefined}
                  controls
                  autoPlay
                  loop
                  playsInline
                  className="max-h-[62dvh] w-full object-contain md:max-h-[88dvh]"
                  data-testid="video-detail-player"
                >
                  <track kind="captions" />
                </video>
              ) : (
                <div className="flex aspect-video w-full items-center justify-center p-6 text-center text-sm text-white/80">
                  {isActiveVideoStatus(task.status)
                    ? t`生成中です。完成したらここで再生できます`
                    : task.status === "ERROR"
                      ? task.error ||
                        t`生成に失敗しました。コインは返却されます。`
                      : t`キャンセルしました`}
                </div>
              )}
              {onPrev && (
                <button
                  type="button"
                  aria-label={t`前の動画`}
                  onClick={onPrev}
                  className="absolute top-1/2 left-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm hover:bg-black/70"
                >
                  <ChevronLeftIcon className="size-5" />
                </button>
              )}
              {onNext && (
                <button
                  type="button"
                  aria-label={t`次の動画`}
                  onClick={onNext}
                  className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm hover:bg-black/70"
                >
                  <ChevronRightIcon className="size-5" />
                </button>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-4 p-4 sm:p-5">
              <div className="flex flex-col gap-1 pr-8">
                <DialogTitle className="text-base">{t`生成した動画`}</DialogTitle>
                <DialogDescription className="text-xs">
                  {props.timeLabel}
                </DialogDescription>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <Badge variant="secondary" className="gap-1">
                  {task.mode === "I2V" ? (
                    <ImageIcon className="size-3" />
                  ) : (
                    <TypeIcon className="size-3" />
                  )}
                  {task.mode === "I2V" ? t`画像から` : t`文章から`}
                </Badge>
                <Badge variant="secondary">{t`${task.durationSec}秒`}</Badge>
                <Badge variant="secondary">{aspectLabel}</Badge>
                <Badge variant="secondary">
                  {task.quality === "PRO" ? t`高画質` : t`標準`}
                </Badge>
                {task.isFree ? (
                  <Badge className="bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white hover:from-fuchsia-500">
                    {t`無料枠`}
                  </Badge>
                ) : (
                  <Badge variant="outline">{t`${task.costCoins}コイン`}</Badge>
                )}
              </div>

              <section className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-sm">
                    {task.mode === "I2V" ? t`動きの指示` : t`プロンプト`}
                  </h3>
                  {task.prompt && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={() => props.onCopyPrompt(task)}
                      data-testid="video-detail-copy"
                    >
                      <CopyIcon className="mr-1 size-3.5" />
                      {t`コピー`}
                    </Button>
                  )}
                </div>
                <p
                  className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-muted/60 p-3 text-sm leading-relaxed"
                  data-testid="video-detail-prompt"
                >
                  {task.prompt || (
                    <span className="text-muted-foreground">{t`（プロンプトなし）`}</span>
                  )}
                </p>
              </section>

              {hasStartImage && task.startImageUrl && (
                <section className="flex flex-col gap-1.5">
                  <h3 className="font-semibold text-sm">{t`元の画像`}</h3>
                  <img
                    src={task.startImageUrl}
                    alt=""
                    className="h-28 w-fit max-w-full rounded-lg border object-contain"
                  />
                </section>
              )}

              <div className="mt-auto flex flex-col gap-2">
                {props.onRetryAllAges && isAllAgesRetryTask(task) && (
                  <Button
                    onClick={() => props.onRetryAllAges?.(task)}
                    className="bg-violet-600 text-white hover:bg-violet-700"
                    data-testid="video-detail-retry-allages"
                  >
                    {t`全年齢向け（Studio）で作り直す`}
                  </Button>
                )}
                {props.onRetryNsfw &&
                  (isNsfwRetryTask(task) || isAllAgesRetryTask(task)) && (
                    <Button
                      onClick={() => props.onRetryNsfw?.(task)}
                      className="bg-rose-600 text-white hover:bg-rose-700"
                      data-testid="video-detail-retry-nsfw"
                    >
                      {t`NSFW（18歳以上）モードで作り直す`}
                    </Button>
                  )}
                <Button
                  onClick={() => props.onReuse(task, true)}
                  className="bg-gradient-to-r from-fuchsia-500 via-violet-500 to-sky-500 text-white hover:opacity-90"
                  data-testid="video-detail-reuse"
                >
                  <RotateCcwIcon className="mr-1.5 size-4" />
                  {hasStartImage
                    ? t`同じ画像・内容でもう一度作る`
                    : t`この内容でもう一度作る`}
                </Button>
                {hasStartImage && (
                  <Button
                    variant="outline"
                    onClick={() => props.onReuse(task, false)}
                  >
                    {t`指示と設定だけ使う（画像は選び直す）`}
                  </Button>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {isDone && task.resultUrl && (
                    <>
                      <Button
                        variant="secondary"
                        onClick={() => props.onPost(task)}
                      >
                        <Clapperboard className="mr-1.5 size-4" />
                        {t`作品として投稿`}
                      </Button>
                      <Button variant="secondary" asChild>
                        <a
                          href={task.resultUrl}
                          download={`aipictors-video-${task.nanoid}.mp4`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <DownloadIcon className="mr-1.5 size-4" />
                          {t`ダウンロード`}
                        </a>
                      </Button>
                    </>
                  )}
                </div>
                {!isActiveVideoStatus(task.status) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="self-start text-muted-foreground"
                    onClick={() => props.onDelete(task.nanoid)}
                  >
                    <Trash2Icon className="mr-1 size-4" />
                    {t`削除`}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
