import { config } from "~/config"
import { LOCALES, type SupportedLocale } from "~/i18n/locales"
import {
  buildLocalePath,
  isJaOnlyPath,
  isWorkDetailPath,
  parseLocalePath,
} from "~/utils/locale-path"
import { fetchPublicUserModels } from "~/lib/server/user-models.server"
import type { UserModel } from "~/lib/user-models/types"
import { createContentText } from "~/hooks/use-translation"
import { isSuggestableSensitiveTag } from "~/utils/sensitive-tag-filter"

/**
 * サイトマップの生成（/sitemap.xml と /sitemaps/*.xml）
 *
 * GraphQL の works は 1 回 64 件・offset 2000 までしか取れないため、
 * 作品は「投稿日（JST）ごと」に 1 ファイルに分け、beforeCreatedAt で日付を区切って取得する。
 * 過去の日のファイルはほとんど変わらないので長めにキャッシュする。
 */

export const SITE_URL = config.siteURL

/** 最初の作品が投稿された日（JST） */
const FIRST_WORK_DATE = "2022-11-08"

const PAGE_SIZE = 64
const MAX_OFFSET = 2000
const JST_OFFSET_SECONDS = 9 * 60 * 60

type SitemapUrl = {
  loc: string
  lastmod?: string
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly"
  priority?: number
  images?: { loc: string; title?: string; enTitle?: string }[]
  /** false なら英語の URL を載せない（英語名のないタグのページなど、英語版が日本語版と同じ中身のもの） */
  hasEnglish?: boolean
}

const escapeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    // XML 1.0 で使えない制御文字を取り除く
    // biome-ignore lint/suspicious/noControlCharactersInRegex: 制御文字の除去
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")

/**
 * 各言語の URL を、互いの別言語版として載せる（hreflang）。
 * - allLocales: すべての言語（固定ページ）。指定しないときは日本語と英語だけ
 *   （タグ・ユーザーなど数の多いものまで全言語にすると、ファイルが十数倍になり作る CPU も増える。
 *   ほかの言語の URL は、各ページの <link rel="alternate" hreflang> から検索エンジンがたどる）
 */
const toLocalizedUrls = (url: SitemapUrl, allLocales: boolean) => {
  const path = url.loc.slice(SITE_URL.length) || "/"
  // R18 のページ・日本語だけのページ（解説記事）・作品の詳細ページ（日本語以外は noindex）は日本語以外の検索に広げない
  if (
    parseLocalePath(path).isSensitive ||
    isJaOnlyPath(path) ||
    isWorkDetailPath(path) ||
    url.hasEnglish === false
  ) {
    return [{ url, loc: url.loc, alternates: "" }]
  }
  const locales = LOCALES.filter(
    (locale) => allLocales || locale.code === "ja" || locale.code === "en",
  )
  const toLoc = (code: SupportedLocale) =>
    `${SITE_URL}${buildLocalePath(code, path)}`
  const alternates = [
    ...locales.map(
      (locale) =>
        `<xhtml:link rel="alternate" hreflang="${locale.hreflang}" href="${escapeXml(toLoc(locale.code))}"/>`,
    ),
    `<xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(toLoc("en"))}"/>`,
  ].join("")
  return locales.map((locale) => ({
    url:
      locale.code === "ja"
        ? url
        : {
            ...url,
            images: url.images?.map((image) => ({
              ...image,
              title: image.enTitle || image.title,
            })),
          },
    loc: toLoc(locale.code),
    alternates,
  }))
}

