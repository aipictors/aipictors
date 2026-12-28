import { afterEach, beforeEach, describe, expect, test } from "bun:test"
import { act, cleanup, renderHook } from "@testing-library/react"
import { useCalendarLibrary } from "~/routes/($lang).my.calendar/hooks/use-calendar-library"
import { loadCalendarLibrary } from "~/routes/($lang).my.calendar/utils/calendar-library"
import {
  createCalendarPage,
  type SavedCalendar,
} from "~/routes/($lang).my.calendar/utils/calendar-page-state"

const createCalendar = (year = 2027): SavedCalendar => ({
  year,
  weekStart: "SUNDAY",
  showCaption: false,
  showQrCode: false,
  showOfficialLogo: false,
  pages: Array.from({ length: 12 }, () => createCalendarPage(null)),
})

const waitForAutoSave = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 600)))

const renderLibrary = () => {
  const { result } = renderHook(() => useCalendarLibrary(createCalendar))
  act(() => result.current.initialize("1", createCalendar))
  return result
}

const setYear = (result: ReturnType<typeof renderLibrary>, year: number) =>
  act(() => result.current.setCalendar((calendar) => ({ ...calendar, year })))

const storedYears = () =>
  loadCalendarLibrary("1")?.entries.map((entry) => entry.calendar.year)

describe("カレンダーの切り替え", () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(cleanup)

  test("開いただけでは残さず、編集したら自動で残す", async () => {
    const result = renderLibrary()
    await waitForAutoSave()
    expect(loadCalendarLibrary("1")).toBeNull()
    setYear(result, 2028)
    await waitForAutoSave()
    expect(storedYears()).toEqual([2028])
  })

  test("自動で残す前に新しく作っても、前の編集が残る", () => {
    const result = renderLibrary()
    const firstId = result.current.library?.activeId ?? ""
    setYear(result, 2028)
    act(() => result.current.add(createCalendar(2029), "家族用"))
    expect(result.current.calendar.year).toBe(2029)
    expect(storedYears()).toEqual([2028, 2029])
    act(() => result.current.select(firstId))
    expect(result.current.calendar.year).toBe(2028)
  })

  test("前の形の編集を引き継ぎ、二重に増やさない", async () => {
    window.localStorage.setItem(
      "my-calendar:v1:1",
      JSON.stringify(createCalendar(2026)),
    )
    const result = renderLibrary()
    expect(result.current.calendar.year).toBe(2026)
    setYear(result, 2028)
    await waitForAutoSave()
    expect(storedYears()).toEqual([2028])
  })

  test("名前を変える・消す。最後の 1 件を消すと作り直す", () => {
    const result = renderLibrary()
    act(() => result.current.add(createCalendar(2028), null))
    act(() => result.current.rename("店用"))
    expect(loadCalendarLibrary("1")?.entries.map((e) => e.name)).toEqual([
      null,
      "店用",
    ])
    act(() => result.current.remove(createCalendar))
    expect(storedYears()).toEqual([2027])
    act(() => result.current.remove(() => createCalendar(2030)))
    expect(storedYears()).toEqual([2030])
    expect(result.current.calendar.year).toBe(2030)
  })

  test("別のタブで足したカレンダーを消さない", async () => {
    const first = renderLibrary()
    setYear(first, 2028)
    await waitForAutoSave()
    const second = renderLibrary()
    act(() => second.current.add(createCalendar(2029), null))
    setYear(first, 2030)
    await waitForAutoSave()
    expect(storedYears()).toEqual([2030, 2029])
  })
})
