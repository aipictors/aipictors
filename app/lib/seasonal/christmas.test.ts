import { describe, expect, test } from "bun:test"
import { isChristmasActive, isChristmasShown } from "~/lib/seasonal/christmas"

describe("isChristmasActive", () => {
  test("日本時間の 12/25 の 0:00 から 23:59 まで", () => {
    expect(isChristmasActive(Date.parse("2026-12-24T23:59:59+09:00"))).toBe(
      false,
    )
    expect(isChristmasActive(Date.parse("2026-12-25T00:00:00+09:00"))).toBe(
      true,
    )
    expect(isChristmasActive(Date.parse("2026-12-25T23:59:59+09:00"))).toBe(
      true,
    )
    expect(isChristmasActive(Date.parse("2026-12-26T00:00:00+09:00"))).toBe(
      false,
    )
  })
})

describe("isChristmasShown", () => {
  const before = Date.parse("2026-12-24T12:00:00+09:00")
  test("期間外でも ?xmas=1 なら出す（確認用）", () => {
    expect(isChristmasShown("https://www.aipictors.com/?xmas=1", before)).toBe(
      true,
    )
    expect(isChristmasShown("https://www.aipictors.com/", before)).toBe(false)
  })
  test("期間中はいつも出す", () => {
    expect(
      isChristmasShown(
        "https://www.aipictors.com/",
        Date.parse("2026-12-25T12:00:00+09:00"),
      ),
    ).toBe(true)
  })
})
