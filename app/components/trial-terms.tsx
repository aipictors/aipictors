import { useLingui } from "@lingui/react/macro"
import { Check } from "lucide-react"
import {
  useApproxPriceText,
  useLocalPrice,
} from "~/hooks/use-approx-price-text"
import { useLocale } from "~/hooks/use-locale"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { TRIAL_DAYS, TRIAL_PRICE_YEN_AFTER } from "~/lib/trial-api"
import { cn } from "~/lib/utils"

type Props = {
  /** 未ログインの人には、対象（はじめての方）を添える */
  isGuest?: boolean
  /** 画面下に固定のバーなど狭い場所: 解約の場所の一文を省いて短くする（料金・自動更新・カード・対象は省かない） */
  compact?: boolean
  className?: string
}

/**
 * 無料お試しの条件。お試しのボタンの近くに必ず置く（読める大きさと濃さで）
 * 「0 円なのにカードを求められる」ことで決済画面を閉じる人が多かったので、
 * 今日は ¥0・お試し中に解約すれば請求なし・カードが要る理由を先に見せる。文言はここだけで持つ
 */
export function TrialTerms(props: Props) {
  const { t: tl } = useLingui()
  const toApproxText = useApproxPriceText()
  // 現地通貨だけで見せる国では円を出さない
  const lp = useLocalPrice()
  const monthlyPrice = lp.price(TRIAL_PRICE_YEN_AFTER)
  const zeroPrice = lp.price(0)
  const locale = useLocale()
  /** 英語などで添えるドルの目安（日本語では出さない） */
  const usd =
    locale === DEFAULT_LOCALE ? "" : toApproxText(TRIAL_PRICE_YEN_AFTER, locale)
  const days = TRIAL_DAYS
  const price = TRIAL_PRICE_YEN_AFTER

  const points = [
    lp.isLocalOnly
      ? tl`今日のお支払いは ${zeroPrice}`
      : tl`今日のお支払いは ¥0`,
    tl`お試し中に解約すれば請求なし`,
  ]

  return (
    <div
      className={cn(
        "space-y-0.5 text-foreground/80 text-xs leading-relaxed",
        props.className,
      )}
    >
      <ul className="flex flex-wrap gap-x-2.5 gap-y-0.5 font-medium text-foreground/90">
        {points.map((text) => (
          <li key={text} className="inline-flex items-center gap-1">
            <Check className="size-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
      <p>
        {props.isGuest &&
          (props.compact
            ? tl`はじめての方が対象・`
            : tl`はじめてプランに入る方が対象です。`)}
        {lp.isLocalOnly
          ? props.compact
            ? tl`カードの登録が必要（今日は請求なし）・${days}日後から ${monthlyPrice}/月で自動更新`
            : tl`カードの登録が必要です（今日は請求されません）。${days}日後から ${monthlyPrice}/月で自動更新。解約はプランのページからいつでもできます。`
          : props.compact
            ? tl`カードの登録が必要（今日は請求なし）・${days}日後から ¥${price}/月（税込）${usd}で自動更新`
            : tl`カードの登録が必要です（今日は請求されません）。${days}日後から ¥${price}/月（税込）${usd}で自動更新。解約はプランのページからいつでもできます。`}
      </p>
    </div>
  )
}
