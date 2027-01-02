import { msg } from "@lingui/core/macro"
import type { I18n } from "@lingui/core"
import { getLocaleConfig, toSupportedLocale } from "~/lib/i18n/locales"
/**
 * コイン履歴の表示用の変換（文言・日付・まとめ）
 */

export type CoinType = "FREE" | "PREMIUM"

export type LedgerItem = {
  id: number
  coinType: CoinType
  delta: number
  kind: string
  reason: string | null
  source: string | null
  createdAt: number
  /** 推した相手（推した行だけ。名前が取れなければ null） */
  supportRecipient?: { userId: string; name: string | null }
}

export type LedgerFilter = "all" | "received" | "used" | "expired"

type LedgerGroup = {
  key: string
  coinType: CoinType
  kind: string
  label: string
  /** 推した作品など、その行に関係するページ */
  href: string | null
  count: number
  delta: number
  firstAt: number
  lastAt: number
}

type LedgerDay = {
  dateKey: string
  at: number
  groups: LedgerGroup[]
}

const JST_OFFSET_SECONDS = 9 * 60 * 60
const SECONDS_PER_DAY = 24 * 60 * 60

/** JST の日付キー（YYYY-MM-DD） */
export const getJstDateKey = (unixSeconds: number) => {
  return new Date((unixSeconds + JST_OFFSET_SECONDS) * 1000)
    .toISOString()
    .slice(0, 10)
}

const isJstMidnight = (unixSeconds: number) => {
  return (unixSeconds + JST_OFFSET_SECONDS) % SECONDS_PER_DAY === 0
}

const pad = (value: number) => String(value).padStart(2, "0")

const toJstParts = (unixSeconds: number) => {
  const date = new Date((unixSeconds + JST_OFFSET_SECONDS) * 1000)
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    weekday: date.getUTCDay(),
  }
}

export const formatJstTime = (unixSeconds: number) => {
  const parts = toJstParts(unixSeconds)
  return `${pad(parts.hour)}:${pad(parts.minute)}`
}

/** 履歴の日付の見出し（今日・昨日、去年以前は年つき） */
export const formatLedgerDay = (
  unixSeconds: number,
  nowSeconds: number,
  i18n: I18n,
) => {
  const dateKey = getJstDateKey(unixSeconds)

  if (dateKey === getJstDateKey(nowSeconds)) {
    return i18n._(msg`今日`)
  }

  if (dateKey === getJstDateKey(nowSeconds - SECONDS_PER_DAY)) {
    return i18n._(msg`昨日`)
  }

  const parts = toJstParts(unixSeconds)
  const now = toJstParts(nowSeconds)
  const weekday = new Intl.DateTimeFormat(
    getLocaleConfig(toSupportedLocale(i18n.locale)).intlLocale,
    { timeZone: "Asia/Tokyo", weekday: "short" },
  ).format(new Date(unixSeconds * 1000))
  const date =
    parts.year === now.year
      ? `${parts.month}/${parts.day}`
      : `${parts.year}/${parts.month}/${parts.day}`

  return `${date} (${weekday})`
}

/**
 * 失効日時の表示。日付が変わる瞬間（00:00）は「その前の日の 24:00」として出す
 */
export const formatExpiry = (
  expiresAt: number,
  nowSeconds: number,
  i18n: I18n,
) => {
  const isMidnight = isJstMidnight(expiresAt)
  const dateSeconds = isMidnight ? expiresAt - 1 : expiresAt
  const dateKey = getJstDateKey(dateSeconds)
  const time = isMidnight ? "24:00" : formatJstTime(expiresAt)

  if (dateKey === getJstDateKey(nowSeconds)) {
    return `${i18n._(msg`今日`)} ${time}`
  }

  if (dateKey === getJstDateKey(nowSeconds + SECONDS_PER_DAY)) {
    return `${i18n._(msg`明日`)} ${time}`
  }

  const parts = toJstParts(dateSeconds)
  const now = toJstParts(nowSeconds)
  const date =
    parts.year === now.year
      ? `${parts.month}/${parts.day}`
      : `${parts.year}/${parts.month}/${parts.day}`

  return `${date} ${time}`
}

