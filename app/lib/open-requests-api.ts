import type { I18n, MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { RequestsApiError } from "~/lib/requests-api"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"

/**
 * 募集リクエスト（コンペ型）の API（/api/open-requests）。
 * 依頼者が報酬（購入したプレミアムコイン）を出して募集 → 誰でも画像で提案 → 依頼者が 1 件を採用。
 * 締切までに採用がなければ、いいねが一番多い提案を自動で採用（提案がなければ全額返却）
 */

export type OpenRequestStatus =
  | "OPEN"
  | "AWARDED"
  | "AUTO_AWARDED"
  | "ADMIN_AWARDED"
  | "EXPIRED"
  | "CANCELED"
  | "ADMIN_CANCELED"

export type OpenRequestComment = {
  id: string
  proposalId: string
  userId: string
  body: string
  createdAt: number
}

export type OpenRequestProposal = {
  id: string
  requestId: string
  userId: string
  imageUrls: string[]
  workId: string | null
  message: string
  status: "ACTIVE" | "WITHDRAWN" | "HIDDEN"
  likeCount: number
  commentCount: number
  isAwarded: boolean
  isLikedByMe: boolean
  createdAt: number
  comments: OpenRequestComment[]
}

export type OpenRequest = {
  id: string
  requesterUserId: string
  isMine: boolean
  title: string
  body: string
  referenceImageUrls: string[]
  isR18: boolean
  rewardCoins: number
  status: OpenRequestStatus
  deadlineAt: number
  showcaseAllowed: boolean
  awardedProposalId: string | null
  awardedUserId: string | null
  awardedAt: number | null
  proposalCount: number
  isHidden: boolean
  closedAt: number | null
  createdAt: number
  updatedAt: number
  /** 一覧だけ: 採用された提案、なければいいねの多い提案の画像（3 枚まで） */
  previewImageUrls?: string[]
  /** 詳細だけ */
  proposals?: OpenRequestProposal[]
  myProposalCount?: number
  /** 依頼した人とブロックの関係がある（提案できない） */
  viewerBlocked?: boolean
  settlement?: {
    feeCoins: number
    earnedCoins: number
    premiumCoins: number
  } | null
}

export type OpenRequestConfig = {
  enabled: boolean
  feePpm: number
  minCoins: number
  maxCoins: number
  deadlineMinDays: number
  deadlineMaxDays: number
  deadlineDefaultDays: number
  proposalsPerUser: number
  /** ログインしているとき: 報酬に使えるプレミアムコイン（購入した分）と、出している募集の数 */
  account: { paidPremiumBalance: number; openCount: number } | null
}

export type OpenRequestShowcaseItem = {
  requestId: string
  title: string
  rewardCoins: number
  awardedAt: number
  isR18: boolean
  proposalId: string
  imageUrls: string[]
  workId: string | null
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

export const openRequestsGet = async <T>(
  params: Record<string, string | number | boolean | null | undefined>,
): Promise<T> => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === "") continue
    search.set(key, String(value))
  }
  const headers = await getViewerRequestHeaders().catch(() => ({}))
  return parse<T>(
    await fetch(`/api/open-requests?${search.toString()}`, { headers }),
  )
}

export const openRequestsPost = async <T>(
  body: Record<string, unknown>,
): Promise<T> => {
  const headers = await getViewerRequestHeaders({
    includeJsonContentType: true,
  })
  return parse<T>(
    await fetch("/api/open-requests", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  )
}

/** エラーの文言（画面の言語で） */
export const openRequestErrorMessage = (error: unknown, i18n: I18n) => {
  const code = error instanceof RequestsApiError ? error.code : ""
  const messages: Record<string, MessageDescriptor> = {
    INSUFFICIENT_COINS: msg`購入したプレミアムコインが足りません`,
    INVALID_REWARD: msg`報酬は 100〜100,000 コインで指定してください`,
    TITLE_REQUIRED: msg`タイトルを入れてください`,
    BODY_REQUIRED: msg`内容を書いてください`,
    TOO_MANY_OPEN: msg`同時に出せる募集は 5 件までです`,
    SELF_PROPOSAL: msg`自分の募集には提案できません`,
    TOO_MANY_PROPOSALS: msg`1 つの募集に提案できるのは 3 件までです`,
    IMAGE_REQUIRED: msg({
      message: `画像を選んでください`,
      context: "Please select an image",
    }),
    WORK_NOT_FOUND: msg`その作品は使えません（自分の公開中の作品だけ選べます）`,
    R18_NOT_ALLOWED: msg`全年齢の募集に R18 の作品は出せません`,
    CLOSED: msg`この募集は締め切られました`,
    HAS_PROPOSALS: msg`提案が届いたあとは取り下げられません`,
    SELF_LIKE: msg({
      message: `自分の提案にはいいねできません`,
      context: "You cannot like your own entry",
    }),
    BLOCKED: msg`このユーザーには操作できません`,
    TOO_MANY_COMMENTS: msg`この提案のコメントは上限に達しました`,
    INVALID_STATE: msg`状態が変わりました。画面を更新してください`,
    REASON_REQUIRED: msg`理由を書いてください`,
    DISABLED: msg`募集リクエストはいま停止中です`,
    NOT_FOUND: msg`この募集は見つかりませんでした`,
    Unauthorized: msg`ログインしてください`,
  }
  const message =
    messages[code] ?? msg`うまくいきませんでした。時間をおいてお試しください`
  return i18n._(message)
}

export const isOpenRequestAwarded = (status: OpenRequestStatus) =>
  status === "AWARDED" ||
  status === "AUTO_AWARDED" ||
  status === "ADMIN_AWARDED"

export const openRequestStatusLabel = (
  status: OpenRequestStatus,
  i18n: I18n,
) => {
  const labels: Record<OpenRequestStatus, MessageDescriptor> = {
    OPEN: msg`募集中`,
    AWARDED: msg`採用済み`,
    AUTO_AWARDED: msg`採用済み（自動）`,
    ADMIN_AWARDED: msg`採用済み`,
    EXPIRED: msg`終了（返却済み）`,
    CANCELED: msg`取り下げ`,
    ADMIN_CANCELED: msg({
      message: `運営がキャンセル`,
      context: "Canceled by admin",
    }),
  }
  return i18n._(labels[status])
}

/** 通知の requestId: マイナスなら募集リクエスト（/requests/open/:id） */
export const requestNotificationPath = (
  requestId: string | null | undefined,
) => {
  if (!requestId) return "/requests/manage"
  return requestId.startsWith("-")
    ? `/requests/open/${requestId.slice(1)}`
    : `/requests/${requestId}`
}

/** 作品の URL（/posts/123）か ID から作品の ID を取り出す */
export const parseWorkId = (value: string) => {
  const trimmed = value.trim()
  if (/^\d+$/.test(trimmed)) return trimmed
  const match = trimmed.match(/\/posts\/(\d+)/)
  return match ? match[1] : null
}
