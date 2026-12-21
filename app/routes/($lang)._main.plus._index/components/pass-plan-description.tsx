import type { MessageDescriptor } from "@lingui/core"
import { msg, plural } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import {
  CheckIcon,
  ChevronDownIcon,
  Loader2Icon,
  SparklesIcon,
} from "lucide-react"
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
import { TRIAL_DAYS, useLiteOffer } from "~/hooks/use-lite-offer"
import {
  toYearlyCampaignPrice,
  useYearlyCampaign,
} from "~/hooks/use-yearly-campaign"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import {
  type BillingInterval,
  getPlanSpec,
  type PlanKey,
} from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import { toPassFeatures } from "~/routes/($lang)._main.plus._index/utils/to-pass-features"
import { toMoneyNumberText } from "~/utils/to-money-number-text"

type Props = {
  plan: PlanKey
  isPrimary?: boolean
  isDisabled?: boolean
  isCurrent?: boolean
  isHide?: boolean
  /**
   * 未ログインのときはログインしてから登録してもらう
   */
  isLoggedOut?: boolean
  isLoading: boolean
  /**
   * 年払いの料金を出す（省略時は月払い）
   */
  interval?: BillingInterval
  className?: string
  onClick(): Promise<void>
  /**
   * 未ログインの人が登録ボタン（ログイン）を押したとき
   */
  onLoginClick?(): void
  /**
   * 年払いの表示に切り替える（渡したときだけ、月払いの表示に年払いの 1 か月あたりを添える）
   */
  onShowYearly?(): void
}

const tagline: Record<PlanKey, MessageDescriptor> = {
  FREE: msg`まずはお試し`,
  LITE: msg`毎日気軽に生成したい方に`,
  STANDARD: msg`しっかり創作したい方に`,
  PREMIUM: msg`とにかくたくさん生成したい方に`,
}

export const planCtaClassName =
  "h-11 w-full rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 font-bold text-white shadow-lg shadow-violet-500/25 transition-all duration-200 hover:opacity-95 hover:shadow-violet-500/40 active:scale-[0.98] motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none dark:text-white"

/**
 * プランのカード
 */
