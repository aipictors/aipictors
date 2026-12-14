import type { I18n, MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"

/**
 * マーケットの API（/api/market）。画面はすべてここを通す
 */

export type MarketRating = "G" | "R15" | "R18" | "R18G"
export type MarketCategory =
  | "ILLUSTRATION"
  | "MANGA"
  | "PHOTO"
  | "VIDEO"
  | "WALLPAPER"
  | "OTHER"
export type MarketProductStatus =
  | "DRAFT"
  | "ACTIVE"
  | "HIDDEN"
  | "DELETED"
  | "BANNED"

export type MarketProduct = {
  id: string
  userId: string
  title: string
  description: string
  category: MarketCategory
  rating: MarketRating
  priceCoins: number
  tags: string[]
  coverUrl: string | null
  sampleUrls: string[]
  fileCount: number
  fileBytes: number
  /** 紐づけた Aipictors の投稿作品の数（古い API の応答には無い） */
  workCount?: number
  status: MarketProductStatus
  salesCount: number
  /** お気に入りの数（古い API の応答には無い） */
  favoriteCount?: number
  publishedAt: number | null
  createdAt: number
  updatedAt: number
  reportCount?: number
  /** 出品の管理（/me）だけ: 商品ごとの売上（コイン）と直近 30 日に売れた数 */
  revenueCoins?: number
  recentSales?: number
}

export type MarketWorkAccessType =
  | "PUBLIC"
  | "SILENT"
  | "PRIVATE"
  | "LIMITED"
  | "DRAFT"

/** 出品者が紐づけられる自分の Aipictors の作品 */
export type MarketSellerWork = {
  id: string
  title: string
  rating: MarketRating
  accessType: MarketWorkAccessType
  thumbnailUrl: string
  imageCount: number
  postType: string
}

/** 商品に紐づけた作品（購入者・出品者本人だけに返る）。画像の URL は /api/market/work-image の中継 */
export type MarketLinkedWork = {
  id: string
  title: string
  rating: MarketRating
  /** 本人・運営だけ */
  accessType: MarketWorkAccessType | null
  /** Aipictors で開ける URL（公開・限定公開のときだけ） */
  aipictorsUrl: string | null
  width: number
  height: number
  images: Array<{ url: string; thumbnailUrl: string }>
}

export type MarketUser = {
  id: string
  login: string
  name: string
  iconUrl: string | null
}

export type MarketUsers = Record<string, MarketUser>

export type MarketFile = {
  id: string
  name: string
  contentType: string
  bytes: number
  sort: number
}

export type MarketSeller = {
  userId: string
  status: "ACTIVE" | "SUSPENDED"
  termsVersion: string
  agreedAt: number
  adultDeclared: boolean
  /** 紹介文（bioLang の言語） */
  bio: string
  /** 紹介文の英語版（ほかの言語の人に出す） */
  bioEn?: string
  bioLang?: string
  needsReagree: boolean
}

/** 紹介文の 2 つの版（本人の言語・英語） */
export type MarketSellerBio = {
  bio: string
  bioEn?: string
  bioLang?: string
}

/**
 * 見る人の言語に合う紹介文。紹介文と同じ言語ならその文、違えば英語版（無ければ元の文）
 */
export const pickSellerBio = (
  seller: MarketSellerBio | null | undefined,
  locale: string,
) => {
  if (!seller) return ""
  const lang = seller.bioLang ?? "ja"
  if (lang === locale) return seller.bio || seller.bioEn || ""
  return seller.bioEn || seller.bio || ""
}

export type MarketHomeData = {
  recommended: MarketProduct[]
  /** 売れたものだけ（まだ無いと空） */
  popular?: MarketProduct[]
  latest: MarketProduct[]
  sellers: Array<{
    userId: string
    productCount: number
    salesCount: number
    bio: string
    bioEn?: string
    bioLang?: string
  }>
  tags: Array<{ tag: string; count: number }>
  tagSections: Array<{ tag: string; count?: number; products: MarketProduct[] }>
  stats?: { productCount: number; sellerCount: number }
  users: MarketUsers
}

/** フォローしているクリエイターの商品（ログインしている人だけ） */
export type MarketFollowingData = {
  products: MarketProduct[]
  users: MarketUsers
  /** 販売中の商品があるフォロー中のクリエイター（先頭 30 人） */
  sellerIds: string[]
  sellerCount: number
}

export type MarketProductDetail = {
  product: MarketProduct
  files: MarketFile[] | null
  /** 紐づけた作品（見られない人には null） */
  works?: MarketLinkedWork[] | null
  /** 編集用の紐づけた作品の id（本人だけ） */
  workIds?: string[] | null
  purchased: boolean
  /** 見ている人がお気に入りにしているか（ログインしていなければ false） */
  favorited?: boolean
  isOwner: boolean
  seller: MarketSellerBio | null
  moreFromSeller: MarketProduct[]
  users: MarketUsers
}

export type MarketSales = {
  totals: {
    count: number
    coins: number
    coinIncome: number
    stripeYen: number
    manualYen: number
  }
  recent: Array<{
    purchaseId: string
    productId: string
    title: string
    priceCoins: number
    coinIncome: number
    earnedYen: number
    payoutChannel: "STRIPE" | "MANUAL" | "COIN"
    createdAt: number
  }>
  products: MarketProduct[]
}

export type MarketManualPayoutSummary = {
  minYen: number
  availableYen: number
  holdingYen: number
  requestedYen: number
  paidYen: number
  canRequest: boolean
  requests: Array<{
    id: string
    status: "REQUESTED" | "PAID" | "REJECTED"
    taxKind: "INDIVIDUAL" | "CORPORATION"
    grossYen: number
    withholdingYen: number
    feeYen: number
    netYen: number
    earningsCount: number
    note: string | null
    paidAt: number | null
    createdAt: number
  }>
}

export type MarketManualPayoutAdminRequest =
  MarketManualPayoutSummary["requests"][number] & {
    userId: string
    bank: Record<string, string> | null
    handledByUserId: string | null
  }

export type MarketConfig = {
  enabled: boolean
  feePpm: number
  manualPayoutEnabled: boolean
  rateMilliyen: number
  minCoins: number
  maxCoins: number
  fileMaxBytes: number
  fileTypes: string[]
}

export class MarketApiError extends Error {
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
    throw new MarketApiError(
      json?.error ?? `HTTP_${response.status}`,
      response.status,
    )
  }
  return json.data
}

