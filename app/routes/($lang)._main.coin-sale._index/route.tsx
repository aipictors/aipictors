import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import type { HeadersFunction, MetaFunction } from "@remix-run/cloudflare"
import { PremiumCoinIcon } from "~/components/premium-coin-icon"
import { Button } from "~/components/ui/button"
import { config, META } from "~/config"
import { useLocalPrice } from "~/hooks/use-approx-price-text"
import { Link } from "~/lib/app/locale-router"
import { toLocaleFromLang } from "~/lib/i18n/locales"
import {
  COIN_SALE,
  isCoinSaleActive,
  PREMIUM_COIN_PACKAGES,
} from "~/lib/premium-coins"
import { createMeta } from "~/utils/create-meta"

/**
 * 期間限定のコインセールのお知らせ（トップの帯から開く）。
 * SNS のカードの画像は言語ごとに文字を入れたもの（public/images/events/coin-sale/ogp-<言語>.jpg）
 */
export const meta: MetaFunction = (props) => {
  const locale = toLocaleFromLang(props.params.lang)
  return createMeta(
    {
      ...META.PREMIUM_COINS_POLICY,
      title: msg({
        message: "年末年始コインセール：プレミアムコインが最大15%OFF",
        context: "meta",
      }),
      description: msg({
        message:
          "2026年12月19日〜2027年1月4日、プレミアムコインの購入が全パック10%OFF。プラン加入中はさらに5%OFF（合わせて15%OFF）。",
        context: "meta",
      }),
      image: `https://www.aipictors.com/images/events/coin-sale/ogp-${locale}.jpg`,
      isIndex: true,
    },
    undefined,
    props.params.lang,
  )
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

export default function CoinSalePage() {
  const { t, i18n } = useLingui()
  const lp = useLocalPrice()
  const isActive = isCoinSaleActive()
  const salePercent = Math.round(COIN_SALE.rate * 100)
  const memberPercent = Math.round(
    (COIN_SALE.rate + COIN_SALE.memberExtraRate) * 100,
  )
  const extraPercent = Math.round(COIN_SALE.memberExtraRate * 100)
  const packages = Object.values(PREMIUM_COIN_PACKAGES)

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6">
      {/* 絵には文字を入れず、文字は画面の言語で重ねる */}
      <section className="relative overflow-hidden rounded-3xl bg-[#a3122a]">
        <img
          src="/images/events/coin-sale/art.webp"
          alt=""
          width={600}
          height={360}
          className="absolute inset-y-0 right-0 h-full w-auto max-w-none"
        />
        <div className="absolute inset-0 bg-linear-to-r from-[#7a0d22] via-[#a3122a]/85 to-transparent" />
        <div className="relative flex min-h-48 flex-col justify-center gap-2 p-5 text-white md:min-h-60 md:p-8">
          <span className="self-start rounded-full bg-white px-3 py-1 font-extrabold text-[#b3122a] text-xs md:text-sm">
            {i18n._(COIN_SALE.label)}
          </span>
          <h1 className="max-w-[75%] font-black text-2xl text-[#FFE38A] leading-tight drop-shadow sm:max-w-none md:text-5xl">
            {t`プレミアムコインが最大${memberPercent}%OFF`}
          </h1>
          <p className="max-w-[70%] font-bold text-sm drop-shadow md:max-w-[60%] md:text-base">
            {t`全パック${salePercent}%OFF・プラン加入中はさらに${extraPercent}%OFF`}
          </p>
          <p className="font-bold text-white/90 text-xs md:text-sm">
            {t`2026年12月19日〜2027年1月4日 23:59（日本時間）`}
          </p>
        </div>
      </section>

      {!isActive && (
        <p className="rounded-lg border bg-muted/50 px-4 py-3 text-sm">
          {t`このセールは終了しました。ご利用ありがとうございました。`}
        </p>
      )}

      <section className="space-y-3">
        <h2 className="font-bold text-lg">{t`セール中の値段`}</h2>
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm tabular-nums">
            <thead className="bg-muted/50 text-muted-foreground text-xs">
              <tr>
                <th className="px-3 py-2 text-left font-medium">
                  {t`購入する枚数`}
                </th>
                <th className="px-3 py-2 text-right font-medium">
                  {t`セール（${salePercent}%OFF）`}
                </th>
                <th className="px-3 py-2 text-right font-medium">
                  {t`プラン加入中（${memberPercent}%OFF）`}
                </th>
              </tr>
            </thead>
            <tbody>
              {packages.map((pkg) => (
                <tr key={pkg.id} className="border-t">
                  <td className="px-3 py-2.5">
                    <span className="flex flex-wrap items-center gap-x-1.5 font-semibold">
                      <PremiumCoinIcon className="size-4 shrink-0" />
                      {pkg.coins.toLocaleString()}
                      {pkg.bonusCoins > 0 && (
                        <span className="font-normal text-emerald-600 text-xs dark:text-emerald-400">
                          {t`+${pkg.bonusCoins.toLocaleString()} おまけ`}
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold">
                    <span className="block font-normal text-muted-foreground text-xs line-through">
                      <span className="sr-only">
                        {t({ message: "通常", context: "Regular price" })}
                      </span>
                      {lp.price(pkg.priceYen)}
                    </span>
                    {lp.price(
                      Math.floor((pkg.priceYen * (100 - salePercent)) / 100),
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right font-bold text-rose-600 dark:text-rose-400">
                    {lp.price(
                      Math.floor((pkg.priceYen * (100 - memberPercent)) / 100),
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-muted-foreground text-xs leading-5">
          {t`好きな枚数（100枚から）を買うときも同じ割合で値引きします。1,000枚以上の10%おまけ、はじめての購入のおまけ、プラン加入中の20%おまけはそのまま付きます。`}
        </p>
      </section>

      {isActive && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild className="h-11 flex-1 text-base">
            <Link to="/settings/points">{t`コインを購入する`}</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 flex-1 text-base">
            <Link to="/plus">{t`プランを見る（さらに${extraPercent}%OFF）`}</Link>
          </Button>
        </div>
      )}

      <section className="space-y-1.5 text-muted-foreground text-xs leading-5">
        <h2 className="font-semibold text-foreground text-sm">{t`ご注意`}</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t`ウェブ（Stripe）での購入が対象です。`}</li>
          <li>
            {t`値引きは決済画面の金額に反映されます。プラン加入中かどうかは購入のときに判定します。`}
          </li>
          <li>
            {t`購入したプレミアムコインの有効期限（購入から3か月）や返金の扱いは、通常の購入と同じです。`}{" "}
            <Link
              to="/premium-coins/policy"
              className="underline underline-offset-4"
            >
              {t`プレミアムコイン規約・ポリシー`}
            </Link>
          </li>
        </ul>
      </section>
    </div>
  )
}
