import { describe, expect, test } from "bun:test"
import { isDailyNoThemeUrl } from "~/routes/($lang)._main.rankings._index/components/daily-no-theme-toggle"

describe("isDailyNoThemeUrl", () => {
  test("日付なしのランキング直下でも ?daily=no-theme を判定できる", () => {
    const base = "https://www.aipictors.com/rankings"
    expect(isDailyNoThemeUrl(`${base}?daily=no-theme`)).toBe(true)
    expect(isDailyNoThemeUrl(base)).toBe(false)
    expect(isDailyNoThemeUrl(`${base}?daily=all`)).toBe(false)
  })
})
