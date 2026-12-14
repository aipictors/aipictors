import type { IntrospectionEnum } from "~/lib/introspection-enum"

export const TAG_PAGE_SIZE = 32

/**
 * API の tagWorks の offset の上限（64 * 24 = 1536 件）に合わせたページの上限（0 始まり）
 * 上限を超えた offset は上限に丸められるので、これより後ろのページは最後のページと同じ作品になる
 */
export const TAG_PAGE_OFFSET_MAX = 64 * 24

export const TAG_PAGE_MAX_PAGE = Math.floor(TAG_PAGE_OFFSET_MAX / TAG_PAGE_SIZE)

export type TagPageOrderBy = Extract<
  IntrospectionEnum<"WorkOrderBy">,
  | "LIKES_COUNT"
  | "DATE_CREATED"
  | "VIEWS_COUNT"
  | "BOOKMARKS_COUNT"
  | "COMMENTS_COUNT"
>

export type TagPageRating = "all" | "G" | "R15"

/**
 * 全年齢のメニューから開くページなので、既定は全年齢（G）だけにする
 * R15 も混ぜた一覧は「すべて」（rating=all）で開く
 */
export const TAG_PAGE_DEFAULT_RATING: TagPageRating = "G"

/** 投稿された期間（null は全期間） */
export type TagPagePeriod = "week" | "month"

/** 作品の種類（null はすべて）。WORK は画像（動画も画像の投稿なので含む） */
export type TagPageWorkType = "WORK" | "VIDEO" | "NOVEL"

/** 絵柄（null はすべて）。投稿時に選んだテイスト */
export type TagPageStyle = "ILLUSTRATION" | "SEMI_REAL" | "REAL"

export type TagPageQuery = {
  page: number
  orderBy: TagPageOrderBy
  sort: "ASC" | "DESC"
  rating: TagPageRating
  hasPrompt: boolean
  period: TagPagePeriod | null
  workType: TagPageWorkType | null
  style: TagPageStyle | null
  /** フォロー中のユーザーの作品だけ（ログインしている人ごとに違うので、一覧はブラウザで読む） */
  isFollowing: boolean
}

export const TAG_PAGE_PERIOD_DAYS: Record<TagPagePeriod, number> = {
  week: 7,
  month: 30,
}

const TAG_PAGE_WORK_TYPES: TagPageWorkType[] = ["WORK", "VIDEO", "NOVEL"]

export const TAG_PAGE_STYLES: TagPageStyle[] = [
  "ILLUSTRATION",
  "SEMI_REAL",
  "REAL",
]

const TAG_PAGE_ORDERS: TagPageOrderBy[] = [
  "LIKES_COUNT",
  "DATE_CREATED",
  "VIEWS_COUNT",
  "BOOKMARKS_COUNT",
  "COMMENTS_COUNT",
]

const isOrderBy = (value: string | null): value is TagPageOrderBy =>
  value !== null && (TAG_PAGE_ORDERS as string[]).includes(value)

/**
 * タグページの URL のクエリ（並び順・絞り込み・ページ）を読む
 * 以前の URL（orderBy / sort / page / prompt / rating）と互換にする
 */
export function parseTagPageQuery(searchParams: URLSearchParams): TagPageQuery {
  const pageValue = Number.parseInt(searchParams.get("page") ?? "0", 10)
  const page =
    Number.isFinite(pageValue) && pageValue > 0
      ? Math.min(pageValue, TAG_PAGE_MAX_PAGE)
      : 0
  const orderByValue = searchParams.get("orderBy")
  const rating = searchParams.get("rating")
  const period = searchParams.get("period")
  const workType = searchParams.get("type")
  const style = searchParams.get("style")
  return {
    page,
    orderBy: isOrderBy(orderByValue) ? orderByValue : "LIKES_COUNT",
    sort: searchParams.get("sort") === "ASC" ? "ASC" : "DESC",
    rating:
      rating === "all" || rating === "G" || rating === "R15"
        ? rating
        : TAG_PAGE_DEFAULT_RATING,
    hasPrompt: searchParams.get("prompt") === "1",
    period: period === "week" || period === "month" ? period : null,
    workType: (TAG_PAGE_WORK_TYPES as (string | null)[]).includes(workType)
      ? (workType as TagPageWorkType)
      : null,
    style: (TAG_PAGE_STYLES as (string | null)[]).includes(style)
      ? (style as TagPageStyle)
      : null,
    isFollowing: searchParams.get("following") === "1",
  }
}

/**
 * 期間・種類・絵柄・フォロー中で絞った一覧か。件数を数えると重い（タグの全作品を読む）ので、絞った一覧は件数を出さず、
 * 番号のページ送りの代わりに「もっと見る」だけにする
 */
export const isTagPageNarrowed = (query: TagPageQuery) =>
  query.period !== null ||
  query.workType !== null ||
  query.style !== null ||
  query.isFollowing

/**
 * 期間の始まりの日（日本時間の日付 YYYY-MM-DD）。
 * API は並べた結果を条件ごとに数時間使い回すので、時刻まで入れると毎回別の条件になって使い回せない。日付で丸める
 */
export function toPeriodStartDate(period: TagPagePeriod, now = Date.now()) {
  const jst = new Date(now + 9 * 60 * 60 * 1000)
  jst.setUTCDate(jst.getUTCDate() - TAG_PAGE_PERIOD_DAYS[period])
  return jst.toISOString().slice(0, 10)
}

/**
 * 並び替え・絞り込みのない一覧か（ページ送りは問わない）。
 * 並び替え・絞り込みの組み合わせは検索結果に出さず、リンクもたどらせない
 * （クローラーが組み合わせを開くたびに DB を読んでいた）
 */
export const isTagPageDefaultView = (query: TagPageQuery) =>
  query.orderBy === "LIKES_COUNT" &&
  query.sort === "DESC" &&
  query.rating === TAG_PAGE_DEFAULT_RATING &&
  !query.hasPrompt &&
  !isTagPageNarrowed(query)

export function toRatings(
  rating: TagPageRating,
): ("G" | "R15" | "R18" | "R18G")[] {
  if (rating === "G") return ["G"]
  if (rating === "R15") return ["R15"]
  return ["G", "R15"]
}

/**
 * クエリを URL の検索文字列にする（既定値は省いて URL を短く保つ）
 */
export function toTagPageSearch(query: Partial<TagPageQuery>): string {
  const params = new URLSearchParams()
  if (query.orderBy && query.orderBy !== "LIKES_COUNT") {
    params.set("orderBy", query.orderBy)
  }
  if (query.sort === "ASC") params.set("sort", "ASC")
  if (query.rating && query.rating !== TAG_PAGE_DEFAULT_RATING) {
    params.set("rating", query.rating)
  }
  if (query.hasPrompt) params.set("prompt", "1")
  if (query.period) params.set("period", query.period)
  if (query.workType) params.set("type", query.workType)
  if (query.style) params.set("style", query.style)
  if (query.isFollowing) params.set("following", "1")
  if (query.page && query.page > 0) params.set("page", String(query.page))
  const search = params.toString()
  return search ? `?${search}` : ""
}
