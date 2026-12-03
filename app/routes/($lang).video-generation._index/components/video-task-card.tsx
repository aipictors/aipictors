import { useLingui } from "@lingui/react/macro"
import { Clapperboard, Loader2Icon, Trash2Icon, XIcon } from "lucide-react"
import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import { Progress } from "~/components/ui/progress"
import { openPostPage } from "~/routes/($lang).generation._index/utils/open-post-page"
import {
  isActiveVideoStatus,
  toVideoPostPath,
  toVideoProgressPercent,
  type VideoStatus,
} from "~/routes/($lang).video-generation._index/utils/video-generation-utils"

export type VideoTaskView = {
  nanoid: string
  durationSec: number
  width: number
  height: number
  prompt: string
  status: VideoStatus
  progress: number | null
  costCoins: number
  resultUrl: string | null
  thumbUrl: string | null
  error: string | null
}

type Props = {
  task: VideoTaskView
  isBusy: boolean
  onCancel: (nanoid: string) => void
  onDelete: (nanoid: string) => void
}

/**
 * 動画生成の履歴 1 件（実行中の進み具合・完成した動画・投稿・削除）
 */
export function VideoTaskCard(props: Props) {
  const { t } = useLingui()
  const { task } = props
  const percent = toVideoProgressPercent(task.progress)
  const durationSec = task.durationSec
  const cost = task.costCoins

  return (
    <article
      className="flex flex-col gap-2 overflow-hidden rounded-lg border bg-card p-3"
      data-testid="video-task-card"
      data-status={task.status}
    >
      <div
        className="relative w-full overflow-hidden rounded-md bg-muted"
        style={{ aspectRatio: `${task.width} / ${task.height}` }}
      >
        {task.status === "DONE" && task.resultUrl ? (
          <video
            src={task.resultUrl}
            poster={task.thumbUrl ?? undefined}
            controls
            loop
            playsInline
            preload="metadata"
            className="size-full object-contain"
          >
            <track kind="captions" />
          </video>
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 p-4 text-center text-muted-foreground text-sm">
            {isActiveVideoStatus(task.status) ? (
              <>
                <Loader2Icon className="size-6 animate-spin" />
                <span>{task.status === "WAIT" ? t`順番待ち` : t`生成中`}</span>
                {percent !== null && (
                  <Progress value={percent} className="h-2 w-2/3" />
                )}
              </>
            ) : task.status === "ERROR" ? (
              <span>{t`生成に失敗しました。コインは返却されます。`}</span>
            ) : (
              <span>{t`キャンセルしました`}</span>
            )}
          </div>
        )}
      </div>
      <p className="line-clamp-2 text-sm">
        {task.prompt || t`（プロンプトなし）`}
      </p>
      <div className="flex flex-wrap items-center gap-2 text-muted-foreground text-xs">
        <Badge variant="secondary">{t`${durationSec}秒`}</Badge>
        <span>
          {task.width}x{task.height}
        </span>
        <span>{t`${cost}コイン`}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {task.status === "DONE" && task.resultUrl && (
          <Button
            size="sm"
            onClick={() => openPostPage(toVideoPostPath(task.resultUrl ?? ""))}
            data-testid="video-post-button"
          >
            <Clapperboard className="mr-1 size-4" />
            {t`作品として投稿`}
          </Button>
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
        {!isActiveVideoStatus(task.status) && (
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
