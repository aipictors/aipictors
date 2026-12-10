import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { EyeIcon, HeartIcon, HeartHandshakeIcon, MessageCircleIcon } from "lucide-react"
import { useState } from "react"
import { Skeleton } from "~/components/ui/skeleton"
import { cn } from "~/lib/utils"
import {
  formatBucketLabel,
  metricValue,
  STATS_TIMELINE_SPAN,
  type StatsTimelineMetric,
  type StatsTimelinePoint,
  type StatsTimelineUnit,
  sumMetric,
  sumSupportPt,
  toAxisMax,
  toAxisTicks,
  toBarRatios,
} from "~/routes/($lang).my._index/utils/stats-timeline"

/**
 * マイページの「推移」: 閲覧・いいね・コメント・支援を日別 / 月別のグラフで見る
 * 本人の分だけを API が期間を絞って返す（日別は直近 30 日、月別は直近 12 か月）
 */
export function MyStatsTimeline(props: { skip: boolean }) {
  const { t: tl } = useLingui()
  const [unit, setUnit] = useState<StatsTimelineUnit>("day")
  const [metric, setMetric] = useState<StatsTimelineMetric>("views")
  // タップした棒（スマホでは title が出ないので、日付と数をグラフの上に出す）
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  const { data, loading, error } = useQuery(statsTimelineQuery, {
    skip: props.skip,
    variables: { unit, span: STATS_TIMELINE_SPAN[unit] },
  })
  const points: StatsTimelinePoint[] = data?.viewer?.statsTimeline ?? []

  const metrics: {
    key: StatsTimelineMetric
    label: string
    icon: React.ComponentType<{ className?: string }>
  }[] = [
    { key: "views", label: tl`見られた数`, icon: EyeIcon },
    { key: "likes", label: tl`もらったいいね`, icon: HeartIcon },
    { key: "comments", label: tl`コメント`, icon: MessageCircleIcon },
    { key: "support", label: tl`もらった支援`, icon: HeartHandshakeIcon },
  ]
  const current = metrics.find((item) => item.key === metric) ?? metrics[0]
  const values = points.map((point) => metricValue(point, metric))
  const axisMax = toAxisMax(values)
  const ticks = toAxisTicks(axisMax)
  const ratios = toBarRatios(values, axisMax)
  const selectedPoint =
    selectedIndex === null ? undefined : points[selectedIndex]
  const total = sumMetric(points, metric)
  const isEmpty = points.length > 0 && total === 0
  const supportPtTotal = sumSupportPt(points).toLocaleString()

  return (
    <div className="space-y-3 rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label={tl`推移`}
          className="inline-flex rounded-full border bg-background p-0.5 text-sm"
        >
          {(["day", "month"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={unit === item}
              onClick={() => {
                setUnit(item)
                setSelectedIndex(null)
              }}
              className={cn(
                "rounded-full px-3 py-1 font-medium transition-colors",
                unit === item
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item === "day" ? tl`日別` : tl`月別`}
            </button>
          ))}
        </div>
        <p className="text-muted-foreground text-xs">
          {unit === "day" ? tl`直近 30 日` : tl`直近 12 か月`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {metrics.map((item) => {
          const Icon = item.icon
          const selected = item.key === metric
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={selected}
              onClick={() => setMetric(item.key)}
              className={cn(
                "rounded-xl border p-3 text-left transition-colors",
                selected ? "border-primary bg-primary/5" : "hover:bg-muted",
              )}
            >
              <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                <Icon className="size-3.5" />
                {item.label}
              </span>
              <span className="mt-1 block font-bold text-xl tabular-nums">
                {loading && points.length === 0 ? (
                  <Skeleton className="h-6 w-14" />
                ) : (
                  sumMetric(points, item.key).toLocaleString()
                )}
              </span>
              {item.key === "support" && points.length > 0 && (
                <span className="block text-muted-foreground text-xs tabular-nums">
                  {tl`合計 ${supportPtTotal} コイン`}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {error ? (
        <p className="py-8 text-center text-muted-foreground text-sm">
          {tl`推移を読み込めませんでした`}
        </p>
      ) : loading && points.length === 0 ? (
        <Skeleton className="h-40 w-full rounded-xl" />
      ) : (
        <div>
          <p className="mb-1 h-4 text-muted-foreground text-xs tabular-nums">
            {selectedPoint
              ? `${formatBucketLabel(selectedPoint.date, unit)}: ${(values[selectedIndex ?? 0] ?? 0).toLocaleString()}`
              : points.length > 0 && !isEmpty
                ? tl`棒をタップすると数が見られます`
                : ""}
          </p>
          <div className="flex gap-1.5">
            {ticks.length > 0 && (
              <div
                aria-hidden
                className="relative h-40 shrink-0 text-right text-muted-foreground text-[10px] tabular-nums leading-none"
              >
                {/* 幅をいちばん長い目盛りに合わせる */}
                <span className="invisible">{axisMax.toLocaleString()}</span>
                {ticks.map((tick, index) => (
                  <span
                    key={tick}
                    className="absolute right-0 -translate-y-1/2"
                    style={{ top: `${(index / (ticks.length - 1)) * 100}%` }}
                  >
                    {tick.toLocaleString()}
                  </span>
                ))}
              </div>
            )}
            <div className="relative min-w-0 flex-1">
              {ticks.map((tick, index) => (
                <div
                  key={tick}
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 border-muted-foreground/20 border-t border-dashed"
                  style={{ top: `${(index / (ticks.length - 1)) * 100}%` }}
                />
              ))}
              <div
                role="img"
                aria-label={`${current?.label ?? ""} ${total.toLocaleString()}`}
                className="relative flex h-40 items-end gap-px"
              >
                {points.map((point, index) => (
                  <button
                    key={point.date}
                    type="button"
                    title={`${point.date}: ${values[index]?.toLocaleString() ?? 0}`}
                    aria-label={`${formatBucketLabel(point.date, unit)}: ${values[index]?.toLocaleString() ?? 0}`}
                    onClick={() =>
                      setSelectedIndex(selectedIndex === index ? null : index)
                    }
                    className="flex h-full min-w-0 flex-1 items-end"
                  >
                    <div
                      className={cn(
                        "w-full rounded-t-sm",
                        selectedIndex === index ? "bg-primary" : "bg-primary/70",
                      )}
                      style={{
                        height: `${Math.max((ratios[index] ?? 0) * 100, values[index] ? 2 : 0)}%`,
                      }}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
          {points.length > 0 && (
            <div className="mt-1 flex justify-between text-muted-foreground text-xs tabular-nums">
              <span>{formatBucketLabel(points[0]?.date ?? "", unit)}</span>
              <span>
                {formatBucketLabel(points[points.length - 1]?.date ?? "", unit)}
              </span>
            </div>
          )}
          {isEmpty && (
            <p className="mt-2 text-center text-muted-foreground text-sm">
              {tl`この期間のデータはまだありません`}
            </p>
          )}
        </div>
      )}

      <p className="text-muted-foreground text-xs">
        {tl`閲覧数は 2026 年 12 月 4 日から記録しています。それより前の日は 0 と表示されます。コメントには返信も含みます。`}
      </p>
    </div>
  )
}

const statsTimelineQuery = graphql(
  `query MyStatsTimeline($unit: String!, $span: Int) {
    viewer {
      id
      statsTimeline(unit: $unit, span: $span) {
        date
        views
        likes
        comments
        supportCount
        supportPt
      }
    }
  }`,
)