export function toUrlSetXml(
  urls: SitemapUrl[],
  options: { allLocales?: boolean } = {},
): string {
  const body = urls
    .flatMap((url) => toLocalizedUrls(url, options.allLocales === true))
    .map(({ url, loc, alternates }) => {
      const parts = [`<loc>${escapeXml(loc)}</loc>`, alternates]
      if (url.lastmod) parts.push(`<lastmod>${url.lastmod}</lastmod>`)
      if (url.changefreq)
        parts.push(`<changefreq>${url.changefreq}</changefreq>`)
      if (url.priority !== undefined) {
        parts.push(`<priority>${url.priority.toFixed(1)}</priority>`)
      }
      for (const image of url.images ?? []) {
        parts.push(
          `<image:image><image:loc>${escapeXml(image.loc)}</image:loc>${
            image.title
              ? `<image:title>${escapeXml(image.title.slice(0, 200))}</image:title>`
              : ""
          }</image:image>`,
        )
      }
      return `<url>${parts.join("")}</url>`
    })
    .join("\n")

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>`
}

export function toSitemapIndexXml(
  sitemaps: { loc: string; lastmod?: string }[],
): string {
  const body = sitemaps
    .map(
      (sitemap) =>
        `<sitemap><loc>${escapeXml(sitemap.loc)}</loc>${
          sitemap.lastmod ? `<lastmod>${sitemap.lastmod}</lastmod>` : ""
        }</sitemap>`,
    )
    .join("\n")
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</sitemapindex>`
}

export function xmlResponse(xml: string, maxAgeSeconds: number): Response {
  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": `public, max-age=${Math.min(maxAgeSeconds, 3600)}, s-maxage=${maxAgeSeconds}`,
      "X-Robots-Tag": "noindex",
    },
  })
}

/** 2: 作品のサイトマップに投稿者のユーザーページを追加 4: 呪文まとめ（prompts.xml）を追加 */
const SITEMAP_CACHE_VERSION = "4"

type SitemapKv = {
  get(key: string): Promise<string | null>
  put(
    key: string,
    value: string,
    options: { expirationTtl: number },
  ): Promise<void>
}

export type SitemapKvOptions = {
  /** 全拠点共通の KV（PAGE_CACHE） */
  kv: SitemapKv | undefined
  /** KV に置く時間（秒） */
  ttlSeconds: number
}

/** loader の context から PAGE_CACHE を取る */
export const getSitemapKv = (context: unknown): SitemapKv | undefined =>
  (context as { cloudflare?: { env?: { PAGE_CACHE?: SitemapKv } } })?.cloudflare
    ?.env?.PAGE_CACHE

/**
 * Workers のキャッシュ（caches.default）を使ってレスポンスを使い回す。
 * kv を渡すと全拠点共通の KV にも置く。拠点のキャッシュは拠点ごとなので、検索エンジンが
 * 別の拠点から過去の日のファイルを読むたびに作り直していた（1 ファイルで API に最大 40 回・D1 を数万行）
 */
export async function withEdgeCache(
  request: Request,
  waitUntil: ((promise: Promise<unknown>) => void) | undefined,
  create: () => Promise<Response>,
  kvOptions?: SitemapKvOptions,
): Promise<Response> {
  const cacheStorage =
    typeof caches !== "undefined"
      ? (caches as unknown as { default?: Cache }).default
      : undefined
  if (!cacheStorage || !import.meta.env.PROD) {
    return create()
  }
  // 中身の形を変えたら版を上げる（古い形のキャッシュを使わないように）
  const keyUrl = new URL(request.url)
  keyUrl.searchParams.set("__v", SITEMAP_CACHE_VERSION)
  const cacheKey = new Request(keyUrl.toString(), {
    method: "GET",
  })
  const cached = await cacheStorage.match(cacheKey)
  if (cached) {
    return cached
  }
  const schedule = async (promise: Promise<unknown>) => {
    if (waitUntil) {
      waitUntil(promise)
    } else {
      await promise
    }
  }
  const kv = kvOptions?.kv
  const kvKey = `sitemap:v${SITEMAP_CACHE_VERSION}:${new URL(request.url).pathname}`
  if (kv) {
    try {
      const xml = await kv.get(kvKey)
      if (xml !== null) {
        const response = xmlResponse(xml, kvOptions.ttlSeconds)
        await schedule(cacheStorage.put(cacheKey, response.clone()))
        return response
      }
    } catch {
      // KV が読めなければ作り直す
    }
  }
  const response = await create()
  if (response.status === 200) {
    await schedule(cacheStorage.put(cacheKey, response.clone()))
    if (kv && kvOptions) {
      const body = await response.clone().text()
      // API が混んで空になったものは全拠点には置かない
      if (!body.includes("<loc>")) return response
      await schedule(
        kv
          .put(kvKey, body, {
            expirationTtl: Math.max(60, kvOptions.ttlSeconds),
          })
          .catch(() => undefined),
      )
    }
  }
  return response
}

