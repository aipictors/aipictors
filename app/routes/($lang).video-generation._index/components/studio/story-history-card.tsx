import { useLingui } from "@lingui/react/macro"
import { ClapperboardIcon, FilmIcon, Loader2Icon } from "lucide-react"
import { cn } from "~/lib/utils"
import { VideoBlurOverlay } from "~/routes/($lang).video-generation._index/components/video-blur-overlay"
import type { StudioProjectSummary } from "~/routes/($lang).video-generation._index/utils/video-studio-api"

type Props = {
  project: StudioProjectSummary
  /** 成人向け（NSFW）のストーリーのサムネイルをぼかす */
  isBlurred?: boolean
  timeLabel: string
  onOpen: (nanoid: string) => void
}

/**
 * 生成履歴に並べるストーリーの作品（押すとシーン・コマの詳細を開き、そこから作り直しや差し替えができる）
 */
export function StoryHistoryCard(props: Props) {
  const { t } = useLingui()
  const project = props.project
  const isBusy = ["rendering", "concat_wait", "concatenating"].includes(
    project.status,
  )
  const statusLabel =
    project.status === "done"
      ? null
      : project.status === "error"
        ? t`うまくいかなかったシーンがあります`
        : isBusy
          ? t`作成中`
          : t`下書き`
  return (
    <button
      type="button"
      onClick={() => props.onOpen(project.nanoid)}
      className="group relative flex flex-col overflow-hidden rounded-xl border bg-card text-left transition-shadow hover:shadow-md"
      data-testid="story-history-card"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-muted">
        {project.resultUrl ? (
          <video
            src={project.resultUrl}
            poster={project.thumbUrl ?? undefined}
            muted
            playsInline
            preload="metadata"
            className="size-full object-cover"
          />
        ) : project.thumbUrl ? (
          <img
            src={project.thumbUrl}
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <FilmIcon className="size-8 opacity-50" />
          </div>
        )}
        {props.isBlurred && <VideoBlurOverlay />}
        <span className="absolute top-1.5 left-1.5 flex items-center gap-1 rounded-full bg-violet-600/90 px-2 py-0.5 font-semibold text-[10px] text-white">
          <ClapperboardIcon className="size-3" />
          {t`ストーリー`}
        </span>
        {statusLabel && (
          <span
            className={cn(
              "absolute right-1.5 bottom-1.5 flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-[10px]",
              project.status === "error"
                ? "bg-destructive text-white"
                : "bg-black/70 text-white",
            )}
          >
            {isBusy && <Loader2Icon className="size-3 animate-spin" />}
            {statusLabel}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-0.5 p-2">
        <span className="line-clamp-1 font-semibold text-xs">
          {project.title || t`無題のストーリー`}
        </span>
        <span className="truncate text-[11px] text-muted-foreground">
          {project.durationSec !== null
            ? t`${Math.round(project.durationSec)}秒`
            : t`${project.sceneCount}シーン`}
          {" ・ "}
          {props.timeLabel}
        </span>
      </div>
    </button>
  )
}
