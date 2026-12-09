import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { InfoIcon, ScrollTextIcon } from "lucide-react"
import text from "~/assets/terms.md?raw"
import enText from "~/assets/terms-en.md?raw"
import { AppMarkdown } from "~/components/app/app-markdown"
import { LegalPageNav, LegalPageSummary } from "~/components/legal-page-nav"
import { PictorChanSays } from "~/components/pictor-chan-says"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { config, META } from "~/config"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(META.TERMS, undefined, props.params.lang)
}

export async function loader(_props: LoaderFunctionArgs) {
  // const redirectResponse = checkLocaleRedirect(props.request)

  // if (redirectResponse) {
  //   return redirectResponse
  // }

  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneWeek,
})

export default function Terms() {
  const t = useContentText()
  const { t: tl } = useLingui()

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      {/* ヘッダー */}
      <div className="space-y-4 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
          <ScrollTextIcon className="h-8 w-8 text-blue-600 dark:text-blue-400" />
        </div>
        <h1 className="font-bold text-3xl tracking-tight">{tl`利用規約`}</h1>
        <p className="text-lg text-muted-foreground">
          {tl`Aipictorsをご利用いただく前に、以下の利用規約をお読みください`}
        </p>
      </div>

      <LegalPageSummary path="/terms" />

      {/* 注意事項 */}
      <Card className="border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-950">
        <CardHeader>
          <div className="flex items-center space-x-2">
            <InfoIcon className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            <CardTitle className="text-lg text-orange-800 dark:text-orange-200">
              {tl`重要なお知らせ`}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <CardDescription className="text-orange-700 dark:text-orange-300">
            {tl`本規約は日本語を正文とします。参考のために他の言語への翻訳文が作成されることがあっても、日本語の正文のみが効力を有します。`}
          </CardDescription>
        </CardContent>
      </Card>

      <Card className="border-pink-200 bg-pink-50 dark:border-pink-800 dark:bg-pink-950">
        <CardHeader>
          <CardTitle className="text-lg text-pink-800 dark:text-pink-200">
            {tl`R18コンテンツをご利用の方へ`}
          </CardTitle>
          <CardDescription className="text-pink-700 dark:text-pink-300">
            {tl`R18 / R18G作品の投稿・公開には専用の追加ルールがあります。必ずR18専用利用規約をご確認ください。`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            to="/terms/r18"
            className="inline-flex min-h-6 items-center font-medium text-pink-700 text-sm underline underline-offset-4 hover:text-pink-800 dark:text-pink-300 dark:hover:text-pink-200"
          >
            {tl`R18コンテンツ利用規約（投稿ガイドライン）を見る`}
          </Link>
        </CardContent>
      </Card>

      {/* 利用規約本文 */}
      <Card>
        <CardContent className="p-8">
          <div className="prose prose-slate dark:prose-invert max-w-none">
            <AppMarkdown className="leading-relaxed" isDemotedHeading>
              {t.pick(text, enText)}
            </AppMarkdown>
          </div>
        </CardContent>
      </Card>

      <PictorChanSays className="justify-center">
        {tl`最後まで読んでくださって、ありがとうございます！いっしょに楽しい場所にしていきましょう。`}
      </PictorChanSays>

      {/* フッター情報 */}
      <div className="space-y-2 border-t pt-8 text-center">
        <p className="text-muted-foreground text-sm">
          {tl`本規約についてご質問がございましたら、お問い合わせください`}
        </p>
        <p className="text-muted-foreground text-xs">
          {tl`最終更新: 2026年11月16日`}
        </p>
      </div>

      <LegalPageNav currentPath="/terms" />
    </div>
  )
}
