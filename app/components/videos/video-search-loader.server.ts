import { loaderClient } from "~/lib/loader-client"
import {
  collectVideoTags,
  isAllAgesEntryTag,
  findVideoToolByQuery,
  parseVideoLength,
  parseVideoPage,
  parseVideoPeriod,
  parseVideoSort,
  parseVideoTool,
  toPeriodStartIso,
  toVideoLastPage,
  toVideoToolModelIds,
  toVideoWorksWhere,
  VIDEO_QUERY_MAX_LENGTH,
  VIDEO_SEARCH_PER_PAGE,
  VIDEO_TOOLS,
} from "~/components/videos/video-search-config"
import {
  filterVideoWorksByRatings,
  VideoSearchEntryQuery,
  VideoSearchWorksQuery,
} from "~/components/videos/video-search-query"
import { isFeaturableSensitiveTag } from "~/utils/sensitive-tag-filter"
import type { ViewerRating } from "~/utils/viewer-ratings"

/**
 * サーバーで描く一覧の年齢区分（だれにでも同じ HTML を返すので、閲覧者の設定によらない）
 * 全年齢は全年齢と R-15、R18 は R18 だけ。閲覧者の設定で違うときは画面で取り直す
 */
export const toServerVideoRatings = (isSensitive: boolean): ViewerRating[] =>
  isSensitive ? ["R18"] : ["G", "R15"]

const ENTRY_CACHE_TTL_MS = 10 * 60 * 1000

type Entry = {
  totalCount: number
  tags: string[]
  toolModelIds: Record<string, string[]>
}

/** 入口のデータ（総数・タグ・動画 AI）は 10 分使い回す（isolate ごと） */
const entryCache = new Map<string, { value: Entry; expiresAt: number }>()

const loadEntry = async (isSensitive: boolean): Promise<Entry> => {
  const key = isSensitive ? "r18" : "all"
  const cached = entryCache.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.value
  const ratings = toServerVideoRatings(isSensitive)
  const result = await loaderClient
    .query({
      query: VideoSearchEntryQuery,
      variables: {
        totalWhere: { workType: "VIDEO", ratings, isNowCreatedAt: true },
        tagSourceWhere: {
          workType: "VIDEO",
          // 全年齢の入口のタグは全年齢の動画からだけ拾う（R-15 の動画に多いきわどいタグを入口に出さない）
          ratings: isSensitive ? ratings : ["G"],
          orderBy: "LIKES_COUNT",
          sort: "DESC",
          createdAtAfter: toPeriodStartIso("month"),
        },
      },
    })
    .catch(() => null)
  // 取れなかったときは入口を空にして一覧だけ描く（使い回さない）
  if (!result?.data) return { totalCount: 0, tags: [], toolModelIds: {} }
  const value: Entry = {
    totalCount: result.data.totalCount,
    // R18 の入口に出すタグは、検索の入口と同じくガイドラインに触れそうなものを除く（全年齢はきわどい語を除く）
    // 入口のタグは候補を多めに持ち、画面で毎回ランダムに選ぶ
    tags: collectVideoTags(result.data.tagSource, 40).filter((tag) =>
      isSensitive ? isFeaturableSensitiveTag(tag) : isAllAgesEntryTag(tag),
    ),
    toolModelIds: toVideoToolModelIds(result.data.aiModels ?? []),
  }
  entryCache.set(key, { value, expiresAt: Date.now() + ENTRY_CACHE_TTL_MS })
  return value
}

/**
 * 動画を探すページのデータ
 * 検索語・タグ・動画 AI・並び順・期間・長さ・ページはすべて URL で表す（共有でき、hydration の前でも動く）
 */
