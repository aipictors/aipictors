import { beforeEach, describe, expect, test } from "bun:test"
import {
  type CalendarLibrary,
  createCalendarEntry,
  loadCalendarLibrary,
  normalizeCalendarName,
  putCalendarEntry,
  saveCalendarLibrary,
} from "~/routes/($lang).my.calendar/utils/calendar-library"
import {
  changeLayout,
  createCalendarPage,
  type SavedCalendar,
} from "~/routes/($lang).my.calendar/utils/calendar-page-state"

const work = {
  id: "1",
  title: "作品1",
  imageURL: "https://files.aipictors.com/a",
  imageWidth: 100,
  imageHeight: 100,
  largeThumbnailImageURL: "https://files.aipictors.com/b",
  smallThumbnailImageURL: "https://files.aipictors.com/c",
  likesCount: 1,
}

const createCalendar = (year: number): SavedCalendar => ({
  year,
  weekStart: "MONDAY",
  showCaption: true,
  showQrCode: true,
  showOfficialLogo: false,
  pages: Array.from({ length: 12 }, () =>
    changeLayout(createCalendarPage(work), "GRID_6", []),
  ),
})

const createLibrary = (): CalendarLibrary => {
  const first = createCalendarEntry([], createCalendar(2027))
  const second = createCalendarEntry([first], createCalendar(2028), "家族用")
  return { activeId: second.id, entries: [first, second] }
}

describe("カレンダーの一覧", () => {
  beforeEach(() => window.localStorage.clear())

  test("残した内容を読み戻す。人ごとに分ける", () => {
    const library = createLibrary()
    expect(saveCalendarLibrary("1", library)).toBe(true)
    expect(loadCalendarLibrary("1")).toEqual(library)
    expect(loadCalendarLibrary("2")).toBeNull()
  })

  test("1 つしか残せなかった頃の編集を 1 件目に引き継ぐ", () => {
    const calendar = createCalendar(2027)
    window.localStorage.setItem("my-calendar:v1:1", JSON.stringify(calendar))
    const library = loadCalendarLibrary("1")
    expect(library?.entries).toEqual([
      { id: "single", name: null, number: 1, calendar },
    ])
  })

  test("ロゴの設定ができる前に残したものは、ロゴありで読む", () => {
    const { showOfficialLogo: _, ...calendar } = createCalendar(2027)
    window.localStorage.setItem("my-calendar:v1:1", JSON.stringify(calendar))
    expect(
      loadCalendarLibrary("1")?.entries[0].calendar.showOfficialLogo,
    ).toBe(true)
  })

  test("壊れた 1 件だけを捨て、開いていたものがなければ先頭を開く", () => {
    const library = createLibrary()
    window.localStorage.setItem(
      "my-calendar:v2:1",
      JSON.stringify({
        ...library,
        entries: [library.entries[0], { id: library.activeId }],
      }),
    )
    expect(loadCalendarLibrary("1")).toEqual({
      activeId: library.entries[0].id,
      entries: [library.entries[0]],
    })
    window.localStorage.setItem("my-calendar:v2:1", "{")
    expect(loadCalendarLibrary("1")).toBeNull()
  })

  test("番号は使っている最大の次。同じ id は置き換える", () => {
    const { entries } = createLibrary()
    expect(createCalendarEntry([entries[1]], createCalendar(2027)).number).toBe(
      3,
    )
    const renamed = { ...entries[0], name: "店用" }
    expect(putCalendarEntry(entries, renamed)).toEqual([renamed, entries[1]])
  })

  test("空の名前は自動にする", () => {
    expect(normalizeCalendarName("  ")).toBeNull()
    expect(normalizeCalendarName(" 家族用 ")).toBe("家族用")
  })
})
