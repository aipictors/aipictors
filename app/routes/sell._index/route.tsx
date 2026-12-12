import type { MetaFunction } from "@remix-run/cloudflare"
import { marketMeta } from "~/components/market/market-meta"
import { MarketProductEditor } from "~/components/market/market-product-editor"

export const meta: MetaFunction = () =>
  marketMeta({ title: "商品を出品", path: "/sell", noindex: true })

/** 商品を出品する（マーケット） */
export default function MarketSellPage() {
  return <MarketProductEditor productId={null} />
}
