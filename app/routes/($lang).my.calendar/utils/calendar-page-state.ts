import * as v from "valibot"
import type { CalendarWork } from "~/routes/($lang).my.calendar/components/calendar-work-fragment"
import {
  type CalendarImageAdjust,
  DEFAULT_IMAGE_ADJUST,
  MAX_IMAGE_ZOOM,
  MIN_IMAGE_ZOOM,
} from "~/routes/($lang).my.calendar/utils/calendar-image-placement"
import {
  CALENDAR_LAYOUTS,
  type CalendarLayoutId,
  isCalendarLayoutId,
  MAX_CALENDAR_CELLS,
} from "~/routes/($lang).my.calendar/utils/calendar-layouts"

/** 余白に入れるもの（BLUR は同じ絵のぼかし） */
export type CalendarMargin = "BLUR" | "COLOR"

export type CalendarCell = CalendarImageAdjust & { work: CalendarWork | null }

/** 1 か月分の絵の設定 */
export type CalendarPageState = {
  layout: CalendarLayoutId
  /** 分け方のコマより多くてもよい（少ない分け方にしてから戻しても選んだ作品を残す） */
  cells: CalendarCell[]
  margin: CalendarMargin
  marginColor: string
  /** コマの間のすきま（版下の px） */
  gap: number
  gapColor: string
}

export const MAX_CALENDAR_GAP = 80

export const EMPTY_CELL: CalendarCell = { ...DEFAULT_IMAGE_ADJUST, work: null }

export const createCalendarPage = (
  work: CalendarWork | null,
): CalendarPageState => ({
  layout: "SINGLE",
  cells: [{ ...EMPTY_CELL, work }],
  margin: "BLUR",
  marginColor: "#ffffff",
  gap: 24,
  gapColor: "#ffffff",
})

/** 今の分け方で使うコマ */
export function getVisibleCells(page: CalendarPageState): CalendarCell[] {
  return CALENDAR_LAYOUTS[page.layout].map(
    (_, index) => page.cells[index] ?? EMPTY_CELL,
  )
}

/**
 * 分け方を変える。空いたコマには、まだ使っていない作品から順に入れる（足りなければ空のまま）
 */
export function changeLayout(
  page: CalendarPageState,
  layout: CalendarLayoutId,
  candidates: CalendarWork[],
): CalendarPageState {
  const cells = getVisibleCells({ ...page, layout })
  const usedIds = new Set(cells.map((cell) => cell.work?.id))
  const rest = candidates.filter((work) => !usedIds.has(work.id))
  const filled = cells.map((cell) =>
    cell.work === null ? { ...cell, work: rest.shift() ?? null } : cell,
  )
  return {
    ...page,
    layout,
    cells: [...filled, ...page.cells.slice(filled.length)],
  }
}

export function updateCell(
  page: CalendarPageState,
  index: number,
  patch: Partial<CalendarCell>,
): CalendarPageState {
  const length = Math.max(page.cells.length, index + 1)
  return {
    ...page,
    cells: Array.from({ length }, (_, i) => {
      const cell = page.cells[i] ?? EMPTY_CELL
      return i === index ? { ...cell, ...patch } : cell
    }),
  }
}

/** コマの作品を選んだ順に入れ替える（位置と大きさは絵ごとに違うので元に戻す） */
export function setCellWorks(
  page: CalendarPageState,
  works: CalendarWork[],
): CalendarPageState {
  return {
    ...page,
    cells: getVisibleCells(page).map((cell, index) => {
      const work = works[index] ?? null
      return work?.id === cell.work?.id ? cell : { ...EMPTY_CELL, work }
    }),
  }
}

const colorSchema = v.pipe(v.string(), v.regex(/^#[0-9a-f]{6}$/i))
const positionSchema = v.nullable(
  v.pipe(v.number(), v.minValue(0), v.maxValue(1)),
)

const pageSchema = v.object({
  layout: v.pipe(
    v.string(),
    v.check(isCalendarLayoutId),
    v.transform((value) => (isCalendarLayoutId(value) ? value : "SINGLE")),
  ),
  cells: v.pipe(
    v.array(
      v.object({
        fit: v.picklist(["AUTO", "COVER", "CONTAIN"]),
        zoom: v.pipe(
          v.number(),
          v.minValue(MIN_IMAGE_ZOOM),
          v.maxValue(MAX_IMAGE_ZOOM),
        ),
        positionX: positionSchema,
        positionY: positionSchema,
        work: v.nullable(
          v.object({
            id: v.string(),
            title: v.string(),
            imageURL: v.string(),
            imageWidth: v.number(),
            imageHeight: v.number(),
            largeThumbnailImageURL: v.string(),
            smallThumbnailImageURL: v.string(),
            likesCount: v.number(),
          }),
        ),
      }),
    ),
    v.maxLength(MAX_CALENDAR_CELLS),
  ),
  margin: v.picklist(["BLUR", "COLOR"]),
  marginColor: colorSchema,
  gap: v.pipe(v.number(), v.minValue(0), v.maxValue(MAX_CALENDAR_GAP)),
  gapColor: colorSchema,
})

const savedCalendarSchema = v.object({
  year: v.pipe(v.number(), v.integer()),
  weekStart: v.picklist(["SUNDAY", "MONDAY"]),
  showCaption: v.boolean(),
  showQrCode: v.boolean(),
  pages: v.pipe(v.array(pageSchema), v.length(12)),
})

export type SavedCalendar = v.InferOutput<typeof savedCalendarSchema>

const storageKeyOf = (userId: string) => `my-calendar:v1:${userId}`

/** この端末に残した編集の途中（壊れている・ないときは null） */
export function loadSavedCalendar(userId: string): SavedCalendar | null {
  try {
    const text = window.localStorage.getItem(storageKeyOf(userId))
    if (text === null) return null
    const result = v.safeParse(savedCalendarSchema, JSON.parse(text))
    return result.success ? result.output : null
  } catch {
    return null
  }
}

export function saveCalendar(userId: string, calendar: SavedCalendar) {
  try {
    window.localStorage.setItem(storageKeyOf(userId), JSON.stringify(calendar))
  } catch {
    // 保存できない端末（容量切れ・プライベートモード）でも作成は続けられる
  }
}
