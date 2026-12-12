import { LOCALES, type SupportedLocale } from "~/lib/i18n/locales"
import { MARKET_ORIGIN } from "~/lib/market/market-host"
import { fetchMarketInternal } from "~/lib/server/market-api.server"
import { buildLocaleAlternates, buildLocalePath } from "~/utils/locale-path"

/**
 * マーケット（market.aipictors.com）のサイトマップと robots.txt。
 * /sitemap.xml は言語ごとのファイルの目次、/sitemaps/market-<言語>.xml に各言語の URL と hreflang を載せる
 */

const CATEGORIES = [
  "ILLUSTRATION",
  "MANGA",
  "PHOTO",
  "VIDEO",
  "WALLPAPER",
  "OTHER",
] as const

/** 1 ファイルに載せる商品の上限（hreflang で 1 件 2KB ほどになるので、50MB を超えないように） */
const MAX_PRODUCTS = 15000

const INDEXED_LOCALES = LOCALES.filter((locale) => locale.isIndexed).map(
  (locale) => locale.code,
)

const escapeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")

const toDate = (unixSeconds: number) =>
  unixSeconds > 0
    ? new Date(unixSeconds * 1000).toISOString().slice(0, 10)
    : undefined

const xml = (body: string, shared = true) =>
  new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      // /sitemap.xml は www と同じパスなので拠点のキャッシュに置かない（Worker の前のキャッシュはドメインを見ない）
      "Cache-Control": shared
        ? "public, max-age=3600, s-maxage=3600"
        : "private, max-age=3600",
      "X-Robots-Tag": "noindex",
    },
  })

const localeFileName = (locale: SupportedLocale) =>
  `market-${locale.toLowerCase()}.xml`

/** /sitemap.xml（マーケットのドメイン） */
export const marketSitemapIndexResponse = () =>
  xml(
    `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${INDEXED_LOCALES.map(
  (locale) =>
    `<sitemap><loc>${MARKET_ORIGIN}/sitemaps/${localeFileName(locale)}</loc></sitemap>`,
).join("\n")}
</sitemapindex>`,
    false,
  )

type Entry = { path: string; lastmod?: string; priority: number }

/** /sitemaps/market-<言語>.xml。その言語ではない名前なら null */
export async function marketSitemapResponse(
  context: unknown,
  name: string,
): Promise<Response | null> {
  const locale = INDEXED_LOCALES.find((code) => localeFileName(code) === name)
  if (!locale) return null
  const [data, tags] = await Promise.all([
    fetchMarketInternal<{
      products: Array<{ id: string; updatedAt: number }>
      sellers: Array<{ userId: string; updatedAt: number }>
    }>(context, "/sitemap"),
    fetchMarketInternal<{ tags: Array<{ tag: string; count: number }> }>(
      context,
      "/tags?rating=all&limit=50",
    ),
  ])
  const products = data?.products ?? []
  const latest = products.reduce(
    (max, item) => Math.max(max, item.updatedAt),
    0,
  )
  const entries: Entry[] = [
    { path: "/", lastmod: toDate(latest), priority: 1 },
    { path: "/items", lastmod: toDate(latest), priority: 0.9 },
    ...CATEGORIES.map((category) => ({
      path: `/items?category=${category}`,
      priority: 0.7,
    })),
    // 商品が 2 点以上あるタグだけ（1 点だけの一覧は薄いページになる）
    ...(tags?.tags ?? [])
      .filter((tag) => tag.count >= 2)
      .map((tag) => ({
        path: `/items?tag=${encodeURIComponent(tag.tag)}`,
        priority: 0.6,
      })),
    ...products.slice(0, MAX_PRODUCTS).map((product) => ({
      path: `/products/${product.id}`,
      lastmod: toDate(product.updatedAt),
      priority: 0.8,
    })),
    ...(data?.sellers ?? []).map((seller) => ({
      path: `/sellers/${seller.userId}`,
      lastmod: toDate(seller.updatedAt),
      priority: 0.5,
    })),
  ]
  const toUrl = (code: SupportedLocale, path: string) => {
    const [pathname, query] = path.split("?")
    return `${MARKET_ORIGIN}${buildLocalePath(code, pathname ?? "/")}${query ? `?${query}` : ""}`
  }
  const body = entries
    .map((entry) => {
      const alternates = buildLocaleAlternates(
        (code) => toUrl(code, entry.path),
        INDEXED_LOCALES,
      )
        .map(
          (alternate) =>
            `<xhtml:link rel="alternate" hreflang="${alternate.hreflang}" href="${escapeXml(alternate.href)}"/>`,
        )
        .join("")
      return `<url><loc>${escapeXml(toUrl(locale, entry.path))}</loc>${alternates}${
        entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : ""
      }<priority>${entry.priority.toFixed(1)}</priority></url>`
    })
    .join("\n")
  return xml(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>`)
}

/** robots.txt（マーケットのドメイン）。出品・購入・ログインのページと並び替え・絞り込みの URL は巡回しない */
export const marketRobotsTxt = () => {
  const privatePaths = [
    "/api/",
    "/sell",
    "/dashboard",
    "/purchases",
    "/favorites",
    "/auth/",
  ]
  const prefixes = [
    "",
    ...LOCALES.flatMap((locale) =>
      locale.pathPrefix ? [`/${locale.pathPrefix}`] : [],
    ),
  ]
  return [
    "User-agent: *",
    "Allow: /",
    ...prefixes.flatMap((prefix) =>
      privatePaths.map((path) => `Disallow: ${prefix}${path}`),
    ),
    "Disallow: /*?*sort=",
    "Disallow: /*?*minPrice=",
    "Disallow: /*?*maxPrice=",
    "Disallow: /*?*q=",
    "",
    `Sitemap: ${MARKET_ORIGIN}/sitemap.xml`,
    "",
  ].join("\n")
}
