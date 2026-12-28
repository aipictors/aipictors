import { describe, expect, test } from "bun:test"
import {
  getJapaneseHolidays,
  getJapaneseHolidaysOfMonth,
} from "~/routes/($lang).my.calendar/utils/japanese-holidays"

const toText = (year: number) =>
  getJapaneseHolidays(year).map(
    (holiday) => `${holiday.month}/${holiday.day} ${holiday.name}`,
  )

describe("getJapaneseHolidays", () => {
  // 内閣府の「国民の祝日」の一覧と同じ
  test("2026 年（9 月に国民の休日がある）", () => {
    expect(toText(2026)).toEqual([
      "1/1 元日",
      "1/12 成人の日",
      "2/11 建国記念の日",
      "2/23 天皇誕生日",
      "3/20 春分の日",
      "4/29 昭和の日",
      "5/3 憲法記念日",
      "5/4 みどりの日",
      "5/5 こどもの日",
      "5/6 振替休日",
      "7/20 海の日",
      "8/11 山の日",
      "9/21 敬老の日",
      "9/22 国民の休日",
      "9/23 秋分の日",
      "10/12 スポーツの日",
      "11/3 文化の日",
      "11/23 勤労感謝の日",
    ])
  })

  test("2027 年（春分の日が日曜日で振替休日）", () => {
    expect(toText(2027)).toEqual([
      "1/1 元日",
      "1/11 成人の日",
      "2/11 建国記念の日",
      "2/23 天皇誕生日",
      "3/21 春分の日",
      "3/22 振替休日",
      "4/29 昭和の日",
      "5/3 憲法記念日",
      "5/4 みどりの日",
      "5/5 こどもの日",
      "7/19 海の日",
      "8/11 山の日",
      "9/20 敬老の日",
      "9/23 秋分の日",
      "10/11 スポーツの日",
      "11/3 文化の日",
      "11/23 勤労感謝の日",
    ])
  })

  test("2025 年（5/6 と 11/24 が振替休日）", () => {
    const texts = toText(2025)
    expect(texts).toContain("2/24 振替休日")
    expect(texts).toContain("5/6 振替休日")
    expect(texts).toContain("11/24 振替休日")
    expect(texts).toContain("9/23 秋分の日")
    expect(texts).toHaveLength(19)
  })

  test("月ごと", () => {
    expect([...getJapaneseHolidaysOfMonth(2027, 3)]).toEqual([
      [21, "春分の日"],
      [22, "振替休日"],
    ])
    expect(getJapaneseHolidaysOfMonth(2027, 6).size).toBe(0)
  })
})