export async function loadVideoSearch(
  request: Request,
  options: { isSensitive?: boolean } = {},
) {
  const isSensitive = options.isSensitive === true
  const params = new URL(request.url).searchParams

  const rawQuery = (params.get("q") ?? "")
    .trim()
    .slice(0, VIDEO_QUERY_MAX_LENGTH)
  const tag = (params.get("tag") ?? "")
    .trim()
    .replace(/^[#＃]+/, "")
    .slice(0, VIDEO_QUERY_MAX_LENGTH)
  const sort = parseVideoSort(params.get("sort"))
  const period = parseVideoPeriod(params.get("period"))
  const length = parseVideoLength(params.get("length"))
  const page = parseVideoPage(params.get("page"))
  // 「?exact=1」は AI の名前でもキーワードとして探す（自動の絞り込みをやめるリンク）
  const isExact = params.get("exact") === "1"
  const requestedTool = parseVideoTool(params.get("tool"))

  // 検索欄に「minimax」のように AI の名前だけを入れたら、その AI の動画に絞る（題名に名前が無い動画も出す）
  const toolFromQuery =
    !isExact && requestedTool === null ? findVideoToolByQuery(rawQuery) : null
  const tool = requestedTool ?? toolFromQuery?.id ?? null
  const q = toolFromQuery ? "" : rawQuery

  const ratings = toServerVideoRatings(isSensitive)
  const queryWorksOnce = (modelIds: string[] | null) =>
    loaderClient.query({
      query: VideoSearchWorksQuery,
      variables: {
        offset: page * VIDEO_SEARCH_PER_PAGE,
        limit: VIDEO_SEARCH_PER_PAGE,
        where: toVideoWorksWhere({
          q,
          tag,
          modelIds,
          sort,
          period,
          length,
          ratings,
        }),
      },
    })
  // まだだれも開いていない条件の件数は API で数え直すので、まれに 1 回目だけ失敗する（loaderClient は errorPolicy all
  // なので投げずに data が欠ける）。1 回だけ取り直し、それでも欠けたら 0 本として描く（ページごと 500 にしない）
  const queryWorks = async (modelIds: string[] | null) => {
    const isComplete = (
      result: Awaited<ReturnType<typeof queryWorksOnce>> | null,
    ) =>
      Array.isArray(result?.data?.works) &&
      typeof result?.data?.worksCount === "number"
    const first = await queryWorksOnce(modelIds).catch(() => null)
    if (first && isComplete(first)) return first
    const second = await queryWorksOnce(modelIds).catch(() => null)
    return second && isComplete(second) ? second : null
  }

  // AI で絞らないときは、入口（タグ・AI の一覧）と一覧を同時に取る（待ちを 1 回にする）
  const [entry, unfilteredResult] = await Promise.all([
    loadEntry(isSensitive),
    tool === null ? queryWorks(null) : Promise.resolve(null),
  ])
  const modelIds = tool ? (entry.toolModelIds[tool] ?? null) : null

  // 一致するモデルがまだない AI は 0 本
  const isEmptyTool = tool !== null && modelIds === null
  const result =
    tool === null
      ? unfilteredResult
      : isEmptyTool
        ? null
        : await queryWorks(modelIds)

  const count = result?.data?.worksCount ?? 0
  const lastPage = toVideoLastPage(count)

  return {
    isSensitive,
    works: filterVideoWorksByRatings(result?.data?.works ?? [], ratings),
    count,
    totalCount: entry.totalCount,
    page,
    lastPage,
    q,
    tag,
    tool,
    sort,
    period,
    length,
    /** AI の名前もキーワードとして探している（?exact=1） */
    isExact: isExact && q !== "",
    /** 検索語が AI の名前だったので絞り込みにしたとき、入力された言葉 */
    autoToolQuery: toolFromQuery ? rawQuery : null,
    /** 動画のある AI だけ（並びは VIDEO_TOOLS の順） */
    tools: VIDEO_TOOLS.filter((item) => entry.toolModelIds[item.id]).map(
      (item) => ({ id: item.id, label: item.label }),
    ),
    toolModelIds: entry.toolModelIds,
    tags: entry.tags,
  }
}

export type VideoSearchData = Awaited<ReturnType<typeof loadVideoSearch>>
