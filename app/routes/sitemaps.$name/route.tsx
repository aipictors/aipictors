import { isMarketHostname } from "~/lib/market/market-host"
import { marketSitemapResponse } from "~/lib/market/market-sitemap.server"
import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import { STYLE_NAMES } from "~/components/style-creators/style-names"
import { getGuideUpdatedAt } from "~/lib/guides/guide-content"
import { GUIDE_SUMMARIES } from "~/lib/guides/guide-summaries"
import type { SupportedLocale } from "~/lib/i18n/locales"
import { LEGAL_PAGES } from "~/lib/legal-pages"
import { POSE_LIBRARY_PATH } from "~/lib/pose-library/pose-library-paths"
import { loadPoseSitemapPages } from "~/lib/pose-library/pose-library.server"
import { isR18OnlyModelName } from "~/lib/model-genre"
import {
  HUB_MIN_INDEX_WORKS,
  listHubModels,
  listHubTags,
  toHubModelPath,
  toHubTagPath,
} from "~/lib/seo-hubs/seo-hub-catalog.server"
import {
  fetchSitemapAiModels,
  fetchSitemapSensitiveTagNames,
  fetchSitemapTagNames,
  fetchSitemapUsers,
  fetchUserModelsForSitemap,
  fetchWorksOfDay,
  getSitemapKv,
  INTL_SITEMAP_LOCALES,
  isValidSitemapDate,
  jstDayStartSeconds,
  PRIMARY_SITEMAP_LOCALES,
  SITE_URL,
  toJstDateString,
  toUrlSetXml,
  withEdgeCache,
  xmlResponse,
} from "~/lib/server/sitemap.server"
import { STYLE_PRESETS } from "~/lib/style-presets/style-presets"
import { HELP_UPDATED_AT } from "~/routes/($lang)._main.help._index/components/help-guide-meta"
import { HELP_SECTIONS } from "~/routes/($lang)._main.help._index/components/help-sections"
import { getIndexedWorkLocales } from "~/utils/content-locale-index"
import { isIndexableSensitiveWork } from "~/utils/sensitive-tag-filter"

/** よく見られる固定ページ */
const STATIC_PAGES: {
  path: string
  changefreq: "hourly" | "daily" | "weekly" | "monthly"
  priority: number
}[] = [
  { path: "/", changefreq: "hourly", priority: 1 },
  { path: "/posts", changefreq: "hourly", priority: 0.9 },
  { path: "/new-works", changefreq: "hourly", priority: 0.8 },
  { path: "/rankings", changefreq: "daily", priority: 0.8 },
  { path: "/popular", changefreq: "daily", priority: 0.7 },
  { path: "/ai-rankings", changefreq: "daily", priority: 0.6 },
  { path: "/tags", changefreq: "daily", priority: 0.8 },
  { path: "/search", changefreq: "daily", priority: 0.6 },
  { path: "/themes", changefreq: "daily", priority: 0.7 },
  { path: "/models", changefreq: "daily", priority: 0.8 },
  { path: "/events", changefreq: "weekly", priority: 0.6 },
  { path: "/posts/2d", changefreq: "daily", priority: 0.7 },
  { path: "/posts/2.5d", changefreq: "daily", priority: 0.7 },
  { path: "/posts/3d", changefreq: "daily", priority: 0.7 },
  { path: "/videos", changefreq: "daily", priority: 0.7 },
  { path: "/novels", changefreq: "daily", priority: 0.6 },
  { path: "/notes", changefreq: "weekly", priority: 0.5 },
  { path: "/albums", changefreq: "daily", priority: 0.5 },
  { path: "/stickers", changefreq: "weekly", priority: 0.5 },
  { path: "/generation", changefreq: "weekly", priority: 0.7 },
  { path: "/video-generation", changefreq: "weekly", priority: 0.7 },
  { path: "/generation/about", changefreq: "monthly", priority: 0.5 },
  { path: "/generation/nsfw", changefreq: "monthly", priority: 0.6 },
  { path: "/plus", changefreq: "monthly", priority: 0.4 },
  { path: "/releases", changefreq: "weekly", priority: 0.5 },
  { path: "/about", changefreq: "monthly", priority: 0.5 },
  { path: "/pictor-chan", changefreq: "weekly", priority: 0.5 },
  { path: "/pictor-chan/run", changefreq: "weekly", priority: 0.6 },
  { path: "/styles", changefreq: "daily", priority: 0.6 },
  { path: "/style-gallery", changefreq: "weekly", priority: 0.7 },
  ...STYLE_PRESETS.map((style) => ({
    path: `/style-gallery/${style.slug}`,
    changefreq: "monthly" as const,
    priority: 0.5,
  })),
  ...STYLE_NAMES.map((style) => ({
    path: `/styles/${style.id}`,
    changefreq: "daily" as const,
    priority: 0.5,
  })),
  { path: "/r", changefreq: "hourly", priority: 0.7 },
  { path: "/r/rankings", changefreq: "daily", priority: 0.6 },
  { path: "/r/popular", changefreq: "daily", priority: 0.5 },
  { path: "/r/themes", changefreq: "daily", priority: 0.5 },
  { path: "/r/albums", changefreq: "weekly", priority: 0.5 },
  { path: "/r/posts/2d", changefreq: "daily", priority: 0.5 },
  { path: "/r/posts/3d", changefreq: "daily", priority: 0.5 },
  { path: "/help", changefreq: "monthly", priority: 0.4 },
  { path: "/help/faq", changefreq: "monthly", priority: 0.4 },
  ...HELP_SECTIONS.map((section) => ({
    path: `/help/${section.id}`,
    changefreq: "monthly" as const,
    priority: 0.3,
  })),
  { path: "/guideline", changefreq: "monthly", priority: 0.3 },
  { path: "/copyright", changefreq: "monthly", priority: 0.3 },
  { path: "/calendar", changefreq: "monthly", priority: 0.5 },
  { path: "/presskit", changefreq: "monthly", priority: 0.3 },
  { path: "/terms", changefreq: "monthly", priority: 0.2 },
  { path: "/privacy", changefreq: "monthly", priority: 0.2 },
]

