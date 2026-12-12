import { useLingui } from "@lingui/react/macro"
import { ShoppingBagIcon } from "lucide-react"
import { toMarketUrl } from "~/lib/market/market-host"
import { cn } from "~/lib/utils"

/**
 * マーケット（market.aipictors.com）への入口のバナー。ホームの右カラムの広告枠に出す
 */
export function MarketPromoBanner(props: {
  className?: string
  /** R18 のトップから開いたとき（マーケットでも R-18 を見る前提の文言） */
  isSensitive?: boolean
}) {
  const { t } = useLingui()
  return (
    <a
      href={toMarketUrl("/")}
      className={cn(
        "group relative block overflow-hidden rounded-xl bg-gradient-to-br from-indigo-600 via-sky-500 to-emerald-400 p-4 text-white shadow-sm",
        props.className,
      )}
    >
      <div className="-right-6 -top-6 absolute size-28 rounded-full bg-white/15 transition-transform duration-500 group-hover:scale-110" />
      <div className="-bottom-10 -left-6 absolute size-32 rounded-full bg-white/10" />
      <div className="relative space-y-2">
        <p className="flex items-center gap-1.5 font-bold text-xs tracking-wide">
          <ShoppingBagIcon className="size-4" />
          Aipictors {t`マーケット`}
          <span className="rounded bg-white/25 px-1.5 py-0.5 text-[10px]">
            NEW
          </span>
        </p>
        <p className="font-bold text-lg leading-snug">
          {t`AI作品を、`}
          <br />
          {t`コインで売り買い`}
        </p>
        <p className="text-white/90 text-xs leading-relaxed">
          {props.isSensitive
            ? t`R-18 の画像集・マンガも。売上は換金できます`
            : t`画像集・マンガ・壁紙を販売。売上は換金できます`}
        </p>
        <span className="inline-block rounded-full bg-white px-3 py-1 font-bold text-indigo-700 text-xs transition-colors group-hover:bg-indigo-50">
          {t`マーケットを見る`}
        </span>
      </div>
    </a>
  )
}
