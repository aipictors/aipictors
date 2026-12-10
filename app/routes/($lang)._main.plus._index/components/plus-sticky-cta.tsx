import { useLingui } from "@lingui/react/macro"
import { Loader2Icon } from "lucide-react"
import { useEffect, useState } from "react"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { TrialTerms } from "~/components/trial-terms"
import { Button } from "~/components/ui/button"
import {
  useApproxPriceText,
  useLocalPrice,
} from "~/hooks/use-approx-price-text"
import {
  toFirstMonthPrice,
  useFirstMonthOffer,
} from "~/hooks/use-first-month-offer"
import { useLiteOffer } from "~/hooks/use-lite-offer"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import {
  type BillingInterval,
  getPlanSpec,
} from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import { toMoneyNumberText } from "~/utils/to-money-number-text"
import { trackGrowthEventOnce } from "~/utils/track-growth-event"

type PaidPlan = "LITE" | "STANDARD" | "PREMIUM"

type Props = {
  interval: BillingInterval
  isLoggedOut: boolean
  isLoading: boolean
  onSelect(passType: PaidPlan): Promise<void>
  onLoginClick(passType: PaidPlan): void
}

const PLANS: PaidPlan[] = ["LITE", "STANDARD", "PREMIUM"]

/**
 * スマホの画面下に固定で出す申込みボタン
 * プランの一覧まで戻らなくても、どこを読んでいても申し込めるようにする。
 * 初月の金額・2 か月目からの金額・解約できることをボタンの横に書く
 */
export function PlusStickyCta(props: Props) {
  const { t: tl, i18n } = useLingui()
  const toApproxText = useApproxPriceText()
  // 現地通貨だけで見せる国では円を出さない
  const lp = useLocalPrice()
  const isDefaultLocale = i18n.locale === DEFAULT_LOCALE
  const liteOffer = useLiteOffer()
  // お試しの対象の人には、最初からライト（7 日間無料）を選んでおく。それ以外はおすすめのスタンダード
  const [selectedPlan, setPlan] = useState<PaidPlan | null>(null)
  const plan =
    selectedPlan ?? (liteOffer.offer === "trial" ? "LITE" : "STANDARD")
  const [isScrolled, setIsScrolled] = useState(false)
  const isYearly = props.interval === "year"
  // 初月半額は月払いだけ
  const isTrialOffer =
    plan === "LITE" && !isYearly && liteOffer.offer === "trial"
  const isOfferUnknown =
    plan === "LITE" && !isYearly && liteOffer.offer === "unknown"
  const isFirstMonthOffer =
    useFirstMonthOffer() && !isYearly && !isTrialOffer && !isOfferUnknown
  const spec = getPlanSpec(plan)

  // 最初の案内（ヒーロー）を読んでいる間は出さない
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 240)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    if (!isScrolled) return
    if (!window.matchMedia("(max-width: 767px)").matches) return
    trackGrowthEventOnce(
      "plus_sticky_view",
      props.isLoggedOut ? "guest" : "free",
    )
  }, [isScrolled, props.isLoggedOut])

  const planName = isDefaultLocale ? spec.name : spec.enName
  const price = toMoneyNumberText(spec.price)
  const yearlyPrice = toMoneyNumberText(spec.yearlyPrice)
  const firstMonthPrice = toMoneyNumberText(toFirstMonthPrice(spec.price))
  const usd = isDefaultLocale
    ? ""
    : toApproxText(isYearly ? spec.yearlyPrice : spec.price, i18n.locale)
  const localYearlyPrice = lp.price(spec.yearlyPrice)
  const localPrice = lp.price(spec.price)
  const localFirstMonthPrice = lp.price(toFirstMonthPrice(spec.price))
  const priceText = lp.isLocalOnly
    ? isYearly
      ? tl`${localYearlyPrice}/年・解約すると更新日まで使えます`
      : isFirstMonthOffer
        ? tl`初月${localFirstMonthPrice}・2か月目から${localPrice}/月・いつでも解約OK`
        : tl`${localPrice}/月・いつでも解約OK`
    : isYearly
      ? tl`¥${yearlyPrice}/年（税込）${usd}・解約すると更新日まで使えます`
      : isFirstMonthOffer
        ? tl`初月¥${firstMonthPrice}・2か月目から¥${price}/月${usd}・いつでも解約OK`
        : tl`¥${price}/月（税込）${usd}・いつでも解約OK`

  const buttonClassName =
    "h-11 min-w-[6.5rem] shrink-0 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 px-4 font-bold text-white shadow-lg shadow-violet-500/25 active:scale-[0.98] dark:text-white"

  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.25)] backdrop-blur transition-[transform,visibility] duration-200 motion-reduce:transition-none md:hidden",
        isScrolled
          ? "translate-y-0"
          : "pointer-events-none invisible translate-y-full",
      )}
      aria-hidden={!isScrolled}
    >
      <div className="flex items-center gap-2">
        <div
          role="radiogroup"
          aria-label={tl`プラン`}
          className="flex min-w-0 flex-1 rounded-xl border bg-muted/60 p-0.5"
        >
          {PLANS.map((key) => {
            const item = getPlanSpec(key)
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={plan === key}
                tabIndex={isScrolled ? 0 : -1}
                onClick={() => setPlan(key)}
                className={cn(
                  "h-10 min-w-0 flex-1 truncate rounded-[10px] px-1 font-bold text-xs transition-colors motion-reduce:transition-none",
                  plan === key
                    ? "bg-background text-violet-700 shadow dark:text-violet-300"
                    : "text-muted-foreground",
                )}
              >
                {isDefaultLocale ? item.name : item.enName}
              </button>
            )
          })}
        </div>
        {props.isLoggedOut ? (
          <LoginDialogButton
            description={
              isTrialOffer
                ? tl`ログインすると、そのまま${planName}の無料お試しの手続きへ進みます（以前プランに入っていた方は初月半額になります）。`
                : tl`ログインすると、そのまま${planName}の決済画面へ進みます。`
            }
            triggerChildren={
              <Button
                className={buttonClassName}
                tabIndex={isScrolled ? 0 : -1}
                onClick={() => props.onLoginClick(plan)}
              >
                {isTrialOffer ? tl`無料で試す` : tl`登録する`}
              </Button>
            }
          />
        ) : (
          <Button
            className={buttonClassName}
            disabled={props.isLoading}
            tabIndex={isScrolled ? 0 : -1}
            onClick={() => void props.onSelect(plan)}
          >
            {props.isLoading ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : isTrialOffer ? (
              tl`無料で試す`
            ) : (
              tl`登録する`
            )}
          </Button>
        )}
      </div>
      {isTrialOffer ? (
        // お試しの条件（料金・自動更新・カード・対象）は省略せずに書く（折り返してよい）
        <TrialTerms isGuest={liteOffer.isGuest} compact className="mt-1.5" />
      ) : (
        <p className="mt-1.5 truncate text-center text-[11px] text-muted-foreground tabular-nums">
          {priceText}
        </p>
      )}
    </div>
  )
}
