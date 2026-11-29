import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import policyMarkdownText from "~/assets/premium-coins-policy.md?raw"
import policyMarkdownEnText from "~/assets/premium-coins-policy-en.md?raw"
import { AppMarkdown } from "~/components/app/app-markdown"
import { LegalPageNav } from "~/components/legal-page-nav"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { config, META } from "~/config"
import { useContentText } from "~/hooks/use-content-text"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(META.PREMIUM_COINS_POLICY, undefined, props.params.lang)
}

export async function loader(_props: LoaderFunctionArgs) {
  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneMonth,
})

export default function PremiumCoinsPolicyPage() {
  const t = useContentText()
  const { t: tl } = useLingui()

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/settings/points">
              {tl`コイン`}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="/premium-coins/policy">
              {tl`プレミアムコイン規約`}
            </BreadcrumbLink>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="space-y-3">
        <h1 className="font-bold text-3xl tracking-tight">
          {tl`プレミアムコイン規約・前払式支払手段に関する表示`}
        </h1>
        <p className="text-muted-foreground leading-7">
          {tl`プレミアムコインの有効期限、利用条件、返金方針、推しとクリエイター報酬との関係、ならびに資金決済法上の前払式支払手段に関する表示をまとめています。`}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{tl`重要なポイント`}</CardTitle>
          <CardDescription>
            {tl`購入前に特に確認していただきたい項目です。`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm leading-7">
          <p>
            {tl`・購入したプレミアムコインは購入日から 3 か月で失効します。`}
          </p>
          <p>
            {tl`・コインを現金やギフト券に換えることはできません（Amazon ギフトカード交換は 2026年11月16日に終了）。クリエイター報酬に参加しているユーザーが有料のコインで推されると、運営からそのユーザーへクリエイター報酬が支払われます（推しはユーザーへの推しだけです。作品への推しは終了しました）。`}
          </p>
          <p>
            {tl`・購入後のキャンセルや返金は、法令上必要な場合等を除き原則できません。`}
          </p>
        </CardContent>
      </Card>

      <div className="prose prose-slate dark:prose-invert max-w-none">
        <AppMarkdown isDemotedHeading>
          {t.pick(policyMarkdownText, policyMarkdownEnText)}
        </AppMarkdown>
      </div>

      <LegalPageNav currentPath="/premium-coins/policy" />
    </div>
  )
}