export const marketGet = async <T>(
  params: Record<string, string | number | boolean | null | undefined>,
): Promise<T> => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === "") continue
    search.set(key, String(value))
  }
  const headers = await getViewerRequestHeaders().catch(() => ({}))
  return parse<T>(await fetch(`/api/market?${search.toString()}`, { headers }))
}

export const marketPost = async <T>(
  body: Record<string, unknown>,
): Promise<T> => {
  const headers = await getViewerRequestHeaders({
    includeJsonContentType: true,
  })
  return parse<T>(
    await fetch("/api/market", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  )
}

/** 販売できるファイルの形式（aipictors-api の MARKET_FILE_TYPES と同じ） */
const MARKET_FILE_TYPES_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  zip: "application/zip",
  pdf: "application/pdf",
  mp4: "video/mp4",
  webm: "video/webm",
}

export const MARKET_FILE_MAX_BYTES = 95 * 1024 * 1024

/**
 * 送るときの形式。ブラウザによって ZIP などが空や octet-stream になるので、拡張子から決める。売れない形式は null
 */
export const toMarketFileType = (file: File): string | null => {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? ""
  const byExt = MARKET_FILE_TYPES_BY_EXT[ext]
  const type = file.type.toLowerCase()
  if (Object.values(MARKET_FILE_TYPES_BY_EXT).includes(type)) return type
  if (type === "application/x-zip-compressed") return "application/zip"
  return byExt ?? null
}

