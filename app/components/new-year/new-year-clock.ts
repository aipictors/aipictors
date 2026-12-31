/** 日本時間の 2027/1/1 0:00 */
export const NEW_YEAR_AT = Date.parse("2027-01-01T00:00:00+09:00")

/** この時間だけ前になったら、部品を読み込んで時計を合わせる */
export const NEW_YEAR_LEAD_MS = 5 * 60_000

/** カウントダウンを画面に出すのは残り 1 分から */
export const COUNTDOWN_SECONDS = 60

/** 年が明けてからこの時間のうちに開いた人にも花火を出す */
export const CELEBRATION_ENTRY_MS = 60_000

/** 花火を出している時間 */
export const CELEBRATION_MS = 20_000

/** 動きの確認用: ?newyear-preview=15 で「残り 15 秒」から始める */
export const getPreviewSeconds = (search: string): number | null => {
  const value = new URLSearchParams(search).get("newyear-preview")
  if (value === null) return null
  const seconds = Number(value)
  return Number.isFinite(seconds) && seconds >= 0 && seconds <= 120
    ? seconds
    : 15
}

export type NewYearPhase =
  | { type: "waiting" }
  | { type: "counting"; seconds: number }
  | { type: "celebrating" }
  | { type: "over" }

export const getNewYearPhase = (
  now: number,
  target: number,
  openedAt: number,
): NewYearPhase => {
  const remaining = target - now
  if (remaining > COUNTDOWN_SECONDS * 1000) return { type: "waiting" }
  if (remaining > 0) {
    return { type: "counting", seconds: Math.ceil(remaining / 1000) }
  }
  if (openedAt - target > CELEBRATION_ENTRY_MS) return { type: "over" }
  // 年が明けてから開いた人は、開いたときから数える
  return now - Math.max(target, openedAt) < CELEBRATION_MS
    ? { type: "celebrating" }
    : { type: "over" }
}

/**
 * 端末の時計のずれ（足すと正しい時刻になるミリ秒）。Cloudflare の /cdn-cgi/trace の ts で合わせる（Worker は動かない）
 */
export const fetchClockOffset = async (): Promise<number> => {
  try {
    const sentAt = Date.now()
    const response = await fetch("/cdn-cgi/trace", { cache: "no-store" })
    const receivedAt = Date.now()
    const matched = /^ts=([\d.]+)$/m.exec(await response.text())
    if (!response.ok || matched === null) return 0
    return Number(matched[1]) * 1000 - (sentAt + receivedAt) / 2
  } catch {
    return 0
  }
}
