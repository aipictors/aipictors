import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { CheckIcon, ChevronDownIcon } from "lucide-react"
import { useContext, useEffect } from "react"
import type { Product, WithContext } from "schema-dts"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { CheckoutRecoveryDialog } from "~/components/checkout-recovery-dialog"
import { InviteLinkRow } from "~/components/invite-link-row"
import { Button } from "~/components/ui/button"
import { config, META } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import {
  useApproxPriceText,
  useLocalPrice,
} from "~/hooks/use-approx-price-text"
import { useLiteOffer } from "~/hooks/use-lite-offer"
import { usePlusStatus } from "~/hooks/use-plus-status"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { useLoyaltyStatus } from "~/lib/loyalty-perks"
import { PlusAbout } from "~/routes/($lang)._main.plus._index/components/plus-about"
import { PlusBatchDiscount } from "~/routes/($lang)._main.plus._index/components/plus-batch-discount"
import { PlusBenefitHighlights } from "~/routes/($lang)._main.plus._index/components/plus-benefit-highlights"
import { PlusCoinGuide } from "~/routes/($lang)._main.plus._index/components/plus-coin-guide"
import { PlusCoinUses } from "~/routes/($lang)._main.plus._index/components/plus-coin-uses"
import { PlusComparisonTable } from "~/routes/($lang)._main.plus._index/components/plus-comparison-table"
import { PlusFaq } from "~/routes/($lang)._main.plus._index/components/plus-faq"
import { PlusForm } from "~/routes/($lang)._main.plus._index/components/plus-form"
import { PlusFrameShowcase } from "~/routes/($lang)._main.plus._index/components/plus-frame-showcase"
import { PlusHero } from "~/routes/($lang)._main.plus._index/components/plus-hero"
import { PlusLoyaltyPerks } from "~/routes/($lang)._main.plus._index/components/plus-loyalty-perks"
import { PlusNoteList } from "~/routes/($lang)._main.plus._index/components/plus-note-list"
import { PlusPersonaBenefits } from "~/routes/($lang)._main.plus._index/components/plus-persona-benefits"
import { PlusPromotionShowcase } from "~/routes/($lang)._main.plus._index/components/plus-promotion-showcase"
import { YearlyCampaignBanner } from "~/routes/($lang)._main.plus._index/components/yearly-campaign-banner"
import { getPlanSpec } from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import { createMeta } from "~/utils/create-meta"
import { trackGrowthEvent } from "~/utils/track-growth-event"

/**
 * 料金プランの構造化データ（検索結果やAIの回答で価格が正しく伝わるように）
 */
const createPlusJsonLd = (i18n: I18n): WithContext<Product> => ({
  "@context": "https://schema.org",
  "@type": "Product",
  name: "Aipictors+",
  description: i18n._(
    msg`Aipictors のAI画像生成・投稿サイトの有料プラン。1回のクリックで4枚生成、毎日のフリーコインで1日最大200枚、広告の非表示、画像から生成など。`,
  ),
  brand: { "@type": "Brand", name: "Aipictors" },
  url: `${config.siteURL}/plus`,
  offers: (["LITE", "STANDARD", "PREMIUM"] as const)
    .map((plan) => getPlanSpec(plan))
    .map((spec) => ({
      "@type": "Offer" as const,
      name: i18n.locale === DEFAULT_LOCALE ? spec.name : spec.enName,
      price: spec.price,
      priceCurrency: "JPY",
      availability: "https://schema.org/InStock" as const,
      url: `${config.siteURL}/plus`,
      priceSpecification: {
        "@type": "UnitPriceSpecification" as const,
        price: spec.price,
        priceCurrency: "JPY",
        referenceQuantity: {
          "@type": "QuantitativeValue" as const,
          value: 1,
          unitCode: "MON",
        },
      },
    })),
})

export const meta: MetaFunction = (props) => {
  return createMeta(META.PLUS, undefined, props.params.lang)
}

export async function loader(_props: LoaderFunctionArgs) {
  // const redirectResponse = checkLocaleRedirect(props.request)

  // if (redirectResponse) {
  //   return redirectResponse
  // }

  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.short,
})

/**
 * サブスク
 */
