import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { config } from "~/config"
import { createMeta } from "~/utils/create-meta"
import { PictorChanProfile } from "./components/pictor-chan-profile"

export const meta: MetaFunction = (props) => {
  const { t } = useLingui()
  return createMeta(
    {
      title: t`ぴくたーちゃん - Aipictorsマスコットキャラクター`,
      description: t`Aipictorsの公式マスコットキャラクター「ぴくたーちゃん」の紹介ページです。プロフィール、ミニゲーム、AI生成用プロンプト、LoRAモデル、3Dモデルを公開しています。`,
    },
    undefined,
    props.params.lang,
  )
}

export async function loader(_props: LoaderFunctionArgs) {
  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneWeek,
})

/**
 * ぴくたーちゃん紹介ページ
 */
export default function PictorChan() {
  return <PictorChanProfile />
}