/** 履歴の 1 行の見出し。内部の識別子をそのまま見せない */
export const getLedgerLabel = (row: LedgerItem, i18n: I18n) => {
  const reason = row.reason ?? ""
  const source = row.source ?? ""

  if (row.kind === "EXPIRE") {
    return i18n._(msg`有効期限切れ`)
  }

  if (reason === "ADMIN_BULK_ADJUST") {
    return i18n._(msg`運営による調整`)
  }

  if (reason === "image-generation:cancel-refund") {
    return i18n._(msg`生成キャンセルの返却`)
  }

  if (reason.startsWith("image-generation:")) {
    const type = reason.slice("image-generation:".length)

    if (type.startsWith("reserved:")) {
      return i18n._(msg`画像生成（予約）`)
    }
    if (
      type === "image_to_image" ||
      type === "inpainting" ||
      type === "img2img"
    ) {
      return i18n._(msg`画像修正`)
    }
    if (type === "flux") {
      return i18n._(msg`画像生成（FLUX）`)
    }
    if (type === "gemini-2.5-flash-image") {
      return i18n._(msg`画像生成（Gemini Nano Banana）`)
    }
    if (type === "gemini-3.1-flash-image-preview") {
      return i18n._(msg`画像生成（Gemini Nano Banana 2）`)
    }
    return i18n._(msg`画像生成`)
  }

  if (reason === "work-comment-support") {
    // 受け取った側の行も同じ理由で入るので、増えた行は「推してもらった」
    if (row.delta > 0) return i18n._(msg`コメントで推してもらった`)
    const name = row.supportRecipient?.name
    return name
      ? i18n._(msg`${name}さんをコメントで推した`)
      : i18n._(msg`コメントで推した`)
  }

  if (reason === "coin support" || source.startsWith("profile-support:")) {
    // 受け取った側の行も同じ理由で入るので、増えた行は「推してもらった」
    if (row.delta > 0) return i18n._(msg`推してもらった`)
    const name = row.supportRecipient?.name
    return name
      ? i18n._(msg`${name}さんを推した`)
      : i18n._(msg`ユーザーを推した`)
  }

  if (reason === "coin support received") {
    return i18n._(msg`推してもらった`)
  }

  if (reason === "support rollback refund") {
    return i18n._(msg`推しの取り消しで返却`)
  }

  if (
    reason === "premium-coin-purchase" ||
    reason === "premium-coin-webhook-backfill" ||
    reason === "Stripe checkout completed"
  ) {
    return i18n._(
      msg({
        message: `プレミアムコインを購入`,
        context: "Purchased premium coins",
      }),
    )
  }

  const dailyGrant = reason.match(
    /^(FREE|LITE|STANDARD|PREMIUM) (?:daily|initial) generation coin grant$/,
  )

  if (dailyGrant) {
    return dailyGrant[1] === "FREE"
      ? i18n._(msg`毎日のコイン`)
      : i18n._(msg`毎日のコイン（${dailyGrant[1]}）`)
  }

  // 実績の報酬やキャンペーンは、理由がそのまま読める日本語で入っている
  if (reason.length > 0 && !/^[ -~]+$/.test(reason)) {
    return reason
  }

  if (row.kind === "CONSUME") {
    return i18n._(msg`コインを使用`)
  }

  return i18n._(msg`コインを受け取り`)
}

/**
 * 行に関係するページ。コメントの推しは source が work-comment:<作品 ID>:… なので、その作品を開く
 * （コメントを消すと推しの行き先が分からなくなっていた）。プロフィールからの推しは、推した相手のページを開く
 */
export const getLedgerHref = (row: LedgerItem): string | null => {
  const match = (row.source ?? "").match(/^work-comment:(\d+):/)
  if (match) return `/posts/${match[1]}`
  return row.supportRecipient ? `/users/${row.supportRecipient.userId}` : null
}

export const matchesLedgerFilter = (row: LedgerItem, filter: LedgerFilter) => {
  if (filter === "all") return true
  if (filter === "expired") return row.kind === "EXPIRE"
  if (filter === "used") return row.kind === "CONSUME"
  return row.kind !== "EXPIRE" && row.kind !== "CONSUME"
}

/**
 * 日付ごとに分け、同じ内容が続く行は 1 行にまとめる（連続で生成すると同じ行が何十も並ぶため）。
 * rows は新しい順で渡す
 */
export const groupLedgerByDay = (
  rows: LedgerItem[],
  i18n: I18n,
): LedgerDay[] => {
  const days: LedgerDay[] = []

  for (const row of rows) {
    const dateKey = getJstDateKey(row.createdAt)
    let day = days[days.length - 1]

    if (day?.dateKey !== dateKey) {
      day = { dateKey, at: row.createdAt, groups: [] }
      days.push(day)
    }

    const label = getLedgerLabel(row, i18n)
    const href = getLedgerHref(row)
    const last = day.groups[day.groups.length - 1]

    if (
      last &&
      last.coinType === row.coinType &&
      last.kind === row.kind &&
      last.label === label &&
      last.href === href
    ) {
      last.count += 1
      last.delta += row.delta
      last.firstAt = row.createdAt
      continue
    }

    day.groups.push({
      key: String(row.id),
      coinType: row.coinType,
      kind: row.kind,
      label,
      href,
      count: 1,
      delta: row.delta,
      firstAt: row.createdAt,
      lastAt: row.createdAt,
    })
  }

  return days
}

/** 今日もらった・使った・失効した枚数（プレミアムも含む） */
export const getTodayLedgerStats = (rows: LedgerItem[], nowSeconds: number) => {
  const todayKey = getJstDateKey(nowSeconds)
  const stats = { received: 0, used: 0, expired: 0 }

  for (const row of rows) {
    if (getJstDateKey(row.createdAt) !== todayKey) continue

    if (row.kind === "CONSUME") {
      stats.used += Math.abs(row.delta)
    } else if (row.kind === "EXPIRE") {
      stats.expired += Math.abs(row.delta)
    } else if (row.delta > 0) {
      stats.received += row.delta
    }
  }

  return stats
}
