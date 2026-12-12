import { msg } from "@lingui/core/macro"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import { useLingui } from "@lingui/react/macro"
import type { MetaFunction } from "@remix-run/cloudflare"
import { Link } from "~/lib/app/locale-router"
import { HeartIcon } from "lucide-react"
import { useContext, useEffect, useState } from "react"
import {
  MarketLayout,
  toMarketLoginUrl,
} from "~/components/market/market-layout"
import { marketMeta } from "~/components/market/market-meta"
import {
  isVisibleInMode,
  useMarketRatingMode,
} from "~/components/market/market-mode"
import {
  MarketProductGrid,
  MarketProductGridSkeleton,
} from "~/components/market/market-product-card"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import {
  type MarketProduct,
  type MarketUsers,
  marketGet,
} from "~/lib/market/market-api"

export const meta: MetaFunction = (props) =>
  marketMeta({
    lang: props.params.lang,
    title: getLinguiI18nForLang(props.params.lang)._(
      msg({ message: "お気に入り", context: "meta" }),
    ),
    noindex: true,
  })

type Favorites = { products: MarketProduct[]; users: MarketUsers }

/** お気に入りにした商品（販売中のものだけ、新しく入れた順） */
export default function MarketFavoritesPage() {
  const { t } = useLingui()
  const auth = useContext(AuthContext)
  const mode = useMarketRatingMode()
  const [data, setData] = useState<Favorites | null>(null)

  useEffect(() => {
    if (!auth.isLoggedIn) return
    marketGet<Favorites>({ op: "favorites" })
      .then(setData)
      .catch(() => setData({ products: [], users: {} }))
  }, [auth.isLoggedIn])

  if (auth.isNotLoggedIn) {
    return (
      <MarketLayout>
        <div className="py-16 text-center">
          <Button asChild>
            <a href={toMarketLoginUrl("/favorites")}>{t`ログイン`}</a>
          </Button>
        </div>
      </MarketLayout>
    )
  }

  const products = (data?.products ?? []).filter((p) =>
    isVisibleInMode(p.rating, mode),
  )
  return (
    <MarketLayout>
      <h1 className="mb-5 font-bold text-xl">{t`お気に入り`}</h1>
      {!data ? (
        <MarketProductGridSkeleton count={5} />
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <HeartIcon className="size-8 text-muted-foreground" />
          <p className="text-muted-foreground text-sm">
            {t`気になる商品は、商品ページの「お気に入り」でここに集められます`}
          </p>
          <Button asChild variant="outline" className="rounded-full">
            <Link to="/items">{t`商品をさがす`}</Link>
          </Button>
        </div>
      ) : (
        <MarketProductGrid products={products} users={data.users} />
      )}
    </MarketLayout>
  )
}
