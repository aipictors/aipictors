/**
 * クリスマスのトップに並べる作品（全年齢。人気順と新着順）
 * 全員同じ内容なので拠点のキャッシュに 10 分置き、見た人ごとに system へ問い合わせない
 */
import { graphql } from "gql.tada"
import { CHRISTMAS } from "~/lib/seasonal/christmas"
import { loaderClient } from "~/lib/loader-client"
import {
  HomeTagRowWorkFragment,
  type HomeTagWorksRow,
} from "~/routes/api.home-tag-works/route"

export type ChristmasWorks = {
  popular: HomeTagWorksRow["works"]
  latest: HomeTagWorksRow["works"]
}

/** 1 つの棚の数（PC の 6 列で 4 段） */
const WORKS_PER_SHELF = 24

const EDGE_CACHE_SECONDS = 10 * 60

const DAY_MS = 24 * 60 * 60 * 1000

/** 日付の切れ目にそろえた N 日前（キャッシュの間は同じ問い合わせになるように） */
const toDaysAgoIso = (days: number) =>
  new Date(
    Math.floor(Date.now() / DAY_MS) * DAY_MS - days * DAY_MS,
  ).toISOString()

const loadChristmasWorks = async (): Promise<ChristmasWorks> => {
  const base = {
    ratings: ["G" as const],
    isSensitive: false,
    isNowCreatedAt: true,
    search: CHRISTMAS.searchWord,
  }
  const result = await loaderClient.query({
    query: christmasWorksQuery,
    variables: {
      limit: WORKS_PER_SHELF,
      // 人気: この 30 日のクリスマスの作品をいいね順に（全期間だと去年の作品ばかりになる）
      popularWhere: {
        ...base,
        orderBy: "LIKES_COUNT" as const,
        createdAtAfter: toDaysAgoIso(30),
      },
      // 新着: いま投稿されているクリスマスの作品
      latestWhere: {
        ...base,
        orderBy: "DATE_CREATED" as const,
        createdAtAfter: toDaysAgoIso(7),
      },
    },
  })
  const popular = result.data?.popular ?? []
  const popularIds = new Set(popular.map((work) => work.id))
  return {
    popular,
    // 人気の棚に出ている作品は新着の棚に重ねない
    latest: (result.data?.latest ?? []).filter(
      (work) => !popularIds.has(work.id),
    ),
  }
}

export async function getChristmasWorks(): Promise<ChristmasWorks> {
  const tenMinutes = Math.floor(Date.now() / (EDGE_CACHE_SECONDS * 1000))
  const cache = typeof caches === "undefined" ? null : caches.default
  const cacheKey = new Request(
    `https://www.aipictors.com/__home-christmas-works/${CHRISTMAS.id}/v1/${tenMinutes}`,
  )
  const cached = await cache?.match(cacheKey).catch(() => undefined)
  if (cached) {
    const body = (await cached
      .json()
      .catch(() => null)) as ChristmasWorks | null
    if (body && Array.isArray(body.popular) && Array.isArray(body.latest)) {
      return body
    }
  }
  const body = await loadChristmasWorks()
  if (cache && body.popular.length > 0) {
    await cache
      .put(
        cacheKey,
        new Response(JSON.stringify(body), {
          headers: {
            "content-type": "application/json",
            "cache-control": `public, max-age=${EDGE_CACHE_SECONDS}`,
          },
        }),
      )
      .catch(() => {})
  }
  return body
}

const christmasWorksQuery = graphql(
  `query HomeChristmasWorks(
    $limit: Int!
    $popularWhere: WorksWhereInput
    $latestWhere: WorksWhereInput
  ) {
    popular: works(offset: 0, limit: $limit, where: $popularWhere) {
      ...HomeTagRowWork
    }
    latest: works(offset: 0, limit: $limit, where: $latestWhere) {
      ...HomeTagRowWork
    }
  }`,
  [HomeTagRowWorkFragment],
)
