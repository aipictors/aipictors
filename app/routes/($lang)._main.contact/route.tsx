import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { Link } from "~/lib/app/locale-router"
import { config, META } from "~/config"
import { PictorChanSays } from "~/components/pictor-chan-says"
import { createMeta } from "~/utils/create-meta"
import { Button } from "~/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import {
  MessageCircleIcon,
  MailIcon,
  HelpCircleIcon,
  ExternalLinkIcon,
} from "lucide-react"

export const meta: MetaFunction = (props) => {
  return createMeta(META.CONTACT, undefined, props.params.lang)
}

export async function loader(_props: LoaderFunctionArgs) {
  // const redirectResponse = checkLocaleRedirect(props.request)

  // if (redirectResponse) {
  //   return redirectResponse
  // }

  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneMonth,
})

export default function Contact() {
  const { t } = useLingui()

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      {/* ヘッダー */}
      <div className="space-y-4 text-center">
        <h1 className="font-bold text-3xl tracking-tight">
          {t({ message: `お問い合わせ`, context: "Contact Us" })}
        </h1>
        <p className="text-lg text-muted-foreground">
          {t`ご質問やご要望がございましたら、お気軽にお問い合わせください`}
        </p>
      </div>

      <PictorChanSays className="justify-center">
        {t`困ったことがあれば、まずチャットで聞いてくださいね。いつでもお待ちしています！`}
      </PictorChanSays>

      {/* お問い合わせオプション */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* チャットサポート */}
        <Card className="transition-all duration-200 hover:border-primary/50">
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
              <MessageCircleIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <CardTitle className="text-xl">{t`チャットサポート`}</CardTitle>
            <CardDescription>
              {t`AI があなたのプランやコインの状況を見てすぐにお答えします。AI で解決できないことは、運営が調べてこのチャットでお返事します`}
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            {/* リンクの中にボタンを入れない（押せる場所がリンクの 1 行分だけになっていた） */}
            <Button asChild size="lg" className="w-full">
              <Link to="/support/chat">
                <MessageCircleIcon className="mr-2 h-4 w-4" />
                {t`チャットで問い合わせる`}
              </Link>
            </Button>
            <p className="mt-2 text-muted-foreground text-sm">
              {t`ログインが必要です`}
            </p>
          </CardContent>
        </Card>

        {/* 法人お問い合わせ */}
        <Card className="transition-all duration-200 hover:border-primary/50">
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
              <MailIcon className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <CardTitle className="text-xl">{t`法人お問い合わせ`}</CardTitle>
            <CardDescription>
              {t`ビジネス関連のお問い合わせはメールでご連絡ください`}
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button variant="outline" size="lg" className="w-full" asChild>
              <a href="mailto:aipictors@gmail.com">
                <MailIcon className="mr-2 h-4 w-4" />
                aipictors@gmail.com
                <ExternalLinkIcon className="ml-2 h-4 w-4" />
              </a>
            </Button>
            <p className="mt-2 text-muted-foreground text-sm">
              {t`営業日: 平日 9:00-18:00`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ヘルプ情報 */}
      <Card className="bg-muted/50">
        <CardHeader>
          <div className="flex items-center space-x-2">
            <HelpCircleIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <CardTitle className="text-lg">
              {t`お問い合わせ前にご確認ください`}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 font-semibold text-sm">
                {t({
                  message: `よくある質問`,
                  context: "Frequently Asked Questions",
                })}
              </h3>
              <Link
                to="/help"
                className="inline-flex min-h-6 items-center text-blue-600 text-sm hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                {t`使い方ガイドを確認`} →
              </Link>
            </div>
            <div>
              <h3 className="mb-2 font-semibold text-sm">{t`利用規約`}</h3>
              <Link
                to="/terms"
                className="inline-flex min-h-6 items-center text-blue-600 text-sm hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                {t`利用規約を確認`} →
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 追加情報 */}
      <div className="space-y-2 text-center">
        <p className="text-muted-foreground text-sm">
          {t`お問い合わせいただいた内容は、サービス向上のために活用させていただく場合があります`}
        </p>
        <p className="text-muted-foreground text-sm">
          {t`個人情報の取り扱いについては、プライバシーポリシーをご確認ください`}
        </p>
        <Link
          to="/privacy"
          className="inline-flex min-h-11 items-center text-primary text-sm underline-offset-4 hover:underline"
        >
          {t`プライバシーポリシーを見る`}
        </Link>
      </div>
    </div>
  )
}
