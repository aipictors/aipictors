import { useLingui } from "@lingui/react/macro"
import { GiftIcon } from "lucide-react"
import {
  useApproxPriceText,
  useLocalPrice,
} from "~/hooks/use-approx-price-text"
import { useLocale } from "~/hooks/use-locale"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { toTrialDateText } from "~/utils/to-trial-date-text"

type Props = {
  /** お試しの終わり（UNIX 秒） */
  trialEnd: number
  /** 解約の手続き済み */
  isCancelScheduled: boolean
  /** 解約ボタンの id（「解約はこちら」の移動先） */
  cancelAnchorId: string
}

/**
 * 無料お試し中の人への案内（いつまで無料か・いつからいくらか・解約の場所）
 */
export function TrialStatusBanner(props: Props) {
  const locale = useLocale()
  const { t: tl, i18n } = useLingui()
  const toApproxText = useApproxPriceText()
  // 現地通貨だけで見せる国では円を出さない
  const lp = useLocalPrice()
  const monthlyPrice = lp.price(480)
  const date = toTrialDateText(props.trialEnd, locale)
  const usd =
    i18n.locale === DEFAULT_LOCALE ? "" : toApproxText(480, i18n.locale)

  return (
    <div className="mb-4 rounded-2xl border border-violet-500/40 bg-violet-500/5 p-4 md:p-5">
      <p className="flex items-center gap-2 font-bold">
        <GiftIcon className="size-5 shrink-0 text-violet-500" />
        {tl`ライトを無料でお試し中です`}
      </p>
      {props.isCancelScheduled ? (
        <p className="mt-2 text-sm leading-relaxed">
          {tl`解約の手続きが済んでいます。${date} まではそのまま使えて、料金はかかりません。`}
        </p>
      ) : (
        <>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-background/70 px-3 py-2">
              <dt className="text-muted-foreground text-xs">
                {tl`無料の期間`}
              </dt>
              <dd className="font-bold">{tl`${date} まで`}</dd>
            </div>
            <div className="rounded-xl bg-background/70 px-3 py-2">
              <dt className="text-muted-foreground text-xs">
                {tl`その後の料金`}
              </dt>
              <dd className="font-bold">
                {lp.isLocalOnly
                  ? tl`${date} から ${monthlyPrice}/月`
                  : tl`${date} から ¥480/月（税込）${usd}`}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-sm leading-relaxed">
            {tl`お試し中に解約すれば料金はかかりません。解約しても、お試しの終わりまではそのまま使えます。何もしなければ自動で更新されます。`}{" "}
            <a
              href={`#${props.cancelAnchorId}`}
              className="font-bold text-violet-700 underline underline-offset-2 dark:text-violet-300"
            >
              {tl`解約はこちら`}
            </a>
          </p>
        </>
      )}
    </div>
  )
}
