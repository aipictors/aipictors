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

/** 縦軸のいちばん上の目盛り。最大値を 1・2・5・10 × 10^n の切りのよい数に切り上げる（目盛りは 0・半分・上の 3 本。10 までは偶数） */
export const toAxisMax = (values: readonly number[]) => {
  const max = Math.max(0, ...values)
  if (max <= 0) return 0
  // 10 までは偶数に切り上げる（半分の目盛りも整数にする）
  if (max <= 10) return Math.ceil(max / 2) * 2
  const base = 10 ** Math.floor(Math.log10(max))
  const step = [1, 2, 5, 10].find((item) => item * base >= max) ?? 10
  return step * base
}

/** 縦軸の目盛り（上から） */
export const toAxisTicks = (axisMax: number) =>
  axisMax > 0 ? [axisMax, axisMax / 2, 0] : []

/** 棒の高さ（0〜1）。上の目盛り（省略時は最大値）を 1 とする。全部 0 のときはすべて 0 */
export const toBarRatios = (
  values: readonly number[],
  top = Math.max(0, ...values),
) => values.map((value) => (top > 0 ? Math.max(0, value) / top : 0))

/** 横軸の短い表示（日別は M/D、月別は YYYY/M）。サーバーとブラウザで同じ文字にする */
export const formatBucketLabel = (date: string, unit: StatsTimelineUnit) => {
  const [year, month, day] = date.split("-")
  if (unit === "month") return `${year}/${Number(month)}`
  return `${Number(month)}/${Number(day)}`
}
