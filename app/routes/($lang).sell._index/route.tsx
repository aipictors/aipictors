import { msg } from "@lingui/core/macro"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import type { MetaFunction } from "@remix-run/cloudflare"
import { marketMeta } from "~/components/market/market-meta"
import { MarketProductEditor } from "~/components/market/market-product-editor"

export const meta: MetaFunction = (props) =>
  marketMeta({
    lang: props.params.lang,
    title: getLinguiI18nForLang(props.params.lang)._(
      msg({ message: "商品を出品", context: "meta" }),
    ),
    noindex: true,
  })

/** 商品を出品する（マーケット） */
export default function MarketSellPage() {
  return <MarketProductEditor productId={null} />
}
