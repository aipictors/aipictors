import type { I18n, MessageDescriptor } from "@lingui/core"
import { msg, plural } from "@lingui/core/macro"
import {
  DEFAULT_LOCALE,
  getLocaleConfig,
  type SupportedLocale,
} from "~/lib/i18n/locales"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"

/**
 * 有料リクエストとプランの API（/api/requests）。画面はすべてここを通す
 */

export type RequestPlan = {
  id: string
  userId: string
  title: string
  description: string
  category: string
  sampleImageUrls: string[]
  priceCoins: number
  deliveryDays: number
  imageCount: number
  revisionCount: number
  maxActive: number
  isAccepting: boolean
  allowsR18: boolean
  /** プレミアムコインだけで受け付ける（フリーコインでは申し込めない） */
  premiumOnly: boolean
  status: "ACTIVE" | "HIDDEN" | "DELETED"
  orderCount: number
  completedCount: number
  activeCount?: number
  /** 見本の画像がないときだけ: クリエイターの新しい投稿作品（公開中・全年齢）のサムネイル */
  workImageUrls?: string[]
  createdAt: number
  updatedAt: number
}

/** プランに出す画像: 見本の画像、なければクリエイターの投稿作品のサムネイル */
export const planImageUrls = (plan: RequestPlan) =>
  plan.sampleImageUrls.length > 0
    ? plan.sampleImageUrls
    : (plan.workImageUrls ?? [])

/** リクエストを払うコイン（1 つの依頼はどちらか一方） */
export type RequestCoinType = "FREE" | "PREMIUM"

export type RequestSettings = {
  userId: string
  acceptsFreeRequests: boolean
  minCoins: number
  allowsR18: boolean
  /** 自由リクエストをプレミアムコインだけで受け付ける */
  premiumOnly: boolean
  maxActive: number
  note: string
}

/** 実績（依頼者が公開を許可した完了済みの依頼）。画像は透かし入りのものだけ */
export type RequestShowcaseItem = {
  requestId: string
  planId: string | null
  planTitle: string | null
  creatorUserId: string
  imageUrls: string[]
  /** R18 の依頼（一覧は年齢の確認のあとに r18=1 で読む） */
  isR18?: boolean
  completedAt: number | null
}

export type CreatorRequestProfile = {
  /** 新しい実績（12 件まで）と全部の数 */
  showcase?: RequestShowcaseItem[]
  showcaseCount?: number
  /** R18 の実績の数（中身は年齢の確認のあとに読む） */
  showcaseR18Count?: number
  plans: RequestPlan[]
  settings: RequestSettings
  activeCount: number
  freeRequestActiveCount: number
  completedCount: number
  canFreeRequest: boolean
}

export type RequestStatus =
  | "PENDING"
  | "ACCEPTED"
  | "DELIVERED"
  | "COMPLETED"
  | "DECLINED"
  | "CANCELED"
  | "EXPIRED"
  | "ADMIN_CANCELED"
  | "ADMIN_COMPLETED"

export type RequestMessage = {
  id: string
  senderUserId: string | null
  body: string
  imageUrls: string[]
  /** 相手が付けたリアクション（1 人 1 つ。古い API では無い） */
  reactions?: { userId: string; emoji: string }[]
  createdAt: number
  /** 送った人が送信を取り消した日時（当事者には本文・画像が届かない。古い API では無い） */
  deletedAt?: number | null
}

/** メッセージに付けられるリアクション（aipictors-api の MESSAGE_REACTIONS と同じ） */
export const REQUEST_MESSAGE_REACTIONS = ["👍", "❤️", "🙏", "😊", "🎉", "👀"]

export type CoinRequest = {
  id: string
  planId: string | null
  planTitle: string | null
  requesterUserId: string
  creatorUserId: string
  role: "REQUESTER" | "CREATOR" | "ADMIN"
  title: string
  body: string
  referenceImageUrls: string[]
  isR18: boolean
  priceCoins: number
  deliveryDays: number
  revisionLeft: number
  escrow: { freeCoins: number; premiumCoins: number; paidCoins: number } | null
  status: RequestStatus
  respondBy: number
  dueAt: number | null
  autoCompleteAt: number | null
  acceptedAt: number | null
  deliveredAt: number | null
  deliveryMessage: string | null
  deliveryImageUrls: string[]
  deliveredWorkId: string | null
  completedAt: number | null
  closedReason: string | null
  closedAt: number | null
  settlement: {
    feeCoins: number
    earnedCoins: number
    earnedYen: number
    freeCoins: number
    premiumCoins: number
  } | null
  reportCount?: number
  /** 依頼者が実績として公開を許可した（透かし入り・全年齢の依頼だけ） */
  showcaseAllowed?: boolean
  /** クリエイターが自分の実績に出さないことにした */
  showcaseHidden?: boolean
  /** 透かし入りの画像（null = まだ作っていない） */
  showcaseImageUrls?: string[] | null
  createdAt: number
  updatedAt: number
  messages?: RequestMessage[]
}

export class RequestsApiError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code)
  }
}

const parse = async <T>(response: Response): Promise<T> => {
  const json = (await response.json().catch(() => null)) as {
    error: string | null
    data: T
  } | null
  if (!response.ok || !json || json.error) {
    throw new RequestsApiError(
      json?.error ?? `HTTP_${response.status}`,
      response.status,
    )
  }
  return json.data
}

