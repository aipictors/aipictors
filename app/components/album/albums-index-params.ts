import type { IntrospectionEnum } from "~/lib/introspection-enum"

/** シリーズ一覧の 1 ページの件数 */
export const ALBUMS_PER_PAGE = 24

/** 並び順（URL の ?orderBy=） */
export type AlbumsOrderParam = "DATE_UPDATED" | "DATE_CREATED" | "LIKES_COUNT"

/** 中身の種類（URL の ?type=）。小説・コラムを含むシリーズだけの一覧 */
export type AlbumsTypeParam = "novel" | "column"

export const ALBUMS_ORDERS: readonly AlbumsOrderParam[] = [
  "DATE_UPDATED",
  "DATE_CREATED",
  "LIKES_COUNT",
]

/** タグの長さの上限（API に長い文を渡さない） */
const TAG_MAX_LENGTH = 50

export type AlbumsIndexParams = {
  page: number
  search: string | null
  orderBy: AlbumsOrderParam
  type: AlbumsTypeParam | null
  tag: string | null
  followingOnly: boolean
  favoritesOnly: boolean
}

const toPage = (value: string | null) => {
  const page = Number.parseInt(value ?? "0", 10)
  return Number.isInteger(page) && page >= 0 ? page : 0
}

const toText = (value: string | null, maxLength?: number) => {
  const text = (value ?? "").trim().slice(0, maxLength)
  return text.length > 0 ? text : null
}

/**
 * シリーズ一覧の URL のクエリを読む（全年齢の /albums と R18 の /r/albums で同じ）
 */
export const parseAlbumsIndexParams = (
  params: URLSearchParams,
): AlbumsIndexParams => {
  const orderBy = params.get("orderBy")
  const type = params.get("type")
  return {
    page: toPage(params.get("page")),
    search: toText(params.get("search")),
    orderBy: ALBUMS_ORDERS.includes(orderBy as AlbumsOrderParam)
      ? (orderBy as AlbumsOrderParam)
      : "DATE_UPDATED",
    type: type === "novel" || type === "column" ? type : null,
    tag: toText(params.get("tag"), TAG_MAX_LENGTH),
    followingOnly: params.get("following") === "1",
    favoritesOnly: params.get("favorites") === "1",
  }
}

export const toAlbumsWorkType = (
  type: AlbumsTypeParam | null,
): IntrospectionEnum<"WorkType"> | null =>
  type === "novel" ? "NOVEL" : type === "column" ? "COLUMN" : null

/**
 * シリーズ一覧の取得条件（サーバーの loader と画面での取り直しで同じものを使う）
 */
export const toAlbumsWhere = (
  params: Pick<AlbumsIndexParams, "search" | "orderBy" | "type" | "tag">,
  ratings: IntrospectionEnum<"AlbumRating">[],
) => {
  const workType = toAlbumsWorkType(params.type)
  return {
    ratings,
    ...(params.search && { search: params.search }),
    ...(workType && { workType }),
    ...(params.tag && { tagNames: [params.tag] }),
    orderBy: params.orderBy,
    sort: "DESC" as const,
    needsThumbnailImage: true,
    needInspected: false,
  }
}
