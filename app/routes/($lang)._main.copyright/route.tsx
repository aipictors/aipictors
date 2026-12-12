import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { FileWarningIcon, ScaleIcon } from "lucide-react"
import policyMarkdownText from "~/assets/copyright-policy.md?raw"
import policyMarkdownEnText from "~/assets/copyright-policy-en.md?raw"
import { AppMarkdown } from "~/components/app/app-markdown"
import { LegalPageNav } from "~/components/legal-page-nav"
import { Button } from "~/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { config } from "~/config"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(
    {
      title: "著作権ポリシー・権利者の方の申請窓口",
      enTitle: "Copyright policy and notices for rights holders",
      description:
        "Aipictors の著作権ポリシー。権利者の方の申請窓口（著作権侵害の申し立て）、異議申し立て、みんなのモデルの許諾についてまとめています。",
      enDescription:
        "Aipictors copyright policy: how rights holders file a notice, how uploaders file a counter-notice, and what we expect from people who upload models.",
      isIndex: true,
    },
    undefined,
    props.params.lang,
  )
}

export async function loader(_props: LoaderFunctionArgs) {
  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneDay,
})

/**
 * 著作権ポリシー（権利者の申請・異議申し立て・みんなのモデルの許諾の確認）
 */
export default function CopyrightPolicyPage() {
  const t = useContentText()

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <div className="space-y-3">
        <h1 className="font-bold text-3xl tracking-tight">
          {t.pick("著作権ポリシー", "Copyright policy")}
        </h1>
        <p className="text-muted-foreground leading-7">
          {t.pick(
            "権利者の方の申請窓口と、作品・モデルを投稿する方へのお願いをまとめています。",
            "How rights holders can file a notice, and what we ask of people who post works and models.",
          )}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileWarningIcon aria-hidden className="size-5 text-orange-500" />
              {t.pick("権利者の方", "Rights holders")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-7">
            <p>
              {t.pick(
                "ご自身の著作物が許可なく使われていると考える場合は、申請フォームから送ってください。ログインは不要です。確認のうえ、真摯に対応します。",
                "If you believe your copyrighted work is used without permission, send us a notice. No login needed. We review it and respond in good faith.",
              )}
            </p>
            <Button asChild>
              <Link to="/copyright/report">
                {t.pick("著作権侵害を申請する", "File a copyright notice")}
              </Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ScaleIcon aria-hidden className="size-5 text-sky-500" />
              {t.pick("投稿した方", "People who posted")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-7">
            <p>
              {t.pick(
                "モデルが公開停止になり、誤りだと考える場合は、ログインして異議申し立てができます。",
                "If your model was suspended and you believe it was a mistake, log in and file a counter-notice.",
              )}
            </p>
            <Button asChild variant="outline">
              <Link to="/copyright/counter">
                {t.pick("異議を申し立てる", "File a counter-notice")}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="prose prose-slate dark:prose-invert max-w-none">
        <AppMarkdown isDemotedHeading>
          {t.pick(policyMarkdownText, policyMarkdownEnText)}
        </AppMarkdown>
      </div>

      <LegalPageNav currentPath="/copyright" />
    </div>
  )
}
