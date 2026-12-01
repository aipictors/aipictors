/**
 * 「お手続きの続き」（app/components/checkout-recovery-dialog.tsx）のための端末の記録（localStorage）
 * - 決済画面へ移った時刻: この端末で決済を始めた人は 15 分おきに、ほかの人は 6 時間おきにだけサーバーに確かめる（ページを開くたびに聞かない）
 * - 「お手続きの続き」を押した時刻: 決済後の画面で「押して戻ってきて払った」を数える
 */
const STARTED_KEY = "aipictors-checkout-started-at"
const CHECKED_KEY = "aipictors-checkout-recovery-checked-at"
const RESUMED_KEY = "aipictors-checkout-recovery-resumed"

const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE
/** この期間に決済を始めた人を「決済を始めた人」として扱う（サーバーの判定と同じ 7 日） */
const STARTED_WINDOW_MS = 7 * DAY
const CHECK_INTERVAL_STARTED_MS = 15 * MINUTE
const CHECK_INTERVAL_DEFAULT_MS = 6 * 60 * MINUTE
/** 押してから払うまでを数える期間 */
const RESUMED_WINDOW_MS = 2 * DAY

const readNumber = (key: string): number | null => {
  try {
    const value = Number(window.localStorage.getItem(key))
    return Number.isFinite(value) && value > 0 ? value : null
  } catch (_error) {
    return null
  }
}

const write = (key: string, value: string | null) => {
  try {
    if (value === null) {
      window.localStorage.removeItem(key)
    } else {
      window.localStorage.setItem(key, value)
    }
  } catch (_error) {
    // 保存できなければ、次も確かめるだけ
  }
}

/** 決済画面（Stripe）へ移る直前に呼ぶ */
export function markCheckoutStarted(now = Date.now()) {
  write(STARTED_KEY, String(now))
}

/** 今サーバーに確かめるか */
export function shouldCheckCheckoutRecovery(now = Date.now()): boolean {
  const checkedAt = readNumber(CHECKED_KEY)
  if (checkedAt === null) return true
  const startedAt = readNumber(STARTED_KEY)
  const isRecentlyStarted =
    startedAt !== null && now - startedAt < STARTED_WINDOW_MS
  const interval = isRecentlyStarted
    ? CHECK_INTERVAL_STARTED_MS
    : CHECK_INTERVAL_DEFAULT_MS
  return now - checkedAt >= interval
}

export function markCheckoutRecoveryChecked(now = Date.now()) {
  write(CHECKED_KEY, String(now))
}

/** 閉じた・押したあとは、決済を始めた人として扱わない（15 分おきに聞き続けない） */
export function clearCheckoutStarted() {
  write(STARTED_KEY, null)
}

export function markCheckoutRecoveryResumed(kind: string, now = Date.now()) {
  write(RESUMED_KEY, JSON.stringify({ kind, at: now }))
}

/**
 * 決済後の画面で呼ぶ。「お手続きの続き」を押してから 2 日以内なら、その種類を返して消す（1 回だけ）
 */
export function takeCheckoutRecoveryResumed(now = Date.now()): string | null {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(RESUMED_KEY)
  } catch (_error) {
    return null
  }
  if (raw === null) return null
  write(RESUMED_KEY, null)
  try {
    const value = JSON.parse(raw) as { kind?: unknown; at?: unknown }
    if (typeof value.at !== "number" || now - value.at > RESUMED_WINDOW_MS) {
      return null
    }
    return typeof value.kind === "string" ? value.kind : "unknown"
  } catch (_error) {
    return null
  }
}
