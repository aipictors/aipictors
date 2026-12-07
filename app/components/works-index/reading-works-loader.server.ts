import {
  READING_CONFIGS,
  type ReadingKind,
  type ReadingSort,
} from "~/components/works-index/reading-works-config"
import {
  ReadingWorksQuery,
  toReadingWorks,
  toReadingWorksVariables,
  toServerReadingRatings,
} from "~/components/works-index/reading-works-query"
import {
  parseWorksIndexPage,
  toLastPage,
} from "~/components/works-index/works-index-params"
import { loaderClient } from "~/lib/loader-client"

const DAY_MS = 24 * 60 * 60 * 1000

/** 検索語の長さの上限（API に長い文を渡さない） */
const QUERY_MAX_LENGTH = 50

const parseSort = (value: string | null, fallback: ReadingSort): ReadingSort =>
  value === "new" || value === "popular" ? value : fallback

/**
 * 読みもの（小説・コラム）の一覧のデータ
 * 全年齢の一覧は全年齢と R-15、R18 の一覧（/r/novels・/r/notes）は R18 の作品を読む。
 * 一覧の上の「R-15」「R18G」ボタンや閲覧者の設定で区分が変わるときは、画面で取り直す（reading-works-page）
 */
export async function loadReadingWorks(
  kind: ReadingKind,
  request: Request,
  options: { isSensitive?: boolean } = {},
) {
  const isSensitive = options.isSensitive === true
  const config = READING_CONFIGS[kind]
  const params = new URL(request.url).searchParams

  const page = parseWorksIndexPage(params.get("page"))
  const sort = parseSort(params.get("sort"), config.defaultSort)
  const q = (params.get("q") ?? "").trim().slice(0, QUERY_MAX_LENGTH)
  const tag = (params.get("tag") ?? "").trim().slice(0, QUERY_MAX_LENGTH)
  const ratings = toServerReadingRatings(isSensitive)

  const result = await loaderClient.query({
    query: ReadingWorksQuery,
    variables: toReadingWorksVariables({ kind, page, sort, q, tag, ratings }),
  })

  const count = result.data.worksCount
  const lastPage = toLastPage(count)

  // 無いページを 200 で返すと、検索エンジンに中身のないページとして残る
  if (page > lastPage) {
    throw new Response(null, { status: 404 })
  }

  return {
    kind,
    isSensitive,
    works: toReadingWorks(result.data.works, ratings),
    count,
    page,
    lastPage,
    sort,
    q,
    /** タグで絞っているとき、そのタグ（空なら絞らない） */
    tag,
    /** ぴくたーちゃんのセリフを日ごとに変える */
    seed: Math.floor(Date.now() / DAY_MS),
  }
}

export type ReadingWorksData = Awaited<ReturnType<typeof loadReadingWorks>>