/**
 * Cloudflare の Search for Agents（AI Search）に読ませるページ（ヘルプ・規約・ガイドだけ。日本語の URL のみ）
 * lastmod は中身を変えた日（コードの定数）。ビルド日時にすると毎デプロイで全ページが読み直されるので使わない
 */
const AGENT_SEARCH_PAGES: { path: string; lastmod: string }[] = [
  { path: "/help", lastmod: HELP_UPDATED_AT },
  { path: "/help/faq", lastmod: HELP_UPDATED_AT },
  ...HELP_SECTIONS.map((section) => ({
    path: `/help/${section.id}`,
    lastmod: HELP_UPDATED_AT,
  })),
  { path: "/help/ratings", lastmod: HELP_UPDATED_AT },
  { path: "/help/withdrawal", lastmod: HELP_UPDATED_AT },
  ...LEGAL_PAGES.map((page) => ({ path: page.path, lastmod: page.updatedAt })),
  // 次の 3 ページはそのページの中身を変えたら日付を上げる
  { path: "/about", lastmod: "2026-11-26" },
  { path: "/generation/about", lastmod: "2026-11-03" },
  { path: "/generation/nsfw", lastmod: "2026-12-08" },
  { path: "/plus", lastmod: "2026-11-26" },
  { path: "/guides", lastmod: "2026-12-10" },
  ...GUIDE_SUMMARIES.map((guide) => ({
    path: `/guides/${guide.slug}`,
    lastmod: getGuideUpdatedAt(guide.slug).slice(0, 10),
  })),
]

const ONE_HOUR = 60 * 60
const ONE_DAY = 24 * ONE_HOUR

/**
 * 個別のサイトマップ
 * 各ページの言語版を hreflang で互いに案内する。日本語・英語の URL は今までのファイル、ほかの言語の URL は *-intl.xml に分けて
 * 1 ファイルの上限（5 万 URL・50MB）に収める。作品・タグは訳のある言語版だけ（app/utils/content-locale-index.ts）
 * - /sitemaps/pages.xml 固定ページ（全言語）
 * - /sitemaps/agent-search.xml Search for Agents（AI Search）に読ませるヘルプ・規約・ガイドのページ（日本語のみ）
 * - /sitemaps/tags.xml 人気のタグ（日本語・英語）、/sitemaps/tags-intl.xml 同じタグのほかの言語版
 * - /sitemaps/sensitive-tags.xml R18 の人気のタグ（検索に載せられるものだけ）
 * - /sitemaps/models.xml 公式モデル・みんなのモデル
 * - /sitemaps/prompts.xml 呪文まとめ（キャラ・タグ・モデル、全年齢と R18）
 * - /sitemaps/guides.xml 解説記事（版のある全言語）
 * - /sitemaps/users.xml 作品のあるユーザーのページ（最近投稿した人・ランキング上位）
 * - /sitemaps/works-YYYY-MM-DD.xml その日（JST）に投稿された作品と、投稿した人のユーザーページ（日本語・英語）
 * - /sitemaps/works-YYYY-MM-DD-intl.xml その日の作品のうち、タイトルの訳がある言語版
 * - /sitemaps/r-works-YYYY-MM-DD.xml その日（JST）に投稿された R18 の作品（検索に載せられるものだけ）
 */
