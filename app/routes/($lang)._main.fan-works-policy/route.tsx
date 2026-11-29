import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import policyMarkdownText from "~/assets/fan-works-policy.md?raw"
import policyMarkdownEnText from "~/assets/fan-works-policy-en.md?raw"
import { AppMarkdown } from "~/components/app/app-markdown"
import { LegalPageNav } from "~/components/legal-page-nav"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { config, META } from "~/config"
import { useContentText } from "~/hooks/use-content-text"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(META.FAN_WORKS_POLICY, undefined, props.params.lang)
}

export async function loader(_props: LoaderFunctionArgs) {
  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneDay,
})

/**
 * 二次創作と収益化についての運営の考え方（否定・禁止はしない・作品にお金をひもづけない（推しはユーザーへの推しだけ。作品への推しは終了）・権利者のガイドラインの確認は投稿者の責任）
 */
export default function FanWorksPolicyPage() {
  const t = useContentText()
  const { t: tl } = useLingui()

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <div className="space-y-3">
        <h1 className="font-bold text-3xl tracking-tight">
          {tl`二次創作と収益化についての運営の考え方`}
        </h1>
        <p className="text-muted-foreground leading-7">
          {tl`二次創作の投稿や、推し・クリエイター報酬との関係について、運営の立場をまとめています。`}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{tl`要点`}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm leading-7">
          <p>
            {tl`・二次創作を否定しません。投稿を一律に禁止することもありません。`}
          </p>
          <p>
            {tl`・権利者さんと作者さんへの配慮として、作品にお金がひもづかないようにしています。推しは、フリーコイン・プレミアムコインともユーザーへの推しだけです（作品への推しは終了しました）。クリエイター報酬は、ユーザーへの推しのうち購入したプレミアムコインの分が対象です。`}
          </p>
          <p>
            {tl`・二次創作をしてよいかは権利者が決めます。ガイドラインを確認して従うのは投稿者の責任です。`}
          </p>
          <p>
            {tl`・推しを使うことや、特定の考え方への同調を求めることはありません。苦手なものは設定で表示しないようにできます。`}
          </p>
        </CardContent>
      </Card>

      <div className="prose prose-slate dark:prose-invert max-w-none">
        <AppMarkdown isDemotedHeading>
          {t.pick(policyMarkdownText, policyMarkdownEnText)}
        </AppMarkdown>
      </div>

      <LegalPageNav currentPath="/fan-works-policy" />
    </div>
  )
}
