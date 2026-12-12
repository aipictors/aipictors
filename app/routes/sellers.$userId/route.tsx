import { useLingui } from "@lingui/react/macro"
import {
  json,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { useEffect, useState } from "react"
import { MarketLayout } from "~/components/market/market-layout"
import { marketMeta } from "~/components/market/market-meta"
import {
  isVisibleInMode,
  useMarketRatingMode,
} from "~/components/market/market-mode"
import {
  MarketProductGrid,
  MarketUserAvatar,
} from "~/components/market/market-product-card"
import {
  type MarketProduct,
  type MarketUsers,
  marketGet,
} from "~/lib/market/market-api"
import { toWwwUrl } from "~/lib/market/market-host"
import { fetchMarketInternal } from "~/lib/server/market-api.server"

type SellerData = {
  seller: { bio: string; status: string } | null
  products: MarketProduct[]
  users: MarketUsers
}

export async function loader(props: LoaderFunctionArgs) {
  const userId = props.params.userId ?? ""
  if (!/^\d+$/.test(userId)) throw new Response("Not Found", { status: 404 })
  const data = await fetchMarketInternal<SellerData>(
    props.context,
    `/sellers/${userId}?rating=all`,
  )
  return json(
    { userId, data },
    { headers: { "Cache-Control": "private, no-store" } },
  )
}

export const meta: MetaFunction<typeof loader> = (props) => {
  const user = props.data?.data?.users[props.data.userId]
  return marketMeta({
    title: user ? `${user.name}さんのマーケット` : "出品者",
    description: props.data?.data?.seller?.bio,
    path: `/sellers/${props.data?.userId ?? ""}`,
  })
}

/** 出品者のページ（紹介文と販売中の商品） */
export default function MarketSellerPage() {
  const { t } = useLingui()
  const { userId, data: initial } = useLoaderData<typeof loader>()
  const mode = useMarketRatingMode()
  const [data, setData] = useState<SellerData | null>(initial)

  useEffect(() => {
    if (mode === "all") {
      setData(initial)
      return
    }
    marketGet<SellerData>({ op: "seller", userId, rating: mode })
      .then(setData)
      .catch(() => {})
  }, [mode, userId, initial])

  const user = data?.users[userId]
  const products = (data?.products ?? []).filter((p) =>
    isVisibleInMode(p.rating, mode),
  )

  return (
    <MarketLayout>
      <div className="mb-8 flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
        <MarketUserAvatar user={user} size={88} className="border" />
        <div className="min-w-0 space-y-1">
          <h1 className="font-bold text-xl">
            {user ? t`${user.name}さんのマーケット` : t`出品者`}
          </h1>
          {data?.seller?.bio && (
            <p className="whitespace-pre-wrap text-muted-foreground text-sm">
              {data.seller.bio}
            </p>
          )}
          {user && (
            <a
              href={toWwwUrl(`/users/${encodeURIComponent(user.login)}`)}
              className="inline-flex min-h-6 items-center text-primary text-sm hover:underline"
            >
              {t`Aipictors のプロフィールを見る`}
            </a>
          )}
        </div>
      </div>
      {products.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          {t`販売中の商品はありません`}
        </p>
      ) : (
        <MarketProductGrid products={products} users={data?.users ?? {}} />
      )}
    </MarketLayout>
  )
}
