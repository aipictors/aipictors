import { beforeEach, describe, expect, test } from "bun:test"
import {
  CALENDAR_LAYOUT_IDS,
  CALENDAR_LAYOUTS,
  getLayoutRects,
  MAX_CALENDAR_CELLS,
} from "~/routes/($lang).my.calendar/utils/calendar-layouts"
import {
  changeLayout,
  createCalendarPage,
  getVisibleCells,
  loadSavedCalendar,
  saveCalendar,
  setCellWorks,
  updateCell,
} from "~/routes/($lang).my.calendar/utils/calendar-page-state"

const work = (id: string) => ({
  id,
  title: `作品${id}`,
  imageURL: "https://files.aipictors.com/a",
  imageWidth: 100,
  imageHeight: 100,
  largeThumbnailImageURL: "https://files.aipictors.com/b",
  smallThumbnailImageURL: "https://files.aipictors.com/c",
  likesCount: 1,
})

const idsOf = (page: ReturnType<typeof createCalendarPage>) =>
  getVisibleCells(page).map((cell) => cell.work?.id ?? null)

describe("分け方", () => {
  test("どの分け方も枠をちょうど埋める", () => {
    for (const layout of CALENDAR_LAYOUT_IDS) {
      const cells = CALENDAR_LAYOUTS[layout]
      const area = cells.reduce((sum, c) => sum + c.width * c.height, 0)
      expect(area).toBeCloseTo(1)
      expect(cells.length).toBeLessThanOrEqual(MAX_CALENDAR_CELLS)
    }
  })

  test("すきまはコマの間だけに空く", () => {
    const frame = { x: 100, y: 100, width: 2280, height: 1710 }
    expect(getLayoutRects("LEFT_1_RIGHT_2", frame, 20)).toEqual([
      { x: 100, y: 100, width: 1130, height: 1710 },
      { x: 1250, y: 100, width: 1130, height: 845 },
      { x: 1250, y: 965, width: 1130, height: 845 },
    ])
  })

  test("空いたコマには使っていない作品を入れ、減らして戻しても残る", () => {
    const works = ["1", "2", "3"].map(work)
    const three = changeLayout(
      createCalendarPage(works[0]),
      "LEFT_1_RIGHT_2",
      works,
    )
    expect(idsOf(three)).toEqual(["1", "2", "3"])
    const one = changeLayout(three, "SINGLE", works)
    expect(idsOf(one)).toEqual(["1"])
    expect(idsOf(changeLayout(one, "LEFT_1_RIGHT_2", []))).toEqual([
      "1",
      "2",
      "3",
    ])
    expect(idsOf(changeLayout(one, "GRID_4", works))).toEqual([
      "1",
      "2",
      "3",
      null,
    ])
  })

  test("作品を入れ替えると、変わった絵の調整だけ元に戻る", () => {
    let page = changeLayout(createCalendarPage(work("1")), "COLUMNS_2", [
      work("2"),
    ])
    page = updateCell(updateCell(page, 0, { zoom: 2 }), 1, { zoom: 3 })
    const next = setCellWorks(page, [work("1"), work("9")])
    expect(getVisibleCells(next).map((cell) => cell.zoom)).toEqual([2, 1])
  })
})

describe("端末への保存", () => {
  beforeEach(() => window.localStorage.clear())

  test("保存した内容を読み戻す。人ごとに分ける", () => {
    const calendar = {
      year: 2027,
      weekStart: "MONDAY" as const,
      showCaption: true,
      showQrCode: true,
      pages: Array.from({ length: 12 }, () =>
        changeLayout(createCalendarPage(work("1")), "GRID_6", [work("2")]),
      ),
    }
    saveCalendar("1", calendar)
    expect(loadSavedCalendar("1")).toEqual(calendar)
    expect(loadSavedCalendar("2")).toBeNull()
  })

  test("壊れた内容は使わない", () => {
    window.localStorage.setItem("my-calendar:v1:1", "{")
    expect(loadSavedCalendar("1")).toBeNull()
    window.localStorage.setItem("my-calendar:v1:1", '{"year":2027}')
    expect(loadSavedCalendar("1")).toBeNull()
  })
})
