/**
 * 日本の祝日（国民の祝日に関する法律。2020 年以降の決まり）を計算する。
 * 春分・秋分は国立天文台の暦要項と同じ近似式（1980〜2099 年）。
 * 特例（2020・2021 年の五輪の移動など）は扱わないので、カレンダーで選べる年は今年の前後だけにする
 */

export type JapaneseHoliday = {
  /** 1〜12 */
  month: number
  day: number
  name: string
}

/**
 * その月の n 回目の月曜日（1〜31）
 */
function nthMonday(year: number, month: number, n: number): number {
  const firstWeekday = new Date(year, month - 1, 1).getDay()
  const firstMonday = 1 + ((8 - firstWeekday) % 7)
  return firstMonday + (n - 1) * 7
}

function vernalEquinoxDay(year: number): number {
  return Math.floor(
    20.8431 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4),
  )
}

function autumnalEquinoxDay(year: number): number {
  return Math.floor(
    23.2488 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4),
  )
}

const toKey = (month: number, day: number) => month * 100 + day

/**
 * その年の祝日を日付順に返す（振替休日・国民の休日を含む）
 */
export function getJapaneseHolidays(year: number): JapaneseHoliday[] {
  const base: JapaneseHoliday[] = [
    { month: 1, day: 1, name: "元日" },
    { month: 1, day: nthMonday(year, 1, 2), name: "成人の日" },
    { month: 2, day: 11, name: "建国記念の日" },
    { month: 2, day: 23, name: "天皇誕生日" },
    { month: 3, day: vernalEquinoxDay(year), name: "春分の日" },
    { month: 4, day: 29, name: "昭和の日" },
    { month: 5, day: 3, name: "憲法記念日" },
    { month: 5, day: 4, name: "みどりの日" },
    { month: 5, day: 5, name: "こどもの日" },
    { month: 7, day: nthMonday(year, 7, 3), name: "海の日" },
    { month: 8, day: 11, name: "山の日" },
    { month: 9, day: nthMonday(year, 9, 3), name: "敬老の日" },
    { month: 9, day: autumnalEquinoxDay(year), name: "秋分の日" },
    { month: 10, day: nthMonday(year, 10, 2), name: "スポーツの日" },
    { month: 11, day: 3, name: "文化の日" },
    { month: 11, day: 23, name: "勤労感謝の日" },
  ]

  const byKey = new Map<number, JapaneseHoliday>()
  for (const holiday of base) {
    byKey.set(toKey(holiday.month, holiday.day), holiday)
  }

  // 振替休日: 祝日が日曜日のときは、その後のいちばん近い祝日でない日
  for (const holiday of base) {
    const date = new Date(year, holiday.month - 1, holiday.day)
    if (date.getDay() !== 0) continue
    const next = new Date(date)
    do {
      next.setDate(next.getDate() + 1)
    } while (byKey.has(toKey(next.getMonth() + 1, next.getDate())))
    byKey.set(toKey(next.getMonth() + 1, next.getDate()), {
      month: next.getMonth() + 1,
      day: next.getDate(),
      name: "振替休日",
    })
  }

  // 国民の休日: 前日と翌日が祝日の平日（9 月の敬老の日と秋分の日の間など）
  for (const holiday of base) {
    const date = new Date(year, holiday.month - 1, holiday.day + 2)
    if (!byKey.has(toKey(date.getMonth() + 1, date.getDate()))) continue
    const between = new Date(year, holiday.month - 1, holiday.day + 1)
    const key = toKey(between.getMonth() + 1, between.getDate())
    if (byKey.has(key) || between.getDay() === 0) continue
    byKey.set(key, {
      month: between.getMonth() + 1,
      day: between.getDate(),
      name: "国民の休日",
    })
  }

  return [...byKey.values()].sort(
    (a, b) => toKey(a.month, a.day) - toKey(b.month, b.day),
  )
}

/**
 * その月の祝日を 日 → 名前 で返す
 */
export function getJapaneseHolidaysOfMonth(
  year: number,
  month: number,
): Map<number, string> {
  return new Map(
    getJapaneseHolidays(year)
      .filter((holiday) => holiday.month === month)
      .map((holiday) => [holiday.day, holiday.name]),
  )
}
