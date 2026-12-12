import { useLingui } from "@lingui/react/macro"
import {
  json,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/cloudflare"
import { Link, useLoaderData, useSearchParams } from "@remix-run/react"
import { useEffect, useState } from "react"
import { MarketLayout } from "~/components/market/market-layout"
import { marketMeta } from "~/components/market/market-meta"
import {
  isVisibleInMode,
  useMarketRatingMode,
} from "~/components/market/market-mode"
import { MarketProductGrid } from "~/components/market/market-product-card"
import { Button } from "~/components/ui/button"
import {
  MARKET_CATEGORY_LABELS,
  type MarketCategory,
  type MarketProduct,
  type MarketUsers,
  marketGet,
} from "~/lib/market/market-api"
import { fetchMarketInternal } from "~/lib/server/market-api.server"
import { cn } from "~/lib/utils"

type ListData = { products: MarketProduct[]; users: MarketUsers }

const PAGE_SIZE = 40
const SORTS = ["new", "popular", "recommended", "cheap"] as const

const toQuery = (params: URLSearchParams, rating: string, offset = 0) => {
  const query = new URLSearchParams()
  for (const key of ["sort", "category", "tag", "q"]) {
    const value = params.get(key)
    if (value) query.set(key, value)
  }
  query.set("rating", rating)
  query.set("limit", String(PAGE_SIZE))
  query.set("offset", String(offset))
  return query
}

export async function loader(props: LoaderFunctionArgs) {
  const url = new URL(props.request.url)
  const data = await fetchMarketInternal<ListData>(
    props.context,
    `/products?${toQuery(url.searchParams, "all").toString()}`,
  )
  return json({ data }, { headers: { "Cache-Control": "private, no-store" } })
}

export const meta: MetaFunction = (props) => {
  const params = new URLSearchParams(props.location.search)
  const tag = params.get("tag")
  const q = params.get("q")
  return marketMeta({
    title: tag ? `#${tag} の商品` : q ? `「${q}」の商品` : "商品一覧",
    path: `/items${props.location.search}`,
    noindex: Boolean(q),
  })
}

/** 商品の一覧（並び替え・カテゴリ・タグ・キーワード） */
export default function MarketItemsPage() {
  const { t, i18n } = useLingui()
  const initial = useLoaderData<typeof loader>().data
  const [searchParams, setSearchParams] = useSearchParams()
  const mode = useMarketRatingMode()
  const [data, setData] = useState<ListData>(
    initial ?? { products: [], users: {} },
  )
  const [hasMore, setHasMore] = useState(
    (initial?.products.length ?? 0) >= PAGE_SIZE,
  )
  const [loading, setLoading] = useState(false)
  const sort = searchParams.get("sort") ?? "new"
  const category = searchParams.get("category") ?? ""
  const tag = searchParams.get("tag")
  const q = searchParams.get("q")
  const key = searchParams.toString()

  useEffect(() => {
    if (mode === "all" && initial) {
      setData(initial)
      setHasMore(initial.products.length >= PAGE_SIZE)
      return
    }
    let canceled = false
    setLoading(true)
    marketGet<ListData>({
      op: "products",
      ...Object.fromEntries(toQuery(searchParams, mode)),
    })
      .then((next) => {
        if (canceled) return
        setData(next)
        setHasMore(next.products.length >= PAGE_SIZE)
      })
      .catch(() => {})
      .finally(() => !canceled && setLoading(false))
    return () => {
      canceled = true
    }
  }, [key, mode, initial])

  const loadMore = async () => {
    setLoading(true)
    try {
      const next = await marketGet<ListData>({
        op: "products",
        ...Object.fromEntries(
          toQuery(searchParams, mode, data.products.length),
        ),
      })
      setData((prev) => ({
        products: [...prev.products, ...next.products],
        users: { ...prev.users, ...next.users },
      }))
      setHasMore(next.products.length >= PAGE_SIZE)
    } finally {
      setLoading(false)
    }
  }

  const set = (name: string, value: string | null) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(name, value)
    else next.delete(name)
    setSearchParams(next, { preventScrollReset: true })
  }

  const sortLabels: Record<(typeof SORTS)[number], string> = {
    new: t`新着`,
    popular: t`人気`,
    recommended: t`おすすめ`,
    cheap: t`安い順`,
  }

  const visible = data.products.filter((p) => isVisibleInMode(p.rating, mode))
  const heading = tag ? `#${tag}` : q ? t`「${q}」の検索結果` : t`商品一覧`

  return (
    <MarketLayout>
      <h1 className="mb-4 font-bold text-xl">{heading}</h1>
      <div className="mb-3 flex flex-wrap gap-2">
        {SORTS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => set("sort", value === "new" ? null : value)}
            className={cn(
              "rounded-full border px-3 py-1 text-sm",
              sort === value
                ? "border-foreground bg-foreground text-background"
                : "text-muted-foreground",
            )}
          >
            {sortLabels[value]}
          </button>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => set("category", null)}
          className={cn(
            "rounded-md px-2.5 py-1 text-xs",
            category === "" ? "bg-primary text-primary-foreground" : "bg-muted",
          )}
        >
          {t`すべて`}
        </button>
        {(Object.keys(MARKET_CATEGORY_LABELS) as MarketCategory[]).map(
          (value) => (
            <button
              key={value}
              type="button"
              onClick={() => set("category", value)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs",
                category === value
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted",
              )}
            >
              {i18n._(MARKET_CATEGORY_LABELS[value])}
            </button>
          ),
        )}
        {(tag || q) && (
          <Link to="/items" className="px-2 py-1 text-primary text-xs">
            {t`条件をはずす`}
          </Link>
        )}
      </div>
      {visible.length === 0 && !loading ? (
        <p className="py-16 text-center text-muted-foreground">
          {t`商品が見つかりませんでした`}
        </p>
      ) : (
        <MarketProductGrid
          products={visible}
          users={data.users}
          priorityCount={4}
        />
      )}
      {hasMore && (
        <div className="mt-8 text-center">
          <Button variant="outline" onClick={loadMore} disabled={loading}>
            {t`もっと見る`}
          </Button>
        </div>
      )}
    </MarketLayout>
  )
}
