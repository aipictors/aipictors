import { useEffect, useRef, useState } from "react"
import {
  type CalendarEntry,
  type CalendarLibrary,
  createCalendarEntry,
  loadCalendarLibrary,
  putCalendarEntry,
  saveCalendarLibrary,
} from "~/routes/($lang).my.calendar/utils/calendar-library"
import type { SavedCalendar } from "~/routes/($lang).my.calendar/utils/calendar-page-state"

/**
 * 編集中のカレンダーと、この端末に残したカレンダーの一覧。
 * 編集は自動で残す。開いただけのときは残さない
 * （残すと、後から投稿した作品が最初の割り当てに入らなくなる）
 */
export function useCalendarLibrary(initialCalendar: () => SavedCalendar) {
  const [calendar, setCalendar] = useState(initialCalendar)
  const [library, setLibrary] = useState<CalendarLibrary | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [isSaveFailed, setIsSaveFailed] = useState(false)
  /** 最後に残した（または読んだ）内容。同じなら残すものはない */
  const savedRef = useRef<SavedCalendar | null>(null)

  const open = (nextLibrary: CalendarLibrary) => {
    const entry = nextLibrary.entries.find(
      (item) => item.id === nextLibrary.activeId,
    )
    if (entry === undefined) return
    savedRef.current = entry.calendar
    setLibrary(nextLibrary)
    setCalendar(entry.calendar)
  }

  const save = (nextUserId: string, nextLibrary: CalendarLibrary) =>
    setIsSaveFailed(!saveCalendarLibrary(nextUserId, nextLibrary))

  /** 今の編集を入れた一覧。別のタブで足したカレンダーを消さないように、残してある一覧へ重ねる */
  const collectEntries = (current: CalendarLibrary): CalendarEntry[] => {
    const active = current.entries.find((item) => item.id === current.activeId)
    const stored =
      (userId === null ? null : loadCalendarLibrary(userId))?.entries ??
      current.entries
    return active === undefined
      ? stored
      : putCalendarEntry(stored, { ...active, calendar })
  }

  const initialize = (nextUserId: string, create: () => SavedCalendar) => {
    const stored = loadCalendarLibrary(nextUserId)
    setUserId(nextUserId)
    if (stored !== null) {
      open(stored)
      return
    }
    const first = createCalendarEntry([], create())
    open({ activeId: first.id, entries: [first] })
  }

  // 絵をドラッグしている間は何度も変わるので、止まってから残す
  useEffect(() => {
    if (userId === null || library === null || savedRef.current === calendar) {
      return
    }
    const timer = setTimeout(() => {
      const next = { ...library, entries: collectEntries(library) }
      savedRef.current = calendar
      setLibrary(next)
      save(userId, next)
    }, 500)
    return () => clearTimeout(timer)
  }, [calendar, library, userId])

  /** 今の編集を残してから、一覧を変えて開く */
  const change = (
    update: (entries: CalendarEntry[], activeId: string) => CalendarLibrary,
  ) => {
    if (userId === null || library === null) return
    const next = update(collectEntries(library), library.activeId)
    open(next)
    save(userId, next)
  }

  const select = (id: string) =>
    change((entries) => ({ activeId: id, entries }))

  const add = (source: SavedCalendar, name: string | null) =>
    change((entries) => {
      const entry = createCalendarEntry(entries, source, name)
      return { activeId: entry.id, entries: [...entries, entry] }
    })

  const rename = (name: string | null) =>
    change((entries, activeId) => ({
      activeId,
      entries: entries.map((entry) =>
        entry.id === activeId ? { ...entry, name } : entry,
      ),
    }))

  /** 開いているカレンダーを消す。最後の 1 件のときは create の内容で作り直す */
  const remove = (create: () => SavedCalendar) =>
    change((entries, activeId) => {
      const rest = entries.filter((entry) => entry.id !== activeId)
      const next = rest.length > 0 ? rest : [createCalendarEntry([], create())]
      return { activeId: next[next.length - 1].id, entries: next }
    })

  return {
    calendar,
    setCalendar,
    library,
    isSaveFailed,
    initialize,
    select,
    add,
    rename,
    remove,
  }
}
