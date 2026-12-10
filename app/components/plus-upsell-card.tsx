import { useLingui } from "@lingui/react/macro"
import { CheckIcon, SparklesIcon } from "lucide-react"
import { useEffect, useRef } from "react"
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
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import { getPlanSpec } from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import { toMoneyNumberText } from "~/utils/to-money-number-text"
import {
  trackGrowthEvent,
  trackGrowthEventOnce,
} from "~/utils/track-growth-event"

type Props = {
  className?: string
  /**
   * 置き場所（指定すると表示と押した回数を /api/growth-event で数える）
   */
  source?: string
  /**
   * create: 「自分でも作れる」を先に伝えて、無料の生成へ案内する
   * （センシティブの作品のページには Google 広告がなく「広告なし」が響かない。PC で週 2 万回出て、押されたのは 0 回だった）
   */
  lead?: "create"
}

/**
 * ダイアログなどに置く Aipictors+ の小さな案内
 */
export function PlusUpsellCard(props: Props) {
  const { t: tl, i18n } = useLingui()
  const toApproxText = useApproxPriceText()
  // 現地通貨だけで見せる国では円を出さない
  const lp = useLocalPrice()
  const lite = getPlanSpec("LITE")
  const litePrice = toMoneyNumberText(lite.price)
  const liteLocalPrice = lp.price(lite.price)
  const firstMonthLocalPrice = lp.price(toFirstMonthPrice(lite.price))
  const firstMonthPrice = toMoneyNumberText(toFirstMonthPrice(lite.price))
  // 英語の文だけにある円とドルの目安（日本語の文では空）
  const usd =
    i18n.locale === DEFAULT_LOCALE ? "" : toApproxText(lite.price, i18n.locale)
  const premium = getPlanSpec("PREMIUM")
  const free = getPlanSpec("FREE")
  const isCreateLead = props.lead === "create"
  const liteOffer = useLiteOffer()
  const isTrial = liteOffer.offer === "trial"
  // 確認中は、お試しとも初月半額とも書かない
  const isFirstMonthOffer = useFirstMonthOffer() && liteOffer.offer === "half"

  const ref = useRef<HTMLDivElement>(null)

  // 画面に入ったら数える。作品ページを開くたびに数えると 1 日 1 万回を超えるので、置き場所ごとにブラウザを開いている間 1 回だけ
  useEffect(() => {
    const element = ref.current
    if (
      !props.source ||
      element === null ||
      !("IntersectionObserver" in window)
    )
      return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        trackGrowthEventOnce("upsell_view", props.source ?? "")
        observer.disconnect()
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [props.source])

  return (
    <div
      ref={ref}
      className={cn(
        "space-y-3 rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-500/10 to-sky-500/10 p-4 text-left text-foreground",
        props.className,
      )}
    >
      <p className="flex items-center gap-1 font-bold text-sm">
        <SparklesIcon className="size-4 text-violet-500" />
        {"Aipictors+"}
        {(isTrial || isFirstMonthOffer) && (
          <span className="ml-1 rounded-full bg-fuchsia-600 px-2 py-0.5 font-bold text-[10px] text-white">
            {isTrial
              ? liteOffer.isGuest
                ? tl`はじめての方は${TRIAL_DAYS}日間無料`
                : tl`${TRIAL_DAYS}日間無料`
              : tl`初月半額`}
          </span>
        )}
      </p>
      {/* 作品を見ている人にも関係のある特典（広告なし）を先に書く */}
      <ul className="space-y-1.5 text-sm">
        {(isCreateLead
          ? [
              tl`こんな画像を自分でも作れます（無料で1日${free.dailyImages}枚）`,
              tl`プランなら1回で${lite.imagesPerRequest}枚・1日${lite.dailyImages}〜${premium.dailyImages}枚`,
            ]
          : [
              tl`広告なしで作品を楽しめる`,
              tl`画像生成が1回で${lite.imagesPerRequest}枚（無料は1枚）`,
              tl`1日${lite.dailyImages}〜${premium.dailyImages}枚まで生成`,
            ]
        ).map((text) => (
          <li key={text} className="flex items-start gap-1.5">
            <CheckIcon className="mt-0.5 size-4 shrink-0 text-violet-500" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
      {isTrial && <TrialTerms isGuest={liteOffer.isGuest} />}
      <p className={cn("text-muted-foreground text-xs", isTrial && "hidden")}>
        {lp.isLocalOnly
          ? isFirstMonthOffer
            ? tl`ライトは初月${firstMonthLocalPrice}、2か月目から${liteLocalPrice}/月。いつでも解約できます`
            : tl`ライトは${liteLocalPrice}/月。いつでも解約できます`
          : isFirstMonthOffer
            ? tl`ライトは初月¥${firstMonthPrice}、2か月目から¥${litePrice}/月。いつでも解約できます${usd}`
            : tl`ライトは¥${litePrice}/月。いつでも解約できます${usd}`}
      </p>
      {isCreateLead && (
        <Button
          asChild
          className="h-10 w-full rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 font-bold text-white hover:opacity-95 dark:text-white"
        >
          <Link
            to="/generation"
            onClick={() => {
              if (props.source) {
                trackGrowthEvent("upsell_click", `${props.source}_create`)
              }
            }}
          >
            {tl`無料で作ってみる`}
          </Link>
        </Button>
      )}
      <Button
        asChild
        variant={isCreateLead ? "outline" : "default"}
        className={
          isCreateLead
            ? "h-10 w-full rounded-xl font-bold"
            : "h-10 w-full rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 font-bold text-white hover:opacity-95 dark:text-white"
        }
      >
        <Link
          to="/plus#plans"
          onClick={() => {
            if (props.source) trackGrowthEvent("upsell_click", props.source)
            if (props.source && isTrial) {
              trackGrowthEvent("trial_click", props.source)
            }
          }}
        >
          {isTrial ? tl`ライトを${TRIAL_DAYS}日間無料で試す` : tl`プランを見る`}
        </Link>
      </Button>
    </div>
  )
}