export async function loader({ request, params, context }: LoaderFunctionArgs) {
  const name = params.name ?? ""
  // マーケット（market.aipictors.com）の言語ごとのサイトマップ
  if (isMarketHostname(new URL(request.url).hostname)) {
    return (
      (await marketSitemapResponse(context, name)) ??
      new Response("Not Found", { status: 404 })
    )
  }
  const waitUntil = context.cloudflare?.ctx?.waitUntil?.bind(
    context.cloudflare.ctx,
  )

  if (name === "pages.xml") {
    return xmlResponse(
      toUrlSetXml(
        STATIC_PAGES.map((page) => ({
          loc: `${SITE_URL}${page.path === "/" ? "/" : page.path}`,
          changefreq: page.changefreq,
          priority: page.priority,
        })),
      ),
      ONE_DAY,
    )
  }

  if (name === "agent-search.xml") {
    return xmlResponse(
      toUrlSetXml(
        AGENT_SEARCH_PAGES.map((page) => ({
          loc: `${SITE_URL}${page.path}`,
          lastmod: page.lastmod,
          locales: ["ja"] satisfies SupportedLocale[],
        })),
      ),
      ONE_DAY,
    )
  }

  if (name === "prompts.xml") {
    // 同梱の索引から作るので API は読まない。作品の少ないまとめは noindex なので載せない
    const hubUrls = (isSensitive: boolean) => [
      ...listHubTags(isSensitive)
        .filter((tag) => tag.count >= HUB_MIN_INDEX_WORKS)
        .map((tag) => ({
          loc: `${SITE_URL}${toHubTagPath(tag.name, isSensitive)}`,
          changefreq: "weekly" as const,
          priority: isSensitive ? 0.4 : tag.kind === "tag" ? 0.6 : 0.7,
        })),
      ...listHubModels(isSensitive)
        .filter((model) => model.count >= HUB_MIN_INDEX_WORKS)
        .map((model) => ({
          loc: `${SITE_URL}${toHubModelPath(model.name, isSensitive)}`,
          changefreq: "weekly" as const,
          priority: isSensitive ? 0.4 : 0.6,
        })),
    ]
    return xmlResponse(
      toUrlSetXml(
        [
          { loc: `${SITE_URL}/prompts`, changefreq: "weekly", priority: 0.8 },
          ...hubUrls(false),
          { loc: `${SITE_URL}/r/prompts`, changefreq: "weekly", priority: 0.5 },
          ...hubUrls(true),
        ],
        { locales: PRIMARY_SITEMAP_LOCALES },
      ),
      ONE_DAY,
    )
  }

  // ポーズ資料集（入口とカテゴリの全ページ）。日本語・英語のファイルにはサムネも載せる（画像の検索）
  if (name === "poses.xml" || name === "poses-intl.xml") {
    return withEdgeCache(request, waitUntil, async () => {
      const pages = await loadPoseSitemapPages(context)
      const isIntl = name === "poses-intl.xml"
      return xmlResponse(
        toUrlSetXml(
          pages.map((page) => ({
            loc: `${SITE_URL}${page.path}`,
            changefreq: "weekly" as const,
            priority: page.path === POSE_LIBRARY_PATH ? 0.7 : 0.5,
            images: isIntl ? undefined : page.images,
          })),
          { locales: isIntl ? INTL_SITEMAP_LOCALES : PRIMARY_SITEMAP_LOCALES },
        ),
        // データを置く前は空なので短く持つ
        pages.length === 0 ? ONE_HOUR : ONE_DAY,
      )
    })
  }

  if (name === "guides.xml") {
    // 解説記事は版のある言語の URL を全部載せる（toUrlSetXml が app/utils/locale-path.ts の言語に広げる）
    return xmlResponse(
      toUrlSetXml([
        {
          loc: `${SITE_URL}/guides`,
          lastmod: GUIDE_SUMMARIES.map((guide) => getGuideUpdatedAt(guide.slug))
            .sort()
            .at(-1),
          changefreq: "monthly",
          priority: 0.6,
        },
        ...GUIDE_SUMMARIES.map((guide) => ({
          loc: `${SITE_URL}/guides/${guide.slug}`,
          lastmod: getGuideUpdatedAt(guide.slug).slice(0, 10),
          changefreq: "monthly" as const,
          priority: 0.6,
        })),
      ]),
      ONE_DAY,
    )
  }

  if (name === "tags.xml" || name === "tags-intl.xml") {
    return withEdgeCache(
      request,
      waitUntil,
      async () => {
        const tags = await fetchSitemapTagNames()
        return xmlResponse(
          toUrlSetXml(
            tags.map((tag) => ({
              loc: `${SITE_URL}/tags/${encodeURIComponent(tag.name)}`,
              changefreq: "daily",
              priority: 0.7,
              locales: tag.locales,
            })),
            {
              locales:
                name === "tags.xml"
                  ? PRIMARY_SITEMAP_LOCALES
                  : INTL_SITEMAP_LOCALES,
            },
          ),
          ONE_DAY,
        )
      },
      // タグ名の訳を数百件読むので、全拠点共通の KV にも置く
      { kv: getSitemapKv(context), ttlSeconds: ONE_DAY },
    )
  }

  if (name === "sensitive-tags.xml") {
    return withEdgeCache(request, waitUntil, async () => {
      const tagNames = await fetchSitemapSensitiveTagNames()
      return xmlResponse(
        toUrlSetXml(
          tagNames.map((tagName) => ({
            loc: `${SITE_URL}/r/tags/${encodeURIComponent(tagName)}`,
            changefreq: "daily",
            priority: 0.5,
          })),
        ),
        ONE_DAY,
      )
    })
  }

  if (name === "models.xml") {
    return withEdgeCache(request, waitUntil, async () => {
      const [aiModels, userModels] = await Promise.all([
        fetchSitemapAiModels(),
        fetchUserModelsForSitemap(context),
      ])
      return xmlResponse(
        toUrlSetXml(
          [
            ...aiModels
              .filter((model) => !isR18OnlyModelName(model.name))
              .map((model) => ({
                loc: `${SITE_URL}/models/${encodeURIComponent(model.name)}`,
                changefreq: "daily" as const,
                priority: 0.6,
              })),
            ...userModels.map((model) => ({
              loc: `${SITE_URL}/models/u/${encodeURIComponent(model.id)}`,
              lastmod: model.updatedAt
                ? new Date(model.updatedAt * 1000).toISOString()
                : undefined,
              changefreq: "weekly" as const,
              priority: 0.6,
              images: model.thumbnailUrl
                ? [{ loc: model.thumbnailUrl, title: model.name }]
                : undefined,
            })),
          ],
          { locales: PRIMARY_SITEMAP_LOCALES },
        ),
        ONE_DAY / 4,
      )
    })
  }

  if (name === "users.xml") {
    return withEdgeCache(request, waitUntil, async () => {
      const users = await fetchSitemapUsers()
      return xmlResponse(
        toUrlSetXml(
          users.map((user) => ({
            loc: `${SITE_URL}/users/${encodeURIComponent(user.login)}`,
            changefreq: "weekly" as const,
            priority: Math.min(0.4 + Math.log10(user.worksCount + 1) / 10, 0.7),
          })),
          { locales: PRIMARY_SITEMAP_LOCALES },
        ),
        ONE_DAY / 2,
      )
    })
  }

  const sensitiveWorksMatch = name.match(/^r-works-(\d{4}-\d{2}-\d{2})\.xml$/)
  if (sensitiveWorksMatch && isValidSitemapDate(sensitiveWorksMatch[1])) {
    const date = sensitiveWorksMatch[1]
    const today = toJstDateString(Math.floor(Date.now() / 1000))
    const isRecent =
      jstDayStartSeconds(date) >= jstDayStartSeconds(today) - ONE_DAY
    return withEdgeCache(
      request,
      waitUntil,
      async () => {
        // R18G・未成年を連想させるタグやタイトルの作品は作品ページも noindex なので載せない。
        // 成人向けの画像は検索の画像に広げないよう、画像は載せない
        const works = (
          await fetchWorksOfDay(date, { isSensitive: true })
        ).filter((work) => isIndexableSensitiveWork(work))
        return xmlResponse(
          toUrlSetXml(
            works.map((work) => ({
              loc: `${SITE_URL}/r/posts/${work.id}`,
              lastmod: new Date(work.createdAt * 1000).toISOString(),
            })),
          ),
          isRecent ? ONE_HOUR : ONE_DAY * 7,
        )
      },
      isRecent
        ? undefined
        : {
            kv: getSitemapKv(context),
            ttlSeconds:
              jstDayStartSeconds(date) <
              jstDayStartSeconds(today) - ONE_DAY * 30
                ? ONE_DAY * 30
                : ONE_DAY * 7,
          },
    )
  }

  const worksMatch = name.match(/^works-(\d{4}-\d{2}-\d{2})(-intl)?\.xml$/)
  if (worksMatch && isValidSitemapDate(worksMatch[1])) {
    const date = worksMatch[1]
    const isIntl = worksMatch[2] !== undefined
    const today = toJstDateString(Math.floor(Date.now() / 1000))
    // 今日・昨日の分は投稿が増えるので短め、それより前はほとんど変わらないので長めにキャッシュ
    const isRecent =
      jstDayStartSeconds(date) >= jstDayStartSeconds(today) - ONE_DAY
    return withEdgeCache(
      request,
      waitUntil,
      async () => {
        const works = await fetchWorksOfDayShared(
          date,
          isRecent ? undefined : getSitemapKv(context),
        )
        // その日に投稿した人のユーザーページも載せる（全期間の日付をたどれば、作品のある人は全員入る）
        const userLogins = [
          ...new Set(
            works
              .map((work) => work.user?.login)
              .filter((login): login is string => Boolean(login)),
          ),
        ]
        return xmlResponse(
          toUrlSetXml(
            [
              ...works.map((work) => ({
                loc: `${SITE_URL}/posts/${work.id}`,
                lastmod: new Date(work.createdAt * 1000).toISOString(),
                // タイトルの訳がある言語版だけ（訳のない言語版は noindex）
                locales: getIndexedWorkLocales(work),
                images: work.largeThumbnailImageURL
                  ? [
                      {
                        loc: work.largeThumbnailImageURL,
                        title: work.title,
                        titles: toLocalizedTitles(work),
                      },
                    ]
                  : undefined,
              })),
              // ユーザーページは日本語・英語のファイルだけに載せる（ほかの言語版は hreflang で案内）
              ...(isIntl
                ? []
                : userLogins.map((login) => ({
                    loc: `${SITE_URL}/users/${encodeURIComponent(login)}`,
                    changefreq: "weekly" as const,
                    priority: 0.5,
                  }))),
            ],
            {
              locales: isIntl ? INTL_SITEMAP_LOCALES : PRIMARY_SITEMAP_LOCALES,
            },
          ),
          isRecent ? ONE_HOUR : ONE_DAY * 7,
        )
      },
      isRecent
        ? undefined
        : {
            kv: getSitemapKv(context),
            // 30 日より前の日はまず変わらないので KV に 30 日置く（全期間の日付を検索エンジンがたどり、7 日では作り直しが多かった）
            ttlSeconds:
              jstDayStartSeconds(date) <
              jstDayStartSeconds(today) - ONE_DAY * 30
                ? ONE_DAY * 30
                : ONE_DAY * 7,
          },
    )
  }

  throw new Response("Not Found", { status: 404 })
}

