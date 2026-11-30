import { msg } from "@lingui/core/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { config } from "~/config"
import { InvitePage } from "~/routes/($lang)._main.invite/components/invite-page"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(
    {
      title: msg({
        message: "友だちを招待してフリーコインをもらおう",
        context: "meta",
      }),
      description: msg({
        message:
          "Aipictors の紹介特典。あなたの紹介リンクから登録した友だちにフリーコイン300枚、友だちがはじめて生成・投稿するとあなたに300枚、プランに加入すると2,000枚。",
        context: "meta",
      }),
      // 紹介リンク（?ref=）ごとのページが検索に並ばないように
      isIndex: false,
    },
    undefined,
    props.params.lang,
  )
}

/**
 * 紹介コードはブラウザで読む（ページは URL ごとにキャッシュされるので、?ref= でサーバーの描画を変えない）
 */
export async function loader(_props: LoaderFunctionArgs) {
  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.short,
})

/**
 * 紹介特典のページ
 */
export default function Invite() {
  return <InvitePage />
}
