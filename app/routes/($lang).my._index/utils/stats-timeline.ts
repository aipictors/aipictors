export type StatsTimelineUnit = "day" | "month"

export type StatsTimelineMetric = "views" | "likes" | "comments" | "support"

export type StatsTimelinePoint = {
  date: string
  views: number
  likes: number
  comments: number
  supportCount: number
  supportPt: number
}

/** 日別は直近 30 日、月別は直近 12 か月を取る */
export const STATS_TIMELINE_SPAN: Record<StatsTimelineUnit, number> = {
  day: 30,
  month: 12,
}

/** グラフに使う値（支援は回数） */
export const metricValue = (
  point: StatsTimelinePoint,
  metric: StatsTimelineMetric,
) => {
  switch (metric) {
    case "views":
      return point.views
    case "likes":
      return point.likes
    case "comments":
      return point.comments
    case "support":
      return point.supportCount
  }
}

/** 期間の合計 */
export const sumMetric = (
  points: readonly StatsTimelinePoint[],
  metric: StatsTimelineMetric,
) => points.reduce((total, point) => total + metricValue(point, metric), 0)

/** 期間の支援のコインの合計 */
export const sumSupportPt = (points: readonly StatsTimelinePoint[]) =>
  points.reduce((total, point) => total + point.supportPt, 0)

/** 棒の高さ（0〜1）。全部 0 のときはすべて 0 */
export const toBarRatios = (values: readonly number[]) => {
  const max = Math.max(0, ...values)
  return values.map((value) => (max > 0 ? Math.max(0, value) / max : 0))
}

/** 横軸の短い表示（日別は M/D、月別は YYYY/M）。サーバーとブラウザで同じ文字にする */
export const formatBucketLabel = (date: string, unit: StatsTimelineUnit) => {
  const [year, month, day] = date.split("-")
  if (unit === "month") return `${year}/${Number(month)}`
  return `${Number(month)}/${Number(day)}`
}
