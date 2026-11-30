import { useLingui } from "@lingui/react/macro"
import type { HeadersFunction, MetaFunction } from "@remix-run/cloudflare"
import text from "~/assets/r18-terms.md?raw"
import enText from "~/assets/r18-terms-en.md?raw"
import { AppMarkdown } from "~/components/app/app-markdown"
import { LegalPageNav, LegalPageSummary } from "~/components/legal-page-nav"
import { Card, CardContent, CardHeader } from "~/components/ui/card"
import { config, META } from "~/config"
import { useContentText } from "~/hooks/use-content-text"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(META.R18_TERMS, undefined, props.params.lang)
}

export const headers: HeadersFunction = () => {
  return {
    "Cache-Control": config.cacheControl.short,
  }
}

export default function R18TermsPage() {
  const t = useContentText()
  const { t: tl } = useLingui()

  return (
    <div className="space-y-6">
      <LegalPageSummary path="/terms/r18" />
      <Card>
        <CardHeader>
          <h1 className="font-semibold text-2xl leading-none tracking-tight">
            {tl`R18コンテンツ利用規約`}
          </h1>
          <p className="text-muted-foreground text-sm">
            {tl`このページは、R18 / R18G作品の投稿・公開時に適用される追加ルールです。`}
          </p>
        </CardHeader>
        <CardContent className="p-8">
          <AppMarkdown>{t.pick(text, enText)}</AppMarkdown>
        </CardContent>
      </Card>
      <LegalPageNav currentPath="/terms/r18" />
    </div>
  )
}
