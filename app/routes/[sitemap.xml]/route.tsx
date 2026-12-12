import { isMarketHostname } from "~/lib/market/market-host"
import { marketSitemapIndexResponse } from "~/lib/market/market-sitemap.server"
import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import {
  listWorkSitemapDates,
  SITE_URL,
  toSitemapIndexXml,
  withEdgeCache,
  xmlResponse,
} from "~/lib/server/sitemap.server"

/**
 * サイトマップのインデックス
 * 固定ページ・タグ・モデルと、投稿日ごとの作品のサイトマップをまとめる（日本語・英語以外の言語版は *-intl.xml）
 */
export async function loader(args: LoaderFunctionArgs) {
  const response = await buildSitemapIndex(args)
  // マーケット（market.aipictors.com）の /sitemap.xml と同じパスで、Worker の前のキャッシュはドメインを見ないので、拠点に置かない
  const headers = new Headers(response.headers)
  headers.set("Cache-Control", "private, max-age=3600")
  return new Response(response.body, { status: response.status, headers })
}

async function buildSitemapIndex({ request, context }: LoaderFunctionArgs) {
  // マーケット（market.aipictors.com）は別のサイトマップ
  if (isMarketHostname(new URL(request.url).hostname)) {
    return marketSitemapIndexResponse()
  }
  return withEdgeCache(
    request,
    context.cloudflare?.ctx?.waitUntil?.bind(context.cloudflare.ctx),
    async () => {
      const dates = listWorkSitemapDates(Math.floor(Date.now() / 1000))
      const sitemaps = [
        { loc: `${SITE_URL}/sitemaps/pages.xml` },
        { loc: `${SITE_URL}/sitemaps/prompts.xml` },
        { loc: `${SITE_URL}/sitemaps/guides.xml` },
        { loc: `${SITE_URL}/sitemaps/tags.xml` },
        { loc: `${SITE_URL}/sitemaps/tags-intl.xml` },
        { loc: `${SITE_URL}/sitemaps/sensitive-tags.xml` },
        { loc: `${SITE_URL}/sitemaps/models.xml` },
        { loc: `${SITE_URL}/sitemaps/poses.xml` },
        { loc: `${SITE_URL}/sitemaps/poses-intl.xml` },
        { loc: `${SITE_URL}/sitemaps/users.xml` },
        ...dates.map((date) => ({
          loc: `${SITE_URL}/sitemaps/works-${date}.xml`,
        })),
        ...dates.map((date) => ({
          loc: `${SITE_URL}/sitemaps/r-works-${date}.xml`,
        })),
        // 日本語・英語以外の言語版（タイトルの訳がある作品だけ）
        ...dates.map((date) => ({
          loc: `${SITE_URL}/sitemaps/works-${date}-intl.xml`,
        })),
      ]
      return xmlResponse(toSitemapIndexXml(sitemaps), 60 * 60)
    },
  )
}
