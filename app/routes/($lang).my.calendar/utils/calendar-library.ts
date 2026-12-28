import * as v from "valibot"
import {
  loadSavedCalendar,
  type SavedCalendar,
  savedCalendarSchema,
  storageKeyOf as singleStorageKeyOf,
} from "~/routes/($lang).my.calendar/utils/calendar-page-state"

export const MAX_CALENDARS = 20
export const MAX_CALENDAR_NAME_LENGTH = 40

const entrySchema = v.object({
  id: v.string(),
  /** 付けていないときは null（年と番号から自動の名前を出す） */
  name: v.nullable(v.string()),
  /** 自動の名前に使う番号 */
  number: v.pipe(v.number(), v.integer(), v.minValue(1)),
  calendar: savedCalendarSchema,
})

const librarySchema = v.object({
  activeId: v.string(),
  entries: v.array(v.unknown()),
})

/** 名前を付けて残したカレンダー */
export type CalendarEntry = v.InferOutput<typeof entrySchema>

/** この端末に残したカレンダーの一覧（entries は 1 件以上） */
export type CalendarLibrary = { activeId: string; entries: CalendarEntry[] }

const storageKeyOf = (userId: string) => `my-calendar:v2:${userId}`

/** 前後の空白を除く。空なら null（自動の名前） */
export const normalizeCalendarName = (name: string): string | null =>
  name.trim().slice(0, MAX_CALENDAR_NAME_LENGTH) || null

export function createCalendarEntry(
  entries: CalendarEntry[],
  calendar: SavedCalendar,
  name: string | null = null,
): CalendarEntry {
  const number = Math.max(0, ...entries.map((entry) => entry.number)) + 1
  return { id: crypto.randomUUID(), name, number, calendar }
}

/** 同じ id があれば置き換え、なければ最後に足す */
export const putCalendarEntry = (
  entries: CalendarEntry[],
  entry: CalendarEntry,
): CalendarEntry[] =>
  entries.some((current) => current.id === entry.id)
    ? entries.map((current) => (current.id === entry.id ? entry : current))
    : [...entries, entry]

/**
 * 残したカレンダーを読む（ないときは null）。壊れている 1 件があっても、ほかは使う。
 * 1 つしか残せなかった頃の内容があれば、それを 1 件目にする
 */
export function loadCalendarLibrary(userId: string): CalendarLibrary | null {
  try {
    const text = window.localStorage.getItem(storageKeyOf(userId))
    const result = v.safeParse(librarySchema, JSON.parse(text ?? "null"))
    if (result.success) {
      const entries = result.output.entries.flatMap((value) => {
        const entry = v.safeParse(entrySchema, value)
        return entry.success ? [entry.output] : []
      })
      if (entries.length > 0) {
        const { activeId } = result.output
        return {
          activeId: entries.some((entry) => entry.id === activeId)
            ? activeId
            : entries[0].id,
          entries,
        }
      }
    }
  } catch {
    // 壊れている・読めないときは下で前の形を試す
  }
  const single = loadSavedCalendar(userId)
  if (single === null) return null
  // 残すまでは読むたびにここへ来るので、同じ id にする（変わると別のカレンダーとして増える）
  const entry = { ...createCalendarEntry([], single), id: "single" }
  return { activeId: entry.id, entries: [entry] }
}

/** 残せたかどうかを返す（容量切れ・プライベートモードでは false） */
export function saveCalendarLibrary(
  userId: string,
  library: CalendarLibrary,
): boolean {
  try {
    window.localStorage.setItem(storageKeyOf(userId), JSON.stringify(library))
    window.localStorage.removeItem(singleStorageKeyOf(userId))
    return true
  } catch {
    return false
  }
}
