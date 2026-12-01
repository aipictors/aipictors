/** /styles・/r/styles の 1 ページの作家の数 */
export const STYLES_PER_PAGE = 24

/** 送れるページの上限（API の offset の上限 400 に収まる数） */
export const STYLES_MAX_PAGE = 16

export type StylesFollowFilter = "following" | "notFollowing"

export type StylesSort = "recommended" | "recent"

/** /styles の絞り込み（URL の query と同じ） */
export type StylesFilters = {
  style: string | null
  tag: string | null
  activeOnly: boolean
  follow: StylesFollowFilter | null
  sort: StylesSort
}

/** 絞り込みと並び → URL（テイストはパス /styles/real、ほかは query。既定の値は付けない） */
export const toStylesPath = (
  basePath: string,
  filters: StylesFilters,
  page = 1,
) => {
  const params = new URLSearchParams()
  const path = filters.style
    ? `${basePath}/${encodeURIComponent(filters.style)}`
    : basePath
  if (filters.tag) params.set("tag", filters.tag)
  if (filters.activeOnly) params.set("active", "1")
  if (filters.follow) params.set("follow", filters.follow)
  if (filters.sort !== "recommended") params.set("sort", filters.sort)
  if (page > 1) params.set("page", String(page))
  const query = params.toString()
  return query ? `${path}?${query}` : path
}

/** テイスト・1 ページ目以外の絞り込みがあるか（あれば検索に載せない） */
export const hasStylesQueryFilters = (filters: StylesFilters, page: number) =>
  filters.tag !== null ||
  filters.activeOnly ||
  filters.follow !== null ||
  filters.sort !== "recommended" ||
  page > 1

/** URL の query → 絞り込み（style が分からないものは null） */
export const parseStylesFilters = (
  params: URLSearchParams,
  isKnownStyle: (id: string | null) => boolean,
): StylesFilters => {
  const style = params.get("style")
  const tag = params.get("tag")?.trim().slice(0, 50) ?? ""
  const follow = params.get("follow")
  return {
    style: style !== null && isKnownStyle(style) ? style : null,
    tag: tag.length > 0 ? tag : null,
    activeOnly: params.get("active") === "1",
    follow:
      follow === "following" || follow === "notFollowing" ? follow : null,
    sort: params.get("sort") === "recent" ? "recent" : "recommended",
  }
}
