import { describe, expect, test } from "bun:test"
import {
  coinSummaryRefocusMinIntervalMs,
  msUntilNextJstDayChange,
  shouldRefreshCoinSummaryOnFocus,
} from "~/routes/($lang).generation._index/utils/coin-summary-refresh-timing"

describe("shouldRefreshCoinSummaryOnFocus", () => {
  test("前に読んでから時間がたっていれば読み直す", () => {
    expect(
      shouldRefreshCoinSummaryOnFocus({
        now: 100_000,
        lastLoadedAt: 100_000 - coinSummaryRefocusMinIntervalMs,
      }),
    ).toBe(true)
  })

  test("読んだ直後のタブの切り替えでは読まない", () => {
    expect(
      shouldRefreshCoinSummaryOnFocus({ now: 100_000, lastLoadedAt: 95_000 }),
    ).toBe(false)
  })

  test("一度も読めていなければ読む", () => {
    expect(
      shouldRefreshCoinSummaryOnFocus({ now: Date.now(), lastLoadedAt: 0 }),
    ).toBe(true)
  })
})

describe("msUntilNextJstDayChange", () => {
  test("日本時間 23:59:00 なら 1 分 + 余裕", () => {
    // 2026-12-09 23:59:00 JST = 14:59:00 UTC
    const now = Date.UTC(2026, 11, 9, 14, 59, 0)
    expect(msUntilNextJstDayChange(now, 30_000)).toBe(60_000 + 30_000)
  })

  test("日本時間 0:00 ちょうどなら次の日の 0:00 まで", () => {
    const now = Date.UTC(2026, 11, 9, 15, 0, 0)
    expect(msUntilNextJstDayChange(now, 0)).toBe(24 * 60 * 60 * 1000)
  })
})
