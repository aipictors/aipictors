import { useLingui } from "@lingui/react/macro"
import { CheckIcon, Loader2Icon } from "lucide-react"
import { cn } from "~/lib/utils"
import { etaMinutes } from "~/routes/($lang).video-generation._index/utils/video-studio-api"
import {
  STUDIO_PROGRESS_STEPS,
  type StudioProgressStep,
  type StudioProgressView,
  stepOf,
} from "~/routes/($lang).video-generation._index/utils/video-studio-progress"

type Props = {
  view: StudioProgressView
  /** 枠の見た目を軽くする（新しい作品の画面の中に置くとき） */
  compact?: boolean
}

/**
 * 長い動画（ストーリー）を作っている間に必ず出す進み具合。
 * 脚本 → 絵 → 動画（n/m シーン・つなげるときは今のシーン）→ つなぎ の段と、百分率・あとどれくらいか
 */
export function StudioProgress(props: Props) {
  const { t } = useLingui()
  const { view } = props
  const labels: Record<StudioProgressStep, string> = {
    script: t`脚本`,
    frames: t`絵`,
    videos: t`動画`,
    joining: view.mode === "seamless" ? t`つなぎ` : t`結合`,
  }
  const current = STUDIO_PROGRESS_STEPS.indexOf(stepOf(view.stage))
  const detail =
    view.stage === "script"
      ? t`脚本を作っています…`
      : view.stage === "frames"
        ? t`絵を作っています（${view.done}/${view.total} シーン）`
        : view.stage === "videos"
          ? view.mode === "seamless" && view.currentIndex !== null
            ? t`動画を作っています（${view.done}/${view.total} シーン・いまシーン ${view.currentIndex + 1}）`
            : t`動画を作っています（${view.done}/${view.total} シーン）`
          : view.stage === "decoding"
            ? t`シーンを 1 本の動画につなげています…`
            : t`動画を仕上げています…`
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-2xl border bg-violet-50/60 p-3 dark:bg-violet-950/30",
        props.compact && "rounded-xl p-2.5",
      )}
      data-testid="studio-progress"
    >
      <ol className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        {STUDIO_PROGRESS_STEPS.map((step, index) => (
          <li
            key={step}
            aria-current={index === current ? "step" : undefined}
            className={cn(
              "flex items-center gap-1 font-semibold",
              index === current
                ? "text-violet-700 dark:text-violet-200"
                : index < current
                  ? "text-emerald-600"
                  : "text-muted-foreground",
            )}
          >
            {index < current ? (
              <CheckIcon className="size-3" />
            ) : index === current ? (
              <Loader2Icon className="size-3 animate-spin" />
            ) : (
              <span aria-hidden className="size-3 rounded-full border" />
            )}
            {labels[step]}
          </li>
        ))}
      </ol>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={view.percent}
        aria-label={t`ストーリー動画の進み具合`}
        className="h-2.5 w-full overflow-hidden rounded-full bg-violet-200/70 dark:bg-violet-900/60"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 transition-[width] duration-700"
          style={{ width: `${Math.max(3, view.percent)}%` }}
          data-testid="studio-progress-bar"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs">
        <span className="font-semibold">{detail}</span>
        <span className="text-muted-foreground">
          {view.percent}%
          {view.etaSec > 0 && ` ・ ${t`あと約 ${etaMinutes(view.etaSec)} 分`}`}
        </span>
      </div>
    </div>
  )
}
