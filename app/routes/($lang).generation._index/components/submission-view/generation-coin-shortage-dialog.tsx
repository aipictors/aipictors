import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { Check, Clock, Loader2, Sparkles } from "lucide-react"
import { useEffect, useState } from "react"
import { MemberLimitUpsell } from "~/components/plan-upsell/member-limit-upsell"
import { TrialTerms } from "~/components/trial-terms"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import {
  useApproxPriceText,
  useLocalPrice,
} from "~/hooks/use-approx-price-text"
import { TRIAL_DAYS, useLiteOffer } from "~/hooks/use-lite-offer"
import { useLocale } from "~/hooks/use-locale"
import { usePassCheckout } from "~/hooks/use-pass-checkout"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import {
  COIN_CAMPAIGN,
  calcSalePriceYen,
  getCoinSaleRate,
  isCoinCampaignActive,
  isCoinSaleActive,
} from "~/lib/premium-coins"
import { cn } from "~/lib/utils"
import { LiteDayTrialCard } from "~/routes/($lang).generation._index/components/submission-view/lite-day-trial-card"
import { LazyPurchasePremiumCoinsDialog as PurchasePremiumCoinsDialog } from "~/routes/($lang).settings.points/components/lazy-purchase-premium-coins-dialog"
import { trackGrowthEvent } from "~/utils/track-growth-event"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 加入中のプラン（無料なら null） */
  passType: string | null
  /** 以前プランに入っていた */
  isExistedPreviousPass: boolean
  /** 今のコイン残高 */
  totalBalance: number
  /** 今のコインで作れる枚数（枚数を減らせば作れるとき） */
  affordableImages: number
  /** カード登録なしの「ライト1日体験」の状態（available なら案内の主役にする） */
  liteDayTrialStatus?: string | null
  /** ライト1日体験を始めたとき */
  onLiteDayTrialStarted?: () => void
}

/** 円の金額。画面では useLocalPrice で円か現地通貨にする */
const PLAN_PRICES = [
  {
    type: "LITE",
    name: msg({ message: `ライト`, context: "Lite" }),
    priceYen: 480,
    firstMonthYen: 240,
    perDay: 50,
  },
  {
    type: "STANDARD",
    name: msg`スタンダード`,
    priceYen: 1980,
    firstMonthYen: 990,
    perDay: 100,
  },
  {
    type: "PREMIUM",
    name: msg`プレミアム`,
    priceYen: 3980,
    firstMonthYen: 1990,
    perDay: 200,
  },
] as const

const isMemberPassType = (
  value: string | null,
): value is "LITE" | "STANDARD" | "PREMIUM" =>
  value === "LITE" || value === "STANDARD" || value === "PREMIUM"

/**
 * 次に毎日のコインが届くまでの時間（日本時間の 0 時）
 */
const toNextGrantText = () => {
  const now = new Date()
  const jst = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Tokyo" }))
  const next = new Date(jst)
  next.setDate(next.getDate() + 1)
  next.setHours(0, 0, 0, 0)
  const minutes = Math.max(
    0,
    Math.round((next.getTime() - jst.getTime()) / 60000),
  )
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 }
}

/**
 * コインが足りなくて生成できないときの案内
 * 以前は「コイン残高が不足しています。」のトーストだけで、続けて作る方法（プラン・コイン購入）を出していなかった。
 * 無料の上限まで使う人は毎日数十人いて、いちばん課金につながりやすい場面なので、ここで選択肢を出す
 */
