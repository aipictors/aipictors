import type { HeadersFunction, MetaFunction } from "@remix-run/cloudflare"
import termsMarkdownText from "~/assets/market-terms.md?raw"
import { AppMarkdown } from "~/components/app/app-markdown"
import { config } from "~/config"

export const meta: MetaFunction = () => [
  { title: "マーケット利用規約 - Aipictors" },
  {
    name: "description",
    content:
      "Aipictors マーケット（market.aipictors.com）で作品を販売・購入する条件、売上の換金（クリエイター報酬・R-18 の銀行振込）について定めた規約です。",
  },
]

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneDay,
})

/** マーケット利用規約（日本語のみ） */
export default function MarketTermsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <AppMarkdown>{termsMarkdownText}</AppMarkdown>
    </div>
  )
}