export const requestsGet = async <T>(
  params: Record<string, string | number | boolean | null | undefined>,
): Promise<T> => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === "") continue
    search.set(key, String(value))
  }
  const headers = await getViewerRequestHeaders().catch(() => ({}))
  return parse<T>(
    await fetch(`/api/requests?${search.toString()}`, { headers }),
  )
}

export const requestsPost = async <T>(
  body: Record<string, unknown>,
): Promise<T> => {
  const headers = await getViewerRequestHeaders({
    includeJsonContentType: true,
  })
  return parse<T>(
    await fetch("/api/requests", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  )
}

/** エラーの文言（画面の言語で） */
export const requestErrorMessage = (error: unknown, i18n: I18n) => {
  const code = error instanceof RequestsApiError ? error.code : ""
  const messages: Record<string, MessageDescriptor> = {
    INSUFFICIENT_COINS: msg`コインが足りません`,
    INVALID_REACTION: msg`このリアクションは使えません`,
    PREMIUM_ONLY: msg`このリクエストはプレミアムコインのみで受け付けています`,
    SELF_REQUEST: msg`自分にはリクエストできません`,
    PLAN_NOT_FOUND: msg`このプランは見つかりませんでした`,
    NOT_ACCEPTING: msg`いまはリクエストを受け付けていません`,
    PRICE_CHANGED: msg`プランの価格が変わりました。画面を更新してください`,
    FULL: msg`受付の上限に達しています。しばらくしてからお試しください`,
    TOO_MANY_PENDING: msg`このクリエイターへの承諾待ちのリクエストが多すぎます`,
    BELOW_MINIMUM: msg`最低コインより少ない金額です`,
    R18_NOT_ALLOWED: msg`このクリエイターは R18 のリクエストを受け付けていません`,
    BLOCKED: msg`このユーザーにはリクエストできません`,
    BODY_REQUIRED: msg`リクエストの内容を書いてください`,
    INVALID_PRICE: msg`金額は 100〜100,000 コインで指定してください`,
    INVALID_STATE: msg`状態が変わりました。画面を更新してください`,
    NOT_OVERDUE: msg`納期を過ぎるまでキャンセルできません`,
    NO_REVISIONS_LEFT: msg`修正の回数が残っていません`,
    DELIVERY_REQUIRED: msg`納品する画像を選んでください`,
    MESSAGE_REQUIRED: msg`メッセージを書いてください`,
    TITLE_REQUIRED: msg`タイトルを入れてください`,
    DESCRIPTION_REQUIRED: msg`説明を入れてください`,
    TOO_MANY_PLANS: msg`プランは 20 個までです`,
    DISABLED: msg`リクエストはいま停止中です`,
    Unauthorized: msg`ログインしてください`,
    CANNOT_UNSEND: msg`納品と修正のお願いは取り消せません`,
    MESSAGE_NOT_FOUND: msg`メッセージが見つかりません`,
    REASON_REQUIRED: msg`理由を書いてください`,
  }
  const message =
    messages[code] ?? msg`うまくいきませんでした。時間をおいてお試しください`
  return i18n._(message)
}

/** プランのカテゴリの表示名（キーの順に並べて出す） */
export const PLAN_CATEGORY_LABELS: Record<string, MessageDescriptor> = {
  ILLUSTRATION: msg`イラスト`,
  ICON: msg`アイコン`,
  CHARACTER: msg`キャラクター`,
  BACKGROUND: msg`背景`,
  WALLPAPER: msg`壁紙`,
  OTHER: msg({ message: `その他`, context: "Other" }),
}

/** カテゴリの表示名（未知のカテゴリはそのまま） */
export const planCategoryLabel = (category: string, i18n: I18n) => {
  const label = PLAN_CATEGORY_LABELS[category]
  return label ? i18n._(label) : category
}

const REQUEST_STATUS_LABELS: Record<RequestStatus, MessageDescriptor> = {
  PENDING: msg`承諾待ち`,
  ACCEPTED: msg`制作中`,
  DELIVERED: msg`納品済み`,
  COMPLETED: msg({ message: `完了`, context: "Completed" }),
  DECLINED: msg`お断り`,
  CANCELED: msg({ message: `キャンセル`, context: "Canceled" }),
  EXPIRED: msg`期限切れ`,
  ADMIN_CANCELED: msg`運営がキャンセル`,
  ADMIN_COMPLETED: msg`運営が完了`,
}

export const requestStatusLabel = (status: RequestStatus, i18n: I18n) => {
  const label = REQUEST_STATUS_LABELS[status]
  return label ? i18n._(label) : status
}

export const REQUEST_FEE_RATE = 0.1

export const formatCoins = (
  n: number,
  locale: SupportedLocale = DEFAULT_LOCALE,
) => n.toLocaleString(getLocaleConfig(locale).intlLocale)

/** 残り時間（「あと 2 日」「あと 5 時間」「期限切れ」） */
export const formatRemaining = (unixSeconds: number | null, i18n: I18n) => {
  if (!unixSeconds) return ""
  const diff = unixSeconds - Math.floor(Date.now() / 1000)
  if (diff <= 0) return i18n._(msg`期限を過ぎています`)
  const days = Math.floor(diff / 86400)
  if (days >= 1) {
    return i18n._(msg`${plural(days, { other: `あと ${days} 日` })}`)
  }
  const hours = Math.max(1, Math.floor(diff / 3600))
  return i18n._(msg`${plural(hours, { other: `あと ${hours} 時間` })}`)
}

export const formatDateTime = (unixSeconds: number | null) => {
  if (!unixSeconds) return ""
  const d = new Date(unixSeconds * 1000)
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}
