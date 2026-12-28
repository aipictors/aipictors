import { describe, expect, test } from "bun:test"
import {
  getCalendarMonthGrid,
  weekdayOfColumn,
} from "~/routes/($lang).my.calendar/utils/calendar-month-grid"
import {
  getCoverSourceRect,
  shouldCoverImage,
} from "~/routes/($lang).my.calendar/utils/draw-calendar-page"

describe("getCalendarMonthGrid", () => {
  test("2027 年 1 月は金曜日から（日曜始まり）", () => {
    const rows = getCalendarMonthGrid(2027, 1, "SUNDAY")
    expect(rows[0]).toEqual([null, null, null, null, null, 1, 2])
    expect(rows).toHaveLength(6)
    expect(rows[5]).toEqual([31, null, null, null, null, null, null])
  })

  test("月曜始まり", () => {
    const rows = getCalendarMonthGrid(2027, 1, "MONDAY")
    expect(rows[0]).toEqual([null, null, null, null, 1, 2, 3])
    expect(rows).toHaveLength(5)
  })

  test("2027 年 2 月（28 日）", () => {
    const rows = getCalendarMonthGrid(2027, 2, "MONDAY")
    expect(rows).toHaveLength(4)
    expect(rows.flat().filter((day) => day !== null)).toHaveLength(28)
  })

  test("列の曜日", () => {
    expect(weekdayOfColumn(0, "SUNDAY")).toBe(0)
    expect(weekdayOfColumn(0, "MONDAY")).toBe(1)
    expect(weekdayOfColumn(6, "MONDAY")).toBe(0)
  })
})

describe("絵の入れ方", () => {
  test("AUTO は 4:3 に近い絵だけ切り抜く", () => {
    expect(shouldCoverImage("AUTO", 1536, 1152)).toBe(true)
    expect(shouldCoverImage("AUTO", 1920, 1080)).toBe(true)
    expect(shouldCoverImage("AUTO", 832, 1216)).toBe(false)
    expect(shouldCoverImage("COVER", 832, 1216)).toBe(true)
    expect(shouldCoverImage("CONTAIN", 1536, 1152)).toBe(false)
  })

  test("切り抜く範囲（縦長は上寄り）", () => {
    expect(getCoverSourceRect(1536, 1152, 2280, 1710)).toEqual({
      sx: 0,
      sy: 0,
      sw: 1536,
      sh: 1152,
    })
    const portrait = getCoverSourceRect(1000, 2000, 400, 300)
    expect(portrait.sw).toBe(1000)
    expect(portrait.sh).toBe(750)
    expect(portrait.sy).toBe(312.5)
  })
})
