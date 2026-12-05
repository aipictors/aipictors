/**
 * 作品が増えている途中のお題の日か（日本時間の今日と昨日）
 *
 * お題の日のページは URL ごとに拠点でキャッシュする。作品が増えている日に 10 分・古いもの 6 時間のままだと、
 * ページごと・入り方（再読み込みの HTML と、別の日から移ったときのデータ）ごとに数えた時刻がずれて、
 * 総件数から出すページ数が 1 ページ目と 2 ページ目で食い違っていた（Discord #不具合）
 */
export const isOngoingThemeDay = (
  year: number,
  month: number,
  day: number,
  now = Date.now(),
) => {
  const toJstDay = (time: number) =>
    new Date(time + 9 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const target = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
  return (
    target === toJstDay(now) || target === toJstDay(now - 24 * 60 * 60 * 1000)
  )
}

const THEME_DAY_PATH = /\/themes\/(\d{4})\/(\d{1,2})\/(\d{1,2})(?:\/|\.data)?$/

/** URL のパスが作品が増えている途中のお題の日のページか */
export const isOngoingThemeDayPath = (pathname: string, now = Date.now()) => {
  const match = pathname.match(THEME_DAY_PATH)
  if (!match) return false
  return isOngoingThemeDay(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    now,
  )
}
