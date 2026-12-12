import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import wwwRobots from "~/lib/seo/robots-www.txt?raw"
import { isMarketHostname } from "~/lib/market/market-host"
import { marketRobotsTxt } from "~/lib/market/market-sitemap.server"

/**
 * robots.txt。www とマーケット（market.aipictors.com）で中身とサイトマップが違うので、静的なファイルではなくここで返す。
 * www の中身は app/lib/seo/robots-www.txt
 */
export function loader({ request }: LoaderFunctionArgs) {
  const isMarket = isMarketHostname(new URL(request.url).hostname)
  return new Response(isMarket ? marketRobotsTxt() : wwwRobots, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      // www とマーケットで同じパスなので、拠点のキャッシュ（Worker の前のキャッシュはドメインを見ない）に置かない
      "Cache-Control": "private, max-age=3600",
    },
  })
}