export function PassPlanDescription(props: Props) {
  const { t: tl, i18n } = useLingui()
  const toApproxText = useApproxPriceText()
  // 現地通貨だけで見せる国（Adaptive Pricing の対象）では円を出さない（lp.price が現地通貨の金額を返す）
  const lp = useLocalPrice()
  const isDefaultLocale = i18n.locale === DEFAULT_LOCALE
  const spec = getPlanSpec(props.plan)
  const planName = isDefaultLocale ? spec.name : spec.enName
  /** 英語の文にだけ入れるプラン名（日本語の文には出さない） */
  const targetPlan = isDefaultLocale ? "" : spec.enName
  // 年払いキャンペーン中は 1 年目の年額を割り引いて見せる（2 年目からは通常の年額）
  const yearlyCampaign = useYearlyCampaign()
  const isYearlyCampaign = yearlyCampaign.isEligible && props.plan !== "FREE"
  const yearlyChargePrice = isYearlyCampaign
    ? toYearlyCampaignPrice(spec.yearlyPrice)
    : spec.yearlyPrice
  const price = toMoneyNumberText(spec.price)
  const yearlyPrice = toMoneyNumberText(yearlyChargePrice)
  const regularYearlyPrice = toMoneyNumberText(spec.yearlyPrice)
  const usd = isDefaultLocale ? "" : toApproxText(spec.price, i18n.locale)
  const yearlyUsd = isDefaultLocale
    ? ""
    : toApproxText(yearlyChargePrice, i18n.locale)
  const { imagesPerRequest } = spec
  const isFree = props.plan === "FREE"
  const isButtonVisible = props.isHide !== true
  const isYearly = props.interval === "year" && !isFree
  // 初月半額は月払いだけ（年払いはクーポンを付けない）
  // ライトの月払いは、はじめての人には 7 日間無料お試し、以前入っていた人には初月半額
  const liteOffer = useLiteOffer()
  const isLiteMonthly = props.plan === "LITE" && !isYearly
  const isTrialOffer =
    isLiteMonthly && liteOffer.offer === "trial" && props.isCurrent !== true
  // 確認中は、お試しとも半額とも書かない（後から切り替わってちらつかないように）
  const isOfferUnknown = isLiteMonthly && liteOffer.offer === "unknown"
  const isFirstMonthOffer =
    useFirstMonthOffer() &&
    !isYearly &&
    !isFree &&
    !isTrialOffer &&
    !isOfferUnknown
  const firstMonthPrice = toFirstMonthPrice(spec.price)
  const yearlyPerMonth = Math.round(yearlyChargePrice / 12)
  // 月払いの表示でも、スタンダード・プレミアムは年払いの 1 か月あたりを添える（年払いは解約も少ない）
  const isYearlyHintVisible =
    !isYearly &&
    props.onShowYearly !== undefined &&
    (props.plan === "STANDARD" || props.plan === "PREMIUM")
  // スマホ（1 列）では特典の一覧をたたんで、3 つのプランと登録ボタンがすぐ見えるようにする
  const [isFeatureOpen, setIsFeatureOpen] = useState(false)

  // 押したボタンだけ読み込み中の表示にする（決済画面へ移るまで 1〜2 秒かかる）
  const [isPending, setIsPending] = useState(false)

  useEffect(() => {
    if (!props.isLoading) setIsPending(false)
  }, [props.isLoading])

  // 現地通貨だけで見せるときの文に入れる金額（円の文は今まで通り）
  const savingPrice = lp.price(spec.price * 12 - yearlyChargePrice)
  const yearlyTotalPrice = lp.price(yearlyChargePrice)
  const regularYearlyTotalPrice = lp.price(spec.yearlyPrice)
  const monthlyPrice = lp.price(spec.price)
  const firstMonthPriceText = lp.price(firstMonthPrice)
  const priceNote = "mt-1 text-muted-foreground text-xs leading-relaxed"

  return (
    <div
      className={cn(
        "relative flex h-full flex-col rounded-2xl border bg-card p-5 text-card-foreground shadow-sm transition-shadow duration-200 hover:shadow-md motion-reduce:transition-none",
        props.isPrimary &&
          "border-2 border-violet-500 shadow-lg shadow-violet-500/15 hover:shadow-violet-500/25 hover:shadow-xl dark:border-violet-400",
        props.className,
      )}
    >
      {props.isPrimary && (
        <span className="-top-3 -translate-x-1/2 absolute left-1/2 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-r from-violet-600 to-sky-500 px-3 py-1 font-bold text-white text-xs shadow">
          <SparklesIcon className="size-3" />
          {tl`おすすめ`}
        </span>
      )}
      <p className="font-bold text-lg leading-tight">{planName}</p>
      <p className="mt-0.5 text-muted-foreground text-xs">
        {i18n._(tagline[props.plan])}
      </p>
      {/* 横に並ぶとき（PC）は、どのカードも金額の欄を同じ高さにして、下の枚数とボタンの位置をそろえる */}
      <div className="mt-3 flex @xl:min-h-[5.75rem] flex-col justify-end">
        {isYearly ? (
          <>
            <p>
              <span
                className={cn(
                  "inline-block whitespace-nowrap rounded-md px-1.5 py-0.5 font-bold text-xs",
                  isYearlyCampaign
                    ? "bg-rose-600 text-white"
                    : "bg-fuchsia-600/10 text-fuchsia-700 dark:text-fuchsia-300",
                )}
              >
                {isYearlyCampaign && tl`年末年始 `}
                {lp.isLocalOnly
                  ? tl`${savingPrice}おトク`
                  : tl`¥${toMoneyNumberText(spec.price * 12 - yearlyChargePrice)}おトク`}
              </span>
            </p>
            {/* 月払いと比べやすいよう、1 か月あたりを大きく出して年額を添える */}
            <p className="mt-1 text-muted-foreground text-xs">
              {tl`1か月あたり`}
            </p>
            <p className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="font-extrabold text-3xl tracking-tight">
                {lp.price(yearlyPerMonth)}
              </span>
              <span className="text-muted-foreground text-sm line-through">
                {lp.price(spec.price)}
              </span>
            </p>
            <p className={priceNote}>
              {lp.isLocalOnly
                ? tl`年 ${yearlyTotalPrice}をまとめてお支払い`
                : tl`年 ¥${yearlyPrice}（税込）をまとめてお支払い${yearlyUsd}`}
            </p>
            {isYearlyCampaign && (
              <p className="text-muted-foreground text-xs leading-relaxed">
                {lp.isLocalOnly
                  ? tl`2年目から ${regularYearlyTotalPrice}/年`
                  : tl`2年目から ¥${regularYearlyPrice}/年（税込）`}
              </p>
            )}
          </>
        ) : isTrialOffer ? (
          // 無料の期間と、その後の金額を並べて書く
          <>
            <p>
              <span className="inline-block whitespace-nowrap rounded-md bg-fuchsia-600 px-1.5 py-0.5 font-bold text-white text-xs">
                {liteOffer.isGuest ? tl`はじめての方は` : tl`無料お試し`}
              </span>
            </p>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
              <span className="font-extrabold text-3xl text-fuchsia-600 tracking-tight dark:text-fuchsia-300">
                {tl`${TRIAL_DAYS}日間無料`}
              </span>
            </p>
            <p className={cn(priceNote, "text-foreground/80")}>
              {lp.isLocalOnly
                ? tl`その後 ${monthlyPrice}/月`
                : tl`その後 ¥${price}/月（税込）${usd}`}
            </p>
          </>
        ) : isFirstMonthOffer ? (
          // 初月の金額と 2 か月目からの金額を並べて書く（半額は初月だけ）
          <>
            {/* PC の 4 列ではカードが狭いので、印は金額の上の行に置く（横に並べると印が折り返す） */}
            <p>
              <span className="inline-block whitespace-nowrap rounded-md bg-fuchsia-600 px-1.5 py-0.5 font-bold text-white text-xs">
                {tl`初月半額`}
              </span>
            </p>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
              <span className="font-extrabold text-3xl text-fuchsia-600 tracking-tight dark:text-fuchsia-300">
                {lp.price(firstMonthPrice)}
              </span>
              <span className="text-muted-foreground text-sm line-through">
                {lp.price(spec.price)}
              </span>
            </p>
            <p className={priceNote}>
              {lp.isLocalOnly
                ? tl`2か月目から ${monthlyPrice}/月`
                : tl`2か月目から ¥${price}/月（税込）${usd}`}
            </p>
          </>
        ) : (
          <>
            <p className="flex flex-wrap items-baseline gap-x-1">
              <span className="font-extrabold text-3xl tracking-tight">
                {lp.price(spec.price)}
              </span>
              <span className="text-muted-foreground text-xs">
                {isFree ? "" : lp.isLocalOnly ? tl`/月` : tl`/月（税込）`}
              </span>
            </p>
            <p className={priceNote}>
              {isFree
                ? tl`ずっと無料`
                : lp.isLocalOnly
                  ? tl`毎月自動で更新`
                  : tl`毎月自動で更新${usd}`}
            </p>
          </>
        )}
      </div>
      {isYearlyHintVisible && (
        // PC の 4 列ではカードが狭いので 2 行に分けて書く（1 行に並べると細かく折り返していた）
        <button
          type="button"
          onClick={() => props.onShowYearly?.()}
          className="mt-2 block w-full rounded-lg border border-fuchsia-500/40 border-dashed px-2.5 py-1.5 text-left text-xs leading-snug transition-colors hover:bg-fuchsia-500/10"
        >
          <span className="block">
            {tl`年払いなら月あたり `}
            <span className="font-bold text-fuchsia-700 dark:text-fuchsia-300">
              {lp.price(yearlyPerMonth)}
            </span>
            {isDefaultLocale ? null : tl`/月`}
          </span>
          <span className="block text-[11px] text-muted-foreground">
            {isYearlyCampaign
              ? tl`年末年始キャンペーン中 →`
              : tl`2か月分おトク →`}
          </span>
        </button>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div
          className={cn(
            "rounded-xl bg-muted/60 px-2 py-3 text-center",
            !isFree &&
              "bg-gradient-to-br from-violet-500/15 to-sky-500/15 dark:from-violet-500/25 dark:to-sky-500/20",
          )}
        >
          <p className="text-[11px] text-muted-foreground">{tl`1回の生成`}</p>
          <p className="font-extrabold text-2xl tabular-nums">
            {spec.imagesPerRequest}
            <span className="ml-0.5 font-bold text-sm">
              {tl`${plural(imagesPerRequest, { other: "枚" })}`}
            </span>
          </p>
        </div>
        <div className="rounded-xl bg-muted/60 px-2 py-3 text-center">
          <p className="text-[11px] text-muted-foreground">{tl`1日の生成`}</p>
          <p className="font-extrabold text-2xl tabular-nums">
            {spec.dailyImages}
            <span className="ml-0.5 font-bold text-sm">
              {isDefaultLocale && tl`枚`}
            </span>
          </p>
        </div>
      </div>
      {isButtonVisible && (
        <div className="mt-4">
          {isFree ? (
            <Button
              asChild
              variant="outline"
              className="h-11 w-full rounded-xl"
            >
              <Link to="/generation">{tl`無料で生成してみる`}</Link>
            </Button>
          ) : props.isCurrent ? (
            <Button className="h-11 w-full rounded-xl" disabled={true}>
              {tl`加入中`}
            </Button>
          ) : props.isLoggedOut ? (
            <LoginDialogButton
              description={
                isTrialOffer
                  ? tl`ログインすると、そのまま${planName}の無料お試しの手続きへ進みます（以前プランに入っていた方は初月半額になります）。`
                  : tl`ログインすると、そのまま${planName}の決済画面へ進みます。`
              }
              triggerChildren={
                <Button
                  className={planCtaClassName}
                  onClick={() => props.onLoginClick?.()}
                >
                  {isTrialOffer
                    ? tl`${TRIAL_DAYS}日間無料で試す`
                    : tl`ログインして登録する${targetPlan}`}
                </Button>
              }
            />
          ) : (
            <Button
              className={planCtaClassName}
              disabled={props.isDisabled ?? props.isLoading}
              onClick={() => {
                setIsPending(true)
                void props.onClick()
              }}
            >
              {isPending && props.isLoading ? (
                <>
                  <Loader2Icon className="size-4 animate-spin" />
                  {tl`決済画面へ移動中…`}
                </>
              ) : props.isDisabled ? (
                tl`準備中`
              ) : isYearly ? (
                tl`年払いで登録する${targetPlan}`
              ) : isTrialOffer ? (
                tl`${TRIAL_DAYS}日間無料で試す`
              ) : isFirstMonthOffer ? (
                lp.isLocalOnly ? (
                  tl`初月${firstMonthPriceText}ではじめる`
                ) : (
                  tl`初月¥${toMoneyNumberText(firstMonthPrice)}ではじめる`
                )
              ) : (
                tl`${planName}に登録する`
              )}
            </Button>
          )}
          {isTrialOffer ? (
            <TrialTerms isGuest={liteOffer.isGuest} className="mt-2" />
          ) : (
            !isFree &&
            !props.isCurrent && (
              <p className="mt-2 text-center text-[11px] text-muted-foreground">
                {tl`いつでも解約できます`}
              </p>
            )
          )}
        </div>
      )}
      <button
        type="button"
        aria-expanded={isFeatureOpen}
        onClick={() => setIsFeatureOpen((prev) => !prev)}
        className="@xl:hidden -mb-2 mt-2 flex h-11 w-full items-center justify-center gap-1 rounded-lg text-muted-foreground text-xs hover:text-foreground"
      >
        {isFeatureOpen ? tl`特典をたたむ` : tl`特典をすべて見る`}
        <ChevronDownIcon
          className={cn(
            "size-4 transition-transform motion-reduce:transition-none",
            isFeatureOpen && "rotate-180",
          )}
        />
      </button>
      <ul
        className={cn(
          "@xl:mt-5 mt-3 space-y-2 @xl:border-t @xl:pt-4 text-sm",
          !isFeatureOpen && "@xl:block hidden",
          isFeatureOpen &&
            "motion-safe:animate-[fade-in-up_0.25s_ease-out_both]",
        )}
      >
        {!isFree && (
          <li className="flex items-start gap-2">
            <CheckIcon className="mt-0.5 size-4 shrink-0 text-violet-500" />
            <span>{tl`広告の非表示・認証マーク`}</span>
          </li>
        )}
        {toPassFeatures(props.plan, i18n).map((feature) => (
          <li key={feature} className="flex items-start gap-2">
            <CheckIcon
              className={cn(
                "mt-0.5 size-4 shrink-0",
                isFree ? "text-muted-foreground" : "text-violet-500",
              )}
            />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
