import { describe, expect, test } from "bun:test"
import {
  formatBucketLabel,
  metricValue,
  sumMetric,
  sumSupportPt,
  toAxisMax,
  toAxisTicks,
  toBarRatios,
  type StatsTimelinePoint,
} from "~/routes/($lang).my._index/utils/stats-timeline"

const points: StatsTimelinePoint[] = [
  { date: "2026-12-03", views: 10, likes: 2, comments: 1, supportCount: 0, supportPt: 0 },
  { date: "2026-12-04", views: 30, likes: 0, comments: 3, supportCount: 2, supportPt: 150 },
]

describe("推移グラフの計算", () => {
  test("指標ごとの値と合計（支援は回数、コインは別に合計）", () => {
    expect(metricValue(points[1] as StatsTimelinePoint, "support")).toBe(2)
    expect(sumMetric(points, "views")).toBe(40)
    expect(sumMetric(points, "comments")).toBe(4)
    expect(sumMetric(points, "support")).toBe(2)
    expect(sumSupportPt(points)).toBe(150)
  })

  test("棒の高さは最大を 1 とする。全部 0 なら 0", () => {
    expect(toBarRatios([5, 10, 0])).toEqual([0.5, 1, 0])
    expect(toBarRatios([0, 0])).toEqual([0, 0])
    expect(toBarRatios([])).toEqual([])
  })

  test("縦軸の上の目盛りは切りのよい数に切り上げ、棒はその目盛りに合わせる", () => {
    expect(toAxisMax([0, 0])).toBe(0)
    expect(toAxisMax([1])).toBe(2)
    expect(toAxisMax([3])).toBe(4)
    expect(toAxisMax([7, 2])).toBe(8)
    expect(toAxisMax([10])).toBe(10)
    expect(toAxisMax([12])).toBe(20)
    expect(toAxisMax([2848])).toBe(5000)
    expect(toAxisMax([1900])).toBe(2000)
    expect(toAxisMax([4100])).toBe(5000)
    expect(toAxisMax([5001])).toBe(10000)
    expect(toAxisMax([180])).toBe(200)
    expect(toAxisTicks(200)).toEqual([200, 100, 0])
    expect(toAxisTicks(0)).toEqual([])
    expect(toBarRatios([50, 100], 200)).toEqual([0.25, 0.5])
  })

  test("横軸の表示は日別が M/D、月別が YYYY/M", () => {
    expect(formatBucketLabel("2026-12-04", "day")).toBe("12/4")
    expect(formatBucketLabel("2026-02", "month")).toBe("2026/2")
  })
})