/** 商品のファイルを 1 つ送る（そのまま R2 へ）。onProgress は 0〜1 */
export const uploadMarketFile = async (
  productId: string,
  file: File,
  onProgress?: (ratio: number) => void,
): Promise<{ files: MarketFile[] }> => {
  const type = toMarketFileType(file)
  if (!type) throw new MarketApiError("INVALID_FILE_TYPE", 400)
  if (file.size > MARKET_FILE_MAX_BYTES) {
    throw new MarketApiError("FILE_TOO_LARGE", 413)
  }
  const headers = (await getViewerRequestHeaders()) as Record<string, string>
  // fetch は送信の進みが分からないので XMLHttpRequest で送る
  const response = await new Promise<Response>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(
      "PUT",
      `/api/market/upload?productId=${encodeURIComponent(productId)}&name=${encodeURIComponent(file.name)}`,
    )
    for (const [key, value] of Object.entries(headers)) {
      xhr.setRequestHeader(key, value)
    }
    xhr.setRequestHeader("content-type", type)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total)
    }
    xhr.onload = () =>
      resolve(
        new Response(xhr.responseText, {
          status: xhr.status,
          headers: { "content-type": "application/json" },
        }),
      )
    xhr.onerror = () => reject(new MarketApiError("NETWORK_ERROR", 0))
    xhr.send(file)
  })
  return parse(response)
}

/** 買ったファイルを保存する（ログインのトークンが要るので、fetch してから保存する） */
export const downloadMarketFile = async (file: MarketFile) => {
  const headers = await getViewerRequestHeaders()
  const response = await fetch(
    `/api/market/files/${encodeURIComponent(file.id)}`,
    { headers },
  )
  if (!response.ok) throw new MarketApiError("DOWNLOAD_FAILED", response.status)
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

/** 画像のファイルをその場で見る（購入者・出品者だけ） */
export const fetchMarketFileObjectUrl = async (file: MarketFile) => {
  const headers = await getViewerRequestHeaders()
  const response = await fetch(
    `/api/market/files/${encodeURIComponent(file.id)}?inline=1`,
    { headers },
  )
  if (!response.ok) throw new MarketApiError("DOWNLOAD_FAILED", response.status)
  return URL.createObjectURL(await response.blob())
}

/** 紐づけた作品の画像（ログインのトークンが要るので fetch して blob の URL にする。同じ画像は使い回す） */
const workImageCache = new Map<string, Promise<string>>()
export const fetchMarketWorkImageUrl = (path: string) => {
  const cached = workImageCache.get(path)
  if (cached) return cached
  const task = (async () => {
    const headers = await getViewerRequestHeaders()
    const response = await fetch(path, { headers })
    if (!response.ok) {
      throw new MarketApiError("DOWNLOAD_FAILED", response.status)
    }
    return URL.createObjectURL(await response.blob())
  })()
  task.catch(() => workImageCache.delete(path))
  workImageCache.set(path, task)
  return task
}

export const isAdultRating = (rating: MarketRating) =>
  rating === "R18" || rating === "R18G"

export const MARKET_CATEGORY_LABELS: Record<MarketCategory, MessageDescriptor> =
  {
    ILLUSTRATION: msg`イラスト`,
    MANGA: msg`マンガ`,
    PHOTO: msg`フォト`,
    VIDEO: msg`動画`,
    WALLPAPER: msg`壁紙`,
    OTHER: msg`その他`,
  }

export const marketCategoryLabel = (category: string, i18n: I18n) =>
  i18n._(
    MARKET_CATEGORY_LABELS[category as MarketCategory] ??
      MARKET_CATEGORY_LABELS.OTHER,
  )

export const MARKET_RATING_LABELS: Record<MarketRating, string> = {
  G: "全年齢",
  R15: "R-15",
  R18: "R-18",
  R18G: "R-18G",
}

export const formatBytes = (bytes: number) => {
  if (bytes >= 1024 * 1024 * 1024)
    return `${(bytes / 1024 / 1024 / 1024).toFixed(1)}GB`
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)}MB`
  if (bytes >= 1024) return `${Math.ceil(bytes / 1024)}KB`
  return `${bytes}B`
}

export const formatMarketDate = (unixSeconds: number | null) => {
  if (!unixSeconds) return ""
  const d = new Date(unixSeconds * 1000)
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`
}

