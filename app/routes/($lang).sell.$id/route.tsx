import { msg } from "@lingui/core/macro"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import type { MetaFunction } from "@remix-run/cloudflare"
import { useParams } from "@remix-run/react"
import { marketMeta } from "~/components/market/market-meta"
import { MarketProductEditor } from "~/components/market/market-product-editor"

export const meta: MetaFunction = (props) =>
  marketMeta({
    lang: props.params.lang,
    title: getLinguiI18nForLang(props.params.lang)._(
      msg({ message: "商品を編集", context: "meta" }),
    ),
    noindex: true,
  })

/** 出品した商品を編集する（マーケット） */
export default function MarketSellEditPage() {
  const params = useParams()
  return <MarketProductEditor key={params.id} productId={params.id ?? null} />
}
