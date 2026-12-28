import { describe, expect, test } from "bun:test"
import {
  getCalendarMonthGrid,
  weekdayOfColumn,
} from "~/routes/($lang).my.calendar/utils/calendar-month-grid"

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
