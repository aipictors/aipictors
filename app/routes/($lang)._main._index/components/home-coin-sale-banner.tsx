import { useLingui } from "@lingui/react/macro"
import { ChevronRightIcon, XIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { Link } from "~/lib/app/locale-router"
import { COIN_SALE, isCoinSaleActive } from "~/lib/premium-coins"
import { trackGrowthEvent } from "~/utils/track-growth-event"

const dismissKey = "home-coin-sale-dismissed"

/**
 * トップの期間限定コインセールのお知らせ（絵つきの細い帯。スマホ 64px・PC 72px）。
 * 絵には文字を入れず、文字は画面の言語で出す（どの言語のページでも同じ絵を使える）
 */
export function HomeCoinSaleBanner() {
  const { t, i18n } = useLingui()
  const [isHidden, setIsHidden] = useState(false)

  useEffect(() => {
    if (localStorage.getItem(dismissKey) === COIN_SALE.id) setIsHidden(true)
  }, [])

  if (isHidden || !isCoinSaleActive()) return null

  const maxPercent = Math.round(
    (COIN_SALE.rate + COIN_SALE.memberExtraRate) * 100,
  )
  const memberPercent = Math.round(COIN_SALE.memberExtraRate * 100)

  return (
    <div className="relative">
      <Link
        to={COIN_SALE.path}
        onClick={() => trackGrowthEvent("coin_sale_click", "home_banner")}
        className="flex h-16 items-center overflow-hidden rounded-2xl bg-linear-to-r from-[#a3122a] via-[#c41f2a] to-[#e2362b] pr-9 transition-transform active:scale-[0.99] motion-reduce:transition-none md:h-[72px]"
      >
        <span
          className="relative h-full shrink-0 overflow-hidden"
          style={{ aspectRatio: "600 / 360" }}
        >
          <img
            src="/images/events/coin-sale/art.sm.webp"
            srcSet="/images/events/coin-sale/art.sm.webp 300w, /images/events/coin-sale/art.webp 600w"
            sizes="120px"
            alt=""
            width={300}
            height={180}
            decoding="async"
            className="h-full w-auto max-w-none"
          />
          <span className="absolute inset-y-0 right-0 w-1/3 bg-linear-to-r from-transparent to-[#a3122a]" />
        </span>
        {/* スマホでは短い文だけ（どの言語でも 1 行に収まるように） */}
        <span className="flex min-w-0 flex-1 flex-col justify-center pl-2 text-white">
          <span className="truncate font-bold text-[11px] text-white/90 md:text-xs">
            {i18n._(COIN_SALE.label)}
          </span>
          <span className="truncate font-black text-[#FFE38A] text-lg leading-tight drop-shadow md:text-xl">
            <span className="md:hidden">{t`最大${maxPercent}%OFF`}</span>
            <span className="hidden md:inline">
              {t`プレミアムコインが最大${maxPercent}%OFF`}
            </span>
          </span>
          <span className="truncate text-[11px] text-white/85 md:text-xs">
            {t`プラン加入中はさらに${memberPercent}%OFF`}
            <span className="hidden md:inline">{t`・1月4日まで`}</span>
          </span>
        </span>
        <ChevronRightIcon className="size-4 shrink-0 text-white/80" />
      </Link>
      <button
        type="button"
        onClick={() => {
          localStorage.setItem(dismissKey, COIN_SALE.id)
          setIsHidden(true)
        }}
        aria-label={t`コインセールのお知らせを閉じる`}
        className="absolute top-1 right-1 flex size-7 items-center justify-center rounded-full text-white/70 hover:bg-white/15 hover:text-white"
      >
        <XIcon className="size-3.5" />
      </button>
    </div>
  )
}
