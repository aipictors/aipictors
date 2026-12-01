import {
  normalizeStudioShareTags,
  type StudioShareKind,
  type StudioShareRating,
  studioShareKinds,
} from "~/routes/($lang).generation_.studio/utils/studio-share"

export type StudioScenesSort = "NEW" | "POPULAR" | "USED"

/** all-ages: 全年齢と R15（API の既定）・g: 全年齢だけ・r18: R18 と R18G（年齢確認を出す） */
export type StudioScenesRatingFilter = "all-ages" | "g" | "r18"

export type StudioScenesSearch = {
  q: string
  tags: string[]
  sort: StudioScenesSort
  rating: StudioScenesRatingFilter
  kind: StudioShareKind | null
  /** 0 始まり（URL では 1 始まり） */
  page: number
}

const sorts: StudioScenesSort[] = ["NEW", "POPULAR", "USED"]
const ratings: StudioScenesRatingFilter[] = ["all-ages", "g", "r18"]

/** 検索ページの URL の条件を読む（知らない値は既定に戻す） */
export const parseStudioScenesSearch = (
  params: URLSearchParams,
): StudioScenesSearch => {
  const sort = params.get("sort") as StudioScenesSort
  const rating = params.get("rating") as StudioScenesRatingFilter
  const kind = params.get("kind") as StudioShareKind
  const page = Number.parseInt(params.get("page") ?? "1", 10)
  return {
    q: (params.get("q") ?? "").slice(0, 100),
    tags: normalizeStudioShareTags((params.get("tags") ?? "").split(",")),
    sort: sorts.includes(sort) ? sort : "NEW",
    rating: ratings.includes(rating) ? rating : "all-ages",
    kind: studioShareKinds.includes(kind) ? kind : null,
    page: Number.isFinite(page) && page > 1 ? Math.min(page - 1, 400) : 0,
  }
}

const ratingsByFilter: Record<StudioScenesRatingFilter, StudioShareRating[]> = {
  "all-ages": ["G", "R15"],
  g: ["G"],
  r18: ["R18", "R18G"],
}

export const toStudioScenesWhere = (search: StudioScenesSearch) => ({
  search: search.q || null,
  tags: search.tags.length > 0 ? search.tags : null,
  ratings: ratingsByFilter[search.rating],
  kinds: search.kind ? [search.kind] : null,
  sort: search.sort,
})