export default function Plus() {
  const { t: tl, i18n } = useLingui()
  const toApproxText = useApproxPriceText()
  // 現地通貨だけで見せる国では円を出さない
  const lp = useLocalPrice()
  const fromPrice = lp.price(480)
  const authContext = useContext(AuthContext)
  const plusStatus = usePlusStatus()
  const isNotMember = plusStatus === "guest" || plusStatus === "free"
  const loyaltyStatus = useLoyaltyStatus(authContext.isLoggedIn && !isNotMember)
  const usd =
    i18n.locale === DEFAULT_LOCALE ? "" : toApproxText(480, i18n.locale)

  // プランのページが開かれた回数（未ログイン・プランなし・加入中に分けて数える）
  useEffect(() => {
    if (plusStatus !== "unknown") trackGrowthEvent("plus_view", plusStatus)
  }, [plusStatus])

  const isTrial = useLiteOffer().offer === "trial"

  const assurances = [
    tl`いつでもこのページから解約できます。解約後も更新日までは特典を使えます`,
    isTrial
      ? tl`7日間の無料お試しは、はじめてプランに入る方のライト（月払い）が対象です。スタンダード・プレミアムの月払いは初月半額です（年払い・自動更新なしのパスは対象外）`
      : tl`初月半額は、今プランに入っていない方の月払いが対象です（年払い・自動更新なしのパスは対象外）`,
    tl`お支払いは Stripe の決済画面でのクレジットカード決済です`,
  ]

  return (
    // スマホは画面下に申込みボタンを固定で出すので、その分だけ下を空ける
    <div className="mx-auto w-full max-w-6xl space-y-10 pb-28 md:space-y-16 md:pb-8">
      <AppJsonLdScript jsonLd={createPlusJsonLd(i18n)} />
      {/* 決済を途中でやめた人への「お手続きの続き」（ダイアログ） */}
      <CheckoutRecoveryDialog source="plus" />
      <YearlyCampaignBanner />
      <PlusHero />
      <PlusBenefitHighlights />
      <section id="plans" className="scroll-mt-24 space-y-4">
        <div className="space-y-1">
          <h2 className="font-bold text-xl md:text-2xl">
            {tl({ message: "プランを選ぶ", context: "Choose your plan" })}
          </h2>
          <p className="text-muted-foreground text-sm">
            {i18n.locale === DEFAULT_LOCALE
              ? tl`すべて税込です。月払いはいつでも解約でき、年払いは2か月分おトクです。`
              : lp.isLocalOnly
                ? // 現地通貨の金額は目安なので、確定は決済画面と 1 か所だけ書く（カードごとには書かない）
                  tl`お支払い時の通貨・金額は決済画面で確定します。月払いはいつでも解約でき、年払いは2か月分おトクです。`
                : // 海外の人向け: 円以外は目安で、多くの国は決済画面で現地通貨で払える（Stripe の Adaptive Pricing）
                  tl`料金は円（税込）で、円以外の金額は目安です。多くの国では決済画面でお住まいの国の通貨で払えます。月払いはいつでも解約でき、年払いは2か月分おトクです。`}
            <span className="hidden md:inline">
              {tl`上位プランへの変更は日割りの差額だけで切り替わります。`}
            </span>
          </p>
        </div>
        {authContext.isLoggedIn ? (
          <PlusForm />
        ) : (
          <PlusAbout
            showFreePlan={true}
            isLoggedOut={true}
            showStickyCta={true}
          />
        )}
        {isNotMember && (
          <ul className="space-y-1.5 rounded-2xl border bg-muted/30 p-4 text-muted-foreground text-xs md:text-sm">
            {assurances.map((text) => (
              <li key={text} className="flex items-start gap-2">
                <CheckIcon className="mt-0.5 size-4 shrink-0 text-violet-500" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {/* 継続特典（続けるほど増える特典）。契約中なら今どこまで来ているかも */}
      <PlusLoyaltyPerks status={loyaltyStatus} />
      <PlusPersonaBenefits />
      <PlusBatchDiscount />
      <PlusCoinUses />
      <PlusComparisonTable />
      <PlusPromotionShowcase />
      <PlusFrameShowcase />
      <PlusCoinGuide />
      <PlusFaq />
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-violet-600 to-sky-500 px-6 py-8 text-center text-white md:py-10">
        <p className="font-extrabold text-2xl md:text-3xl">
          {tl`生成も、推しも、ガチャも。`}
        </p>
        <p className="mt-2 text-sm text-white/90">
          {lp.isLocalOnly
            ? tl`毎日コインが届いて、広告も消える。月額${fromPrice}から、いつでも解約できます。`
            : tl`毎日コインが届いて、広告も消える。月額480円（1日あたり約16円）から、いつでも解約できます。${usd}`}
        </p>
        <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
          <Button
            asChild
            size="lg"
            className="rounded-xl bg-white font-bold text-violet-700 hover:bg-white/90 dark:bg-white dark:text-violet-700"
          >
            <a href="#plans">{tl`プランを選ぶ`}</a>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="rounded-xl border-white/70 bg-transparent text-white hover:bg-white/10 hover:text-white dark:border-white/70"
          >
            <Link to="/generation/about">
              {tl({
                message: "生成機能について",
                context: "How generation works",
              })}
            </Link>
          </Button>
        </div>
      </section>
      <div className="space-y-3">
        {/* 長い注意事項はたたんでおく（開けばすべて読める） */}
        <details className="group rounded-2xl border px-4 py-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-bold text-sm [&::-webkit-details-marker]:hidden">
            <h2>{tl`注意事項（加入期間・解約・返金について）`}</h2>
            <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="pt-3 text-muted-foreground text-sm">
            <PlusNoteList />
            <p className="pt-3">
              {tl`この度はAipictorsをご利用いただき、誠にありがとうございます。`}
            </p>
          </div>
        </details>
        <InviteLinkRow source="plus" />
      </div>
    </div>
  )
}