type DayWork = Awaited<ReturnType<typeof fetchWorksOfDay>>[number]

/** 画像のタイトルを言語ごとに（その言語の訳 → 英語は enTitle） */
const toLocalizedTitles = (work: DayWork) => {
  const titles: Partial<Record<SupportedLocale, string>> = {}
  if (work.enTitle) titles.en = work.enTitle
  for (const item of work.titleTranslations ?? []) {
    if (item.text.trim().length > 0) {
      titles[item.locale as SupportedLocale] = item.text
    }
  }
  return titles
}

/**
 * その日の作品。日本語・英語のファイルと *-intl.xml で同じ日の作品を読むので、
 * 過去の日は全拠点共通の KV に置いて API を 2 回読まないようにする
 */
const fetchWorksOfDayShared = async (
  date: string,
  kv: ReturnType<typeof getSitemapKv>,
): Promise<DayWork[]> => {
  const key = `sitemap:day-works:v1:${date}`
  if (kv) {
    try {
      const cached = await kv.get(key)
      if (cached !== null) return JSON.parse(cached) as DayWork[]
    } catch {
      // 読めなければ API から取る
    }
  }
  const works = await fetchWorksOfDay(date)
  if (kv && works.length > 0) {
    await kv
      .put(key, JSON.stringify(works), { expirationTtl: ONE_DAY })
      .catch(() => undefined)
  }
  return works
}
