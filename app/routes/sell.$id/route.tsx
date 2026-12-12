import type { MetaFunction } from "@remix-run/cloudflare"
import { useParams } from "@remix-run/react"
import { marketMeta } from "~/components/market/market-meta"
import { MarketProductEditor } from "~/components/market/market-product-editor"

export const meta: MetaFunction = () =>
  marketMeta({ title: "商品を編集", noindex: true })

/** 出品した商品を編集する（マーケット） */
export default function MarketSellEditPage() {
  const params = useParams()
  return <MarketProductEditor key={params.id} productId={params.id ?? null} />
}
