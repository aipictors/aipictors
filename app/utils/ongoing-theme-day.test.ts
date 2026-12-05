import { describe, expect, test } from "bun:test"
import {
  isOngoingThemeDay,
  isOngoingThemeDayPath,
} from "~/utils/ongoing-theme-day"

// 2026-12-06 08:30 JST
const now = Date.parse("2026-12-05T23:30:00Z")

describe("isOngoingThemeDay", () => {
  test("日本時間の今日と昨日だけ", () => {
    expect(isOngoingThemeDay(2026, 12, 6, now)).toBe(true)
    expect(isOngoingThemeDay(2026, 12, 5, now)).toBe(true)
    expect(isOngoingThemeDay(2026, 12, 4, now)).toBe(false)
    expect(isOngoingThemeDay(2026, 12, 7, now)).toBe(false)
  })

  test("UTC ではまだ前の日でも日本時間で数える", () => {
    // 2026-12-06 00:10 JST = 2026-12-05 15:10 UTC
    const justAfterMidnight = Date.parse("2026-12-05T15:10:00Z")
    expect(isOngoingThemeDay(2026, 12, 6, justAfterMidnight)).toBe(true)
    expect(isOngoingThemeDay(2026, 12, 4, justAfterMidnight)).toBe(false)
  })
})

describe("isOngoingThemeDayPath", () => {
  test("お題の日のページとページ移動のデータ", () => {
    for (const path of [
      "/themes/2026/12/6",
      "/en/themes/2026/12/6",
      "/r/themes/2026/12/5",
      "/themes/2026/12/6.data",
    ]) {
      expect(isOngoingThemeDayPath(path, now)).toBe(true)
    }
  })

  test("過去のお題の日・月の一覧は対象外", () => {
    expect(isOngoingThemeDayPath("/themes/2026/12/1", now)).toBe(false)
    expect(isOngoingThemeDayPath("/themes/2026/12", now)).toBe(false)
    expect(isOngoingThemeDayPath("/posts/843789", now)).toBe(false)
  })
})
