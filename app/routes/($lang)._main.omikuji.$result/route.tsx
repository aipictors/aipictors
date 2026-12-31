import { msg } from "@lingui/core/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useParams } from "@remix-run/react"
import { OMIKUJI_FORTUNES } from "~/components/omikuji/omikuji-fortunes"
import { OmikujiPage } from "~/components/omikuji/omikuji-page"
import {
  parseOmikujiShareKey,
  toOmikujiCardUrl,
} from "~/components/omikuji/omikuji-share"
import { config } from "~/config"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import { createMeta } from "~/utils/create-meta"

/**
 * おみくじの結果をシェアするページ（/omikuji/daikichi-1）。X などに貼ると、結果の画像が出る。
 * ここから自分のおみくじも引ける
 */
export const meta: MetaFunction = (props) => {
  const share = parseOmikujiShareKey(props.params.result)
  if (share === null) return []
  const name = getLinguiI18nForLang(props.params.lang)._(
    OMIKUJI_FORTUNES[share.fortune].name,
  )
  return [
    ...createMeta(
      {
        title: msg({
          message: "{drawNumber}日目のおみくじの結果は「{name}」",
          context: "meta",
        }),
        description: msg({
          message:
            "Aipictorsの毎日おみくじ。1日1回、ぴくたーちゃんと運だめしをしてフリーコインをもらおう。",
          context: "meta",
        }),
        image: toOmikujiCardUrl(share),
        // 結果と日数の数だけできるページなので、検索には出さない
        isIndex: false,
      },
      { drawNumber: String(share.drawNumber), name },
      props.params.lang,
    ),
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
  ]
}

export async function loader(props: LoaderFunctionArgs) {
  if (parseOmikujiShareKey(props.params.result) === null) {
    throw new Response(null, { status: 404 })
  }
  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

export default function OmikujiResultRoute() {
  const params = useParams()
  return (
    <OmikujiPage shared={parseOmikujiShareKey(params.result) ?? undefined} />
  )
}
