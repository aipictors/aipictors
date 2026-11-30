import { useLingui } from "@lingui/react/macro"
import { useLocale } from "~/hooks/use-locale"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import { toApproxUsdText } from "~/utils/to-approx-usd-text"

type Props = {
  /** 未ログインの人には、対象（はじめての方）を添える */
  isGuest?: boolean
  className?: string
}

/**
 * 無料お試しの条件。お試しのボタンの近くに必ず置く（読める大きさと濃さで）
 */
export function TrialTerms(props: Props) {
  const { t: tl } = useLingui()
  const locale = useLocale()
  /** 英語などで添えるドルの目安（日本語では出さない） */
  const usd = locale === DEFAULT_LOCALE ? "" : toApproxUsdText(480, locale)

  return (
    <p
      className={cn(
        "text-foreground/80 text-xs leading-relaxed",
        props.className,
      )}
    >
      {props.isGuest && tl`はじめてプランに入る方が対象です。`}
      {tl`7日間無料、その後 ¥480/月（税込）${usd}で自動更新。お試し中に解約すれば料金はかかりません。カードの登録が必要です。`}
    </p>
  )
}
