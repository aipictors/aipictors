import { msg } from "@lingui/core/macro"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import { useLingui } from "@lingui/react/macro"
import type { MetaFunction } from "@remix-run/cloudflare"
import { Link } from "~/lib/app/locale-router"
import { Loader2Icon } from "lucide-react"
import { useContext, useEffect, useState } from "react"
import {
  MarketLayout,
  toMarketLoginUrl,
} from "~/components/market/market-layout"
import { marketMeta } from "~/components/market/market-meta"
import {
  MarketRatingBadge,
  MarketUserAvatar,
} from "~/components/market/market-product-card"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import {
  type MarketProduct,
  type MarketUsers,
  formatMarketDate,
  marketGet,
} from "~/lib/market/market-api"
import { toResizedImageUrl } from "~/utils/resized-image-url"

export const meta: MetaFunction = (props) =>
  marketMeta({
    lang: props.params.lang,
    title: getLinguiI18nForLang(props.params.lang)._(
      msg({ message: "購入した商品", context: "meta" }),
    ),
    noindex: true,
  })

type Purchases = {
  items: Array<{
    purchaseId: string
    purchasedAt: number
    paidCoins: number
    product: MarketProduct
  }>
  users: MarketUsers
}

/** 購入した商品（ここから商品ページを開いてダウンロードする） */
export default function MarketPurchasesPage() {
  const { t } = useLingui()
  const auth = useContext(AuthContext)
  const [data, setData] = useState<Purchases | null>(null)

  useEffect(() => {
    if (!auth.isLoggedIn) return
    marketGet<Purchases>({ op: "purchases" })
      .then(setData)
      .catch(() => setData({ items: [], users: {} }))
  }, [auth.isLoggedIn])

  if (auth.isNotLoggedIn) {
    return (
      <MarketLayout>
        <div className="py-16 text-center">
          <Button asChild>
            <a href={toMarketLoginUrl("/purchases")}>{t`ログイン`}</a>
          </Button>
        </div>
      </MarketLayout>
    )
  }

  return (
    <MarketLayout>
      <h1 className="mb-4 font-bold text-xl">{t`購入した商品`}</h1>
      {!data ? (
        <Loader2Icon className="mx-auto my-10 size-6 animate-spin" />
      ) : data.items.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-muted-foreground">{t`まだ購入した商品はありません`}</p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/">{t`商品をさがす`}</Link>
          </Button>
        </div>
      ) : (
        <ul className="divide-y">
          {data.items.map(({ purchaseId, purchasedAt, paidCoins, product }) => {
            const user = data.users[product.userId]
            return (
              <li key={purchaseId}>
                <Link
                  to={
                    (product.workCount ?? 0) > 0
                      ? `/products/${product.id}/view`
                      : `/products/${product.id}`
                  }
                  className="flex items-center gap-3 py-3 hover:bg-muted/40"
                >
                  <div className="size-16 shrink-0 overflow-hidden rounded-md bg-muted">
                    {product.coverUrl && (
                      <img
                        src={
                          toResizedImageUrl(product.coverUrl, 160) ??
                          product.coverUrl
                        }
                        alt=""
                        className="size-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <MarketRatingBadge rating={product.rating} />
                    <p className="truncate font-bold text-sm">
                      {product.title}
                    </p>
                    <p className="flex items-center gap-1 text-muted-foreground text-xs">
                      <MarketUserAvatar user={user} size={16} />
                      {user?.name ?? ""}・{formatMarketDate(purchasedAt)}・
                      {paidCoins.toLocaleString()} {t`コイン`}
                    </p>
                  </div>
                  <span className="shrink-0 text-primary text-sm">
                    {(product.workCount ?? 0) > 0 ? t`作品を見る` : t`ダウンロード`}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </MarketLayout>
  )
}
