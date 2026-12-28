export type WeekStart = "SUNDAY" | "MONDAY"

/**
 * 月の日付を週ごとの行に並べる（前後の月の日は null）。行は 4〜6 行
 */
export function getCalendarMonthGrid(
  year: number,
  month: number,
  weekStart: WeekStart,
): (number | null)[][] {
  const firstWeekday = new Date(year, month - 1, 1).getDay()
  const daysInMonth = new Date(year, month, 0).getDate()
  const offset = weekStart === "MONDAY" ? (firstWeekday + 6) % 7 : firstWeekday
  const cells: (number | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)
  const rows: (number | null)[][] = []
  for (let index = 0; index < cells.length; index += 7) {
    rows.push(cells.slice(index, index + 7))
  }
  return rows
}

/**
 * 列の位置（0〜6）の曜日（0 = 日曜日）
 */
export function weekdayOfColumn(column: number, weekStart: WeekStart): number {
  return weekStart === "MONDAY" ? (column + 1) % 7 : column
}