export function GenerationCoinShortageDialog(props: Props) {
  const { t: tl, i18n } = useLingui()
  const toApproxText = useApproxPriceText()
  const locale = useLocale()
  /** 英語などで添えるドルの目安（日本語では出さない） */
  const usd = locale === DEFAULT_LOCALE ? "" : toApproxText(480, i18n.locale)
  const coinUsd = locale === DEFAULT_LOCALE ? "" : toApproxText(80, i18n.locale)
  // 現地通貨だけで見せる国では円を出さない（lp.price が現地通貨の金額を返す）
  const lp = useLocalPrice()
  const PLANS = PLAN_PRICES.map((plan) => ({
    ...plan,
    price: lp.price(plan.priceYen),
    firstMonth: lp.price(plan.firstMonthYen),
  }))
  const LITE = PLANS[0]
  const litePrice = LITE.price
  const coinPrice = lp.price(80)

  const [isCoinDialogOpen, setIsCoinDialogOpen] = useState(false)

  const checkout = usePassCheckout()

  const isFree = props.passType === null

  const source = isFree
    ? props.isExistedPreviousPass
      ? "lapsed"
      : "free"
    : `pass_${props.passType}`

  // ライトは、はじめての人には 7 日間無料お試し、以前入っていた人には初月半額（確認中はどちらとも書かない）
  const liteOffer = useLiteOffer().offer
  const isTrial = isFree && liteOffer === "trial"
  const isHalf = isFree && liteOffer === "half"

  // 今日の無料分を使い切った人で、ライト1日体験をまだ使っていなければ、それを主役にする（カード登録が要らない）
  const isDayPassOffer =
    isFree &&
    props.affordableImages === 0 &&
    props.liteDayTrialStatus === "available"

  useEffect(() => {
    if (!props.open) return
    trackGrowthEvent("shortage_view", source)
    if (isDayPassOffer) trackGrowthEvent("lite_day_view", source)
    if (isTrial) trackGrowthEvent("trial_view", "shortage")
    if (isHalf) trackGrowthEvent("trial_ineligible", "shortage")
  }, [props.open])

  const next = toNextGrantText()

  // 加入中の人の 1 日の枚数（タイトル用）
  const memberDaily =
    PLANS.find((plan) => plan.type === props.passType)?.perDay ?? null

  // 加入中なら上のプランだけを出す
  const currentIndex = PLANS.findIndex((plan) => plan.type === props.passType)
  const plans = PLANS.filter((_, index) => index > currentIndex)

  return (
    <>
      <Dialog open={props.open} onOpenChange={props.onOpenChange}>
        <DialogContent
          className="max-h-[92dvh] max-w-md overflow-y-auto outline-none focus:outline-none focus-visible:outline-none"
          onOpenAutoFocus={(event) => {
            // 開いた直後に最初のボタンへフォーカスの輪が出て、押した後のように見えるのを避ける
            event.preventDefault()
            if (event.currentTarget instanceof HTMLElement) {
              event.currentTarget.focus()
            }
          }}
        >
          <DialogHeader className="pr-6">
            <DialogTitle className="text-balance leading-snug">
              {isFree && props.affordableImages === 0
                ? tl`今日の無料分を使い切りました`
                : !isFree && props.affordableImages === 0 && memberDaily
                  ? tl`今日の${memberDaily}枚を使い切りました`
                  : tl`コインが足りません`}
            </DialogTitle>
            <DialogDescription>
              {isDayPassOffer
                ? tl`カード登録なしで、今日だけライトプランを無料で試せます。`
                : isFree
                  ? props.isExistedPreviousPass
                    ? tl`おかえりなさい！今なら初月半額でプランに戻れます。1回4枚・1日最大200枚まで作れます。`
                    : tl`無料は1日10枚までです。プランなら、このまま続けて作れます。`
                  : props.passType === "PREMIUM"
                    ? tl`今日もっと作りたい日は、コインを足して続けられます。`
                    : tl`上のプランにすると、毎日のコインが増えます。コインを買って続けることもできます。`}
            </DialogDescription>
          </DialogHeader>

          {props.affordableImages > 0 && (
            <p className="rounded-lg bg-muted p-2 text-sm">
              {tl`今のコインで、あと${props.affordableImages}枚作れます。同時生成枚数を${props.affordableImages}枚以下にしてください。`}
            </p>
          )}

          {isDayPassOffer && (
            <div className="space-y-2">
              <LiteDayTrialCard
                source={source}
                onStarted={() => {
                  props.onOpenChange(false)
                  props.onLiteDayTrialStarted?.()
                }}
              />
              {/* カードを登録してよい人には、今までどおりそのままプランへ */}
              <button
                type="button"
                disabled={checkout.isLoading}
                onClick={() => {
                  if (isTrial) {
                    trackGrowthEvent("trial_checkout", "shortage_daypass")
                    void checkout.startTrialCheckout()
                    return
                  }
                  trackGrowthEvent(
                    "shortage_checkout_LITE",
                    `${source}_daypass`,
                  )
                  void checkout.startCheckout("LITE")
                }}
                className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border bg-card px-3 py-2 text-sm transition-colors hover:border-violet-500/60 hover:bg-muted/60 disabled:opacity-60 motion-reduce:transition-none"
              >
                {checkout.isLoadingFor("LITE") && (
                  <Loader2 className="size-3.5 animate-spin" />
                )}
                {isTrial
                  ? tl`ずっと使うなら：ライト ${TRIAL_DAYS}日間無料`
                  : isHalf
                    ? tl`ずっと使うなら：ライト 初月${LITE.firstMonth}`
                    : tl`ずっと使うなら：ライトプラン`}
              </button>
            </div>
          )}

          {isFree && !isDayPassOffer && (
            // 選択肢を並べると選ばれなかったので、いちばん始めやすい入り方（ライト。はじめての人は 7 日間無料、以前入っていた人は初月半額）を主役にして、押したらそのまま決済へ進む
            <div className="space-y-3">
              <div className="rounded-2xl border-2 border-violet-500 bg-gradient-to-br from-violet-500/10 to-sky-500/10 p-4 dark:border-violet-400">
                {/* /plus のプランのカードと同じ並び（印 → 初月の金額 → 2 か月目からの金額） */}
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold leading-tight">
                    {tl({ message: `ライトプラン`, context: "Lite plan" })}
                  </p>
                  {(isTrial || isHalf) && (
                    <span className="inline-block whitespace-nowrap rounded-md bg-fuchsia-600 px-1.5 py-0.5 font-bold text-white text-xs">
                      {isTrial ? tl`無料お試し` : tl`初月半額`}
                    </span>
                  )}
                </div>
                <p className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
                  <span
                    className={cn(
                      "font-extrabold text-3xl leading-tight tracking-tight",
                      (isTrial || isHalf) &&
                        "text-fuchsia-600 dark:text-fuchsia-300",
                    )}
                  >
                    {isTrial
                      ? tl`${TRIAL_DAYS}日間無料`
                      : isHalf
                        ? LITE.firstMonth
                        : LITE.price}
                  </span>
                  {isHalf && (
                    <span className="text-muted-foreground text-sm line-through">
                      {LITE.price}
                    </span>
                  )}
                  <span className="text-foreground/80 text-xs">
                    {lp.isLocalOnly
                      ? isTrial
                        ? tl`その後 ${litePrice}/月`
                        : isHalf
                          ? tl`2か月目から${litePrice}/月`
                          : tl`/月`
                      : isTrial
                        ? tl`その後 ${litePrice}/月（税込）${usd}`
                        : isHalf
                          ? tl`2か月目から${litePrice}/月（税込）${usd}`
                          : tl`/月（税込）${usd}`}
                  </span>
                </p>
                <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                  {[
                    tl`1回で4枚まとめて`,
                    tl`1日${LITE.perDay}枚まで`,
                    tl`無料より先に生成`,
                    tl`広告なし`,
                    tl`画像から生成`,
                  ].map((text) => (
                    <li key={text} className="flex items-start gap-1.5">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-violet-500" />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  disabled={checkout.isLoading}
                  onClick={() => {
                    if (isTrial) {
                      trackGrowthEvent("trial_checkout", "shortage")
                      void checkout.startTrialCheckout()
                      return
                    }
                    trackGrowthEvent("shortage_checkout_LITE", source)
                    void checkout.startCheckout("LITE")
                  }}
                  className="mt-4 h-11 w-full rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 font-bold text-white shadow-lg shadow-violet-500/25 hover:opacity-95 active:scale-[0.98] dark:text-white"
                >
                  {checkout.isLoadingFor("LITE") ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      {tl`決済画面へ移動中…`}
                    </>
                  ) : isTrial ? (
                    tl({
                      message: `${TRIAL_DAYS}日間無料で続ける`,
                      context: "Keep creating — {TRIAL_DAYS} days free",
                    })
                  ) : isHalf ? (
                    tl`初月${LITE.firstMonth}で続ける`
                  ) : (
                    tl({
                      message: `ライトで続ける`,
                      context: "Keep creating with Lite",
                    })
                  )}
                </Button>
                {isTrial ? (
                  <TrialTerms className="mt-2" />
                ) : (
                  <p className="mt-2 text-center text-[11px] text-muted-foreground">
                    {tl({
                      message: `いつでも解約できます`,
                      context: "Cancel anytime · charged in JPY",
                    })}
                  </p>
                )}
              </div>
              <div>
                <p className="mb-1.5 text-muted-foreground text-xs">
                  {tl`もっと作りたい方に`}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {PLANS.filter((plan) => plan.type !== "LITE").map((plan) => (
                    <button
                      type="button"
                      key={plan.type}
                      disabled={checkout.isLoading}
                      onClick={() => {
                        trackGrowthEvent(
                          `shortage_checkout_${plan.type}`,
                          source,
                        )
                        void checkout.startCheckout(plan.type)
                      }}
                      className="flex h-full flex-col items-start rounded-xl border bg-card p-3 text-left transition-colors hover:border-violet-500/60 hover:bg-muted/60 disabled:opacity-60 motion-reduce:transition-none"
                    >
                      <span className="flex w-full items-center justify-between gap-1 font-bold text-sm">
                        {i18n._(plan.name)}
                        {checkout.isLoadingFor(plan.type) && (
                          <Loader2 className="size-3.5 animate-spin" />
                        )}
                      </span>
                      <span className="mt-0.5 block text-muted-foreground text-xs">
                        {tl`1日${plan.perDay}枚・優先生成`}
                      </span>
                      <span className="mt-1.5 block font-bold text-fuchsia-600 text-sm dark:text-fuchsia-300">
                        {plan.firstMonth}
                        <span className="ml-1 font-normal text-[11px] text-muted-foreground">
                          {tl`初月`}
                        </span>
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        {tl`2か月目から${plan.price}/月`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!isFree && isMemberPassType(props.passType) && (
            // 加入中の人: ライト → スタンダード（はじめては初月 ¥980）、スタンダード → プレミアム、プレミアムは「今日だけ +100枚」。
            // 上のプランは今の契約を変える（以前は新しく契約する決済へ進んでいて、元の契約が残るおそれがあった）
            <MemberLimitUpsell passType={props.passType} source={source} />
          )}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-center gap-x-4 text-sm">
              {plans.length > 0 && (
                <Link
                  to="/plus#plans"
                  onClick={() => {
                    trackGrowthEvent("shortage_plans", source)
                    props.onOpenChange(false)
                  }}
                  className="inline-flex min-h-9 items-center gap-1 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  <Sparkles className="size-3.5" />
                  {tl`プランを比べる（年払いは2か月分おトク）`}
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  trackGrowthEvent("shortage_coins", source)
                  props.onOpenChange(false)
                  setIsCoinDialogOpen(true)
                }}
                className="min-h-9 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                {isCoinSaleActive()
                  ? tl`コインだけ買う（いま${Math.round(getCoinSaleRate(props.passType) * 100)}%OFF・100コイン${lp.price(calcSalePriceYen(80, props.passType))}〜）`
                  : isCoinCampaignActive()
                  ? lp.isLocalOnly
                    ? tl`コインだけ買う（${coinPrice}〜・いま${Math.round(COIN_CAMPAIGN.rate * 100)}%増量）`
                    : tl`コインだけ買う（80円〜・いま${Math.round(COIN_CAMPAIGN.rate * 100)}%増量）`
                  : lp.isLocalOnly
                    ? tl`コインだけ買う（100コイン${coinPrice}〜）`
                    : tl`コインだけ買う（100コイン80円〜）${coinUsd}`}
              </button>
            </div>
            <p className="flex items-center justify-center gap-1 text-muted-foreground text-xs">
              <Clock className="size-3" />
              {isFree
                ? tl`無料のままなら、あと${next.hours}時間${next.minutes}分で100コイン（10枚分）が届きます`
                : tl`あと${next.hours}時間${next.minutes}分で、毎日のコインが届きます`}
            </p>
          </div>
        </DialogContent>
      </Dialog>
      <PurchasePremiumCoinsDialog
        currentBalance={props.totalBalance}
        open={isCoinDialogOpen}
        onOpenChange={setIsCoinDialogOpen}
        hideTrigger={true}
        cancelPath="/generation"
      />
    </>
  )
}