async function graphqlRequest<T>(
  query: string,
  variables: Record<string, unknown>,
): Promise<T | null> {
  try {
    const response = await fetch(config.graphql.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query, variables }),
    })
    if (!response.ok) return null
    const json = (await response.json()) as { data?: T }
    return json.data ?? null
  } catch {
    return null
  }
}

/** JST の日付文字列（YYYY-MM-DD）の 0 時の unix 秒 */
export function jstDayStartSeconds(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00+09:00`) / 1000)
}

export function toJstDateString(unixSeconds: number): string {
  return new Date((unixSeconds + JST_OFFSET_SECONDS) * 1000)
    .toISOString()
    .slice(0, 10)
}

/** 最初の作品の日から今日（JST）までの日付の一覧（新しい順） */
export function listWorkSitemapDates(nowSeconds: number): string[] {
  const dates: string[] = []
  const first = jstDayStartSeconds(FIRST_WORK_DATE)
  const today = jstDayStartSeconds(toJstDateString(nowSeconds))
  for (let day = today; day >= first; day -= 24 * 60 * 60) {
    dates.push(toJstDateString(day))
  }
  return dates
}

export function isValidSitemapDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const start = jstDayStartSeconds(date)
  if (!Number.isFinite(start)) return false
  return (
    start >= jstDayStartSeconds(FIRST_WORK_DATE) &&
    start <= Date.now() / 1000 + 24 * 60 * 60
  )
}

type SitemapWork = {
  id: string
  title: string
  enTitle?: string | null
  createdAt: number
  largeThumbnailImageURL: string
  rating?: string | null
  tagNames?: string[] | null
  user: { login: string } | null
}

const dayWorksQuery = `query SitemapDayWorks($offset: Int!, $limit: Int!, $where: WorksWhereInput) {
  works(offset: $offset, limit: $limit, where: $where) {
    id
    title
    enTitle
    createdAt
    largeThumbnailImageURL
    user {
      login
    }
  }
}`

/** R18 は検索エンジンに載せられる作品だけを選ぶので、年齢区分とタグも取る */
const daySensitiveWorksQuery = `query SitemapDaySensitiveWorks($offset: Int!, $limit: Int!, $where: WorksWhereInput) {
  works(offset: $offset, limit: $limit, where: $where) {
    id
    title
    enTitle
    createdAt
    largeThumbnailImageURL
    rating
    tagNames
    user {
      login
    }
  }
}`

/**
 * その日（JST）に投稿された公開作品。既定は全年齢・R15、isSensitive なら R18（R18G は除く）
 */
export async function fetchWorksOfDay(
  date: string,
  options: { isSensitive?: boolean } = {},
): Promise<SitemapWork[]> {
  const dayStart = jstDayStartSeconds(date)
  const dayEnd = dayStart + 24 * 60 * 60
  const now = Math.floor(Date.now() / 1000)
  const works = new Map<string, SitemapWork>()

  // beforeCreatedAt は 9 時間ずれて解釈されるので、その分を足して渡す
  let cursor = dayEnd
  for (let round = 0; round < 6; round++) {
    const before = new Date((cursor + JST_OFFSET_SECONDS) * 1000).toISOString()
    let reachedDayStart = false
    let lastCreatedAt = cursor
    let lastPageFull = false

    // 作品の少ない日は 1 回で終わるので、最初は 1 ページだけ取り、足りなければまとめて取る
    const waveSizes = [1, 4, 8, 8, 8, 8]
    let offset = 0
    for (const waveSize of waveSizes) {
      if (offset > MAX_OFFSET) break
      const offsets = Array.from(
        { length: waveSize },
        (_, index) => offset + index * PAGE_SIZE,
      ).filter((value) => value <= MAX_OFFSET)
      offset += waveSize * PAGE_SIZE
      const pages = await Promise.all(
        offsets.map((pageOffset) =>
          graphqlRequest<{ works: SitemapWork[] }>(
            options.isSensitive ? daySensitiveWorksQuery : dayWorksQuery,
            {
              offset: pageOffset,
              limit: PAGE_SIZE,
              where: {
                ...(options.isSensitive
                  ? { ratings: ["R18"], isSensitive: true }
                  : { ratings: ["G", "R15"] }),
                beforeCreatedAt: before,
                orderBy: "DATE_CREATED",
                sort: "DESC",
              },
            },
          ),
        ),
      )
      for (const page of pages) {
        const items = page?.works ?? []
        lastPageFull = items.length === PAGE_SIZE
        for (const work of items) {
          if (work.createdAt < dayStart) {
            reachedDayStart = true
            continue
          }
          if (work.createdAt >= dayEnd) continue
          // 予約投稿は公開時刻まで 404 なので載せない（タイトルと画像も公開前に出てしまう）
          if (work.createdAt > now) continue
          works.set(work.id, work)
          lastCreatedAt = Math.min(lastCreatedAt, work.createdAt)
        }
        if (!lastPageFull) {
          reachedDayStart = true
        }
      }
      if (reachedDayStart) break
    }

    if (reachedDayStart || !lastPageFull || lastCreatedAt >= cursor) break
    // offset の上限に達したので、いちばん古い作品の時刻から続きを取る
    cursor = lastCreatedAt + 1
  }

  return Array.from(works.values()).sort((a, b) => b.createdAt - a.createdAt)
}

const recommendedTagsQuery = `query SitemapTags($limit: Int!, $where: RecommendedTagsWhereInput!) {
  recommendedTags(limit: $limit, where: $where) {
    tagName
    enTagName
  }
}`

const hotTagsQuery = `query SitemapHotTags {
  hotTags { name enName }
  homeTags { name enName }
}`

/**
 * 人気のタグ。hasEnglish は英語のページを載せられるか（英語名がある・名前が英語）。
 * 英語名のないタグ（未成年を示す語など訳さないもの・まだ訳していないもの）は日本語のページだけ
 */
export async function fetchSitemapTagNames(): Promise<
  { name: string; hasEnglish: boolean }[]
> {
  const [recommended, hot] = await Promise.all([
    graphqlRequest<{
      recommendedTags: { tagName: string; enTagName: string | null }[]
    }>(recommendedTagsQuery, { limit: 5000, where: { isSensitive: false } }),
    graphqlRequest<{
      hotTags: { name: string; enName: string | null }[]
      homeTags: { name: string; enName: string | null }[]
    }>(hotTagsQuery, {}),
  ])
  const toEnglish = createContentText(true).tag
  const tags = new Map<string, boolean>()
  for (const [name, enName] of [
    ...(hot?.hotTags ?? []).map((tag) => [tag.name, tag.enName] as const),
    ...(hot?.homeTags ?? []).map((tag) => [tag.name, tag.enName] as const),
    ...(recommended?.recommendedTags ?? []).map(
      (tag) => [tag.tagName, tag.enTagName] as const,
    ),
  ]) {
    const trimmed = name.trim()
    if (trimmed.length === 0) continue
    const hasEnglish = toEnglish(trimmed, enName) !== null
    tags.set(trimmed, (tags.get(trimmed) ?? false) || hasEnglish)
  }
  return Array.from(tags, ([name, hasEnglish]) => ({ name, hasEnglish }))
}

const hotSensitiveTagsQuery = `query SitemapHotSensitiveTags {
  hotSensitiveTags {
    name
  }
}`

/**
 * R18 の人気のタグ（ガイドラインに触れそうなものは除く）
 */
export async function fetchSitemapSensitiveTagNames(): Promise<string[]> {
  const [recommended, hot] = await Promise.all([
    graphqlRequest<{ recommendedTags: { tagName: string }[] }>(
      recommendedTagsQuery,
      { limit: 1000, where: { isSensitive: true } },
    ),
    graphqlRequest<{ hotSensitiveTags: { name: string }[] }>(
      hotSensitiveTagsQuery,
      {},
    ),
  ])
  const names = [
    ...(hot?.hotSensitiveTags ?? []).map((tag) => tag.name),
    ...(recommended?.recommendedTags ?? []).map((tag) => tag.tagName),
  ]
  return Array.from(
    new Set(
      names
        .map((name) => name.trim())
        .filter((name) => name.length > 0 && isSuggestableSensitiveTag(name)),
    ),
  )
}

const aiModelsQuery = `query SitemapAiModels {
  aiModels(offset: 0, limit: 300) {
    id
    name
  }
}`

export async function fetchSitemapAiModels(): Promise<
  { id: string; name: string }[]
> {
  const data = await graphqlRequest<{
    aiModels: { id: string; name: string }[] | null
  }>(aiModelsQuery, {})
  return data?.aiModels ?? []
}

/**
 * みんなのモデル（全年齢・R15 の公開中のもの）
 */
export async function fetchUserModelsForSitemap(context: unknown) {
  const models: UserModel[] = []
  for (let offset = 0; offset < 3000; offset += 60) {
    const page = await fetchPublicUserModels(
      context as Parameters<typeof fetchPublicUserModels>[0],
      { sort: "new", offset, limit: 60 },
    )
    models.push(...page.models)
    if (!page.hasMore || page.models.length === 0) break
  }
  return models
}

const newPostedUsersQuery = `query SitemapNewPostedUsers($offset: Int!, $limit: Int!) {
  newPostedUsers(offset: $offset, limit: $limit) {
    login
    worksCount
  }
}`

const userRankingsQuery = `query SitemapUserRankings($offset: Int!, $limit: Int!, $where: UserRankingsWhereInput) {
  userRankings(offset: $offset, limit: $limit, where: $where) {
    user {
      login
      worksCount
    }
  }
}`

type SitemapUser = { login: string; worksCount: number }

/**
 * サイトマップに載せるユーザー（作品のある人）
 * - 最近投稿した人（新しい順に最大 2,000 人）
 * - ユーザーランキングの上位（いいね数・作品数・平均いいね・順位の各並びで最大 512 人）
 */
export async function fetchSitemapUsers(): Promise<SitemapUser[]> {
  const requests: Array<() => Promise<SitemapUser[]>> = []
  for (let offset = 0; offset < 2000; offset += PAGE_SIZE) {
    requests.push(async () => {
      const data = await graphqlRequest<{ newPostedUsers: SitemapUser[] }>(
        newPostedUsersQuery,
        { offset, limit: PAGE_SIZE },
      )
      return data?.newPostedUsers ?? []
    })
  }
  for (const orderBy of ["LIKES_COUNT", "WORKS_COUNT", "AVG_LIKES", "RANK"]) {
    for (let offset = 0; offset < 512; offset += PAGE_SIZE) {
      requests.push(async () => {
        const data = await graphqlRequest<{
          userRankings: { user: SitemapUser | null }[]
        }>(userRankingsQuery, {
          offset,
          limit: PAGE_SIZE,
          where: { orderBy, sort: orderBy === "RANK" ? "ASC" : "DESC" },
        })
        return (data?.userRankings ?? [])
          .map((item) => item.user)
          .filter((user): user is SitemapUser => user !== null)
      })
    }
  }

  // API に負荷をかけすぎないよう 8 件ずつ
  const users = new Map<string, SitemapUser>()
  for (let index = 0; index < requests.length; index += 8) {
    const pages = await Promise.all(
      requests.slice(index, index + 8).map((request) => request()),
    )
    for (const page of pages) {
      for (const user of page) {
        if (user.login && user.worksCount > 0 && !users.has(user.login)) {
          users.set(user.login, user)
        }
      }
    }
  }
  return [...users.values()]
}
