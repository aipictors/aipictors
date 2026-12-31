import { msg } from "@lingui/core/macro"
import type { MetaFunction } from "@remix-run/cloudflare"
import { OMIKUJI_IMAGE_ORIGIN } from "~/components/omikuji/omikuji-fortunes"
import { OmikujiPage } from "~/components/omikuji/omikuji-page"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) =>
  createMeta(
    {
      title: msg({ message: "毎日おみくじ", context: "meta" }),
      description: msg({
        message:
          "1日1回引ける、Aipictorsのおみくじ。ぴくたーちゃんと今日の運勢を占って、結果に応じたフリーコインをもらおう。",
        context: "meta",
      }),
      image: `${OMIKUJI_IMAGE_ORIGIN}/ogp-2.jpg`,
    },
    undefined,
    props.params.lang,
  )

export default function OmikujiRoute() {
  return <OmikujiPage />
}
