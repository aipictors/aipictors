import { json, type LoaderFunctionArgs } from "@remix-run/cloudflare"
import type { MarketHomeData } from "~/lib/market/market-api"
import { isMarketHostname } from "~/lib/market/market-host"
import { fetchMarketInternal } from "~/lib/server/market-api.server"

/** マーケットのドメインのトップなら、マーケットのトップのデータ（R-18 も含む。全年齢だけの人は画面で読み直す） */
export const loadMarketHome = async (props: LoaderFunctionArgs) => {
  const url = new URL(props.request.url)
  if (!isMarketHostname(url.hostname) || props.params.lang) return null
  const marketHome = await fetchMarketInternal<MarketHomeData>(
    props.context,
    "/home?rating=all",
  )
  return json(
    { marketHome },
    { headers: { "Cache-Control": "private, no-store" } },
  )
}