/** エラーの文言（画面の言語で） */
export const marketErrorMessage = (error: unknown, i18n: I18n) => {
  const code = error instanceof MarketApiError ? error.code : ""
  const messages: Record<string, MessageDescriptor> = {
    INSUFFICIENT_COINS: msg`プレミアムコインが足りません`,
    PRICE_CHANGED: msg`価格が変わりました。画面を更新してください`,
    NOT_FOR_SALE: msg`この商品はいま販売していません`,
    SELF_PURCHASE: msg`自分の商品は購入できません`,
    TERMS_REQUIRED: msg`マーケットの規約への同意が必要です`,
    ADULT_REQUIRED: msg`R-18 の商品を出品するには、18歳以上であることの確認が必要です`,
    INVALID_PRICE: msg`価格は 10〜50,000 コインで指定してください`,
    TITLE_REQUIRED: msg`タイトルを入れてください`,
    COVER_REQUIRED: msg`表紙の画像を選んでください`,
    FILES_REQUIRED: msg`販売する中身（ファイルか Aipictors の作品）を1つ以上入れてください`,
    WORK_NOT_OWNED: msg`紐づけられるのは自分の作品だけです`,
    WORK_RATING: msg`商品の年齢区分より上の作品が入っています。年齢区分を上げるか、その作品を外してください`,
    TOO_MANY_WORKS: msg`紐づけられる作品は 50 点までです`,
    RATING_LOCKED: msg`売れたあとの商品は年齢区分を変えられません`,
    SOLD_FILES_LOCKED: msg`売れたあとの商品のファイルは削除できません（追加はできます）`,
    INVALID_FILE_TYPE: msg`この形式のファイルはアップロードできません（画像・ZIP・PDF・MP4）`,
    FILE_TOO_LARGE: msg`1ファイル 95MB までです`,
    TOO_MANY_FILES: msg`ファイルは 500 個までです`,
    PRODUCT_TOO_LARGE: msg`1商品のファイルは合計 4GB までです`,
    TOO_MANY_DRAFTS: msg`下書きが多すぎます`,
    BANNED: msg`この商品は運営により販売停止になっています`,
    SUSPENDED: msg`出品が停止されています。お問い合わせください`,
    BELOW_MINIMUM: msg`振込できる金額が最低額に届いていません`,
    ALREADY_REQUESTED: msg`申請中の振込があります`,
    CHANGED_RETRY: msg`報酬が更新されました。もう一度お試しください`,
    MISSING_FIELDS: msg`必要な項目を入れてください`,
    INVALID_ACCOUNT_NUMBER: msg`口座番号を確かめてください`,
    INVALID_BIRTH_DATE: msg`生年月日を確かめてください`,
    UNDER_18: msg`18歳未満の方は換金できません`,
    MANUAL_PAYOUT_DISABLED: msg`いまは振込の申請を受け付けていません`,
    DISABLED: msg`マーケットはいま停止中です`,
    LIMIT: msg`AI で作れるのは 1 日 5 回までです。明日またお試しください`,
    AI_FAILED: msg`AI で作れませんでした。もう一度お試しください（回数は減りません）`,
    AI_UNAVAILABLE: msg`いまは AI で作れません`,
    NETWORK_ERROR: msg`通信が切れました。電波のよい所でもう一度お試しください`,
    Unauthorized: msg`ログインしてください`,
  }
  const message =
    messages[code] ?? msg`うまくいきませんでした。時間をおいてお試しください`
  return i18n._(message)
}
