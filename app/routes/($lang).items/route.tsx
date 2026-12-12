import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { useLocation } from "@remix-run/react"
import { getPathLocale } from "~/utils/locale-path"
import {
  marketBreadcrumbJsonLd,
  marketCollectionJsonLd,
} from "~/components/market/market-jsonld"
import { msg } from "@lingui/core/macro"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import { useLingui } from "@lingui/react/macro"
import {
  json,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData, useSearchParams } from "@remix-run/react"
import { Link } from "~/lib/app/locale-router"
import {
  SearchIcon,
  SearchXIcon,
  SlidersHorizontalIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useState } from "react"
import { MARKET_CATEGORY_ICONS } from "~/components/market/market-home-page"
import { MarketLayout } from "~/components/market/market-layout"
import { marketMeta } from "~/components/market/market-meta"
import {
  isVisibleInMode,
  useMarketRatingMode,
  writeMarketRatingMode,
} from "~/components/market/market-mode"
import { MarketProductGrid } from "~/components/market/market-product-card"
import { Button } from "~/components/ui/button"
import { Skeleton } from "~/components/ui/skeleton"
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
const SORTS = ["new", "popular", "recommended", "cheap", "expensive"] as const

/** 価格帯（コイン）。[下限, 上限]、null はなし */
const PRICE_RANGES: Array<[number | null, number | null]> = [
  [null, 100],
  [101, 500],
  [501, 1000],
  [1001, 3000],
  [3001, null],
]

const FILTER_KEYS = ["sort", "category", "tag", "q", "minPrice", "maxPrice"]

const toQuery = (params: URLSearchParams, rating: string, offset = 0) => {
  const query = new URLSearchParams()
  for (const key of FILTER_KEYS) {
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
  const [data, tags] = await Promise.all([
    fetchMarketInternal<ListData>(
      props.context,
      `/products?${toQuery(url.searchParams, "all").toString()}`,
    ),
    fetchMarketInternal<{ tags: Array<{ tag: string; count: number }> }>(
      props.context,
      "/tags?rating=all&limit=20",
    ),
  ])
  return json(
    { data, tags: tags?.tags ?? [] },
    { headers: { "Cache-Control": "private, no-store" } },
  )
}

export const meta: MetaFunction<typeof loader> = (props) => {
  const i18n = getLinguiI18nForLang(props.params.lang)
  const params = new URLSearchParams(props.location.search)
  const tag = params.get("tag")
  const q = params.get("q")
  const category = params.get("category") as MarketCategory | null
  const categoryLabel =
    category && MARKET_CATEGORY_LABELS[category]
      ? i18n._(MARKET_CATEGORY_LABELS[category])
      : null
  const title = tag
    ? i18n._({
        ...msg({ message: "#{tag} の作品・画像集", context: "meta" }),
        values: { tag },
      })
    : categoryLabel
      ? i18n._({
          ...msg({ message: "AI{category}の販売・購入", context: "meta" }),
          values: { category: categoryLabel },
        })
      : i18n._(msg({ message: "すべての商品", context: "meta" }))
  const description = tag
    ? i18n._({
        ...msg({
          message:
            "タグ「{tag}」の AI イラスト・画像集・壁紙を Aipictors マーケットで。プレミアムコインで購入して、高画質のファイルをダウンロードできます。",
          context: "meta",
        }),
        values: { tag },
      })
    : categoryLabel
      ? i18n._({
          ...msg({
            message:
              "AIで作った{category}を Aipictors マーケットで販売・購入。クリエイターの作品をプレミアムコインで買って、高画質のファイルをダウンロードできます。",
            context: "meta",
          }),
          values: { category: categoryLabel },
        })
      : undefined
  // キーワード検索・並び替え・価格だけが違う一覧は検索に載せない（canonical もカテゴリ・タグだけ残す）
  const noindex =
    Boolean(q) ||
    params.has("sort") ||
    params.has("minPrice") ||
    params.has("maxPrice") ||
    (props.data?.data?.products.length ?? 0) === 0
  return marketMeta({ lang: props.params.lang, title, description, noindex })
}

/** 商品の一覧（キーワード・カテゴリ・タグ・並び替え・価格帯・年齢区分） */
export default function MarketItemsPage() {
  const { t, i18n } = useLingui()
  const location = useLocation()
  const loaderData = useLoaderData<typeof loader>()
  const initial = loaderData.data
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
  const q = searchParams.get("q") ?? ""
  const minPrice = searchParams.get("minPrice")
  const maxPrice = searchParams.get("maxPrice")
  const [keyword, setKeyword] = useState(q)
  const [customMin, setCustomMin] = useState(minPrice ?? "")
  const [customMax, setCustomMax] = useState(maxPrice ?? "")
  // スマホでは並び替え・絞り込みを畳んでおく（商品を先に見せる）
  const [filtersOpen, setFiltersOpen] = useState(false)
  const key = searchParams.toString()

  useEffect(() => setKeyword(q), [q])
  useEffect(() => {
    setCustomMin(minPrice ?? "")
    setCustomMax(maxPrice ?? "")
  }, [minPrice, maxPrice])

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

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams)
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    setSearchParams(next, { preventScrollReset: true })
  }

  const sortLabels: Record<(typeof SORTS)[number], string> = {
    new: t`新着順`,
    popular: t`人気順`,
    recommended: t`おすすめ順`,
    cheap: t`価格の安い順`,
    expensive: t`価格の高い順`,
  }

  const priceLabel = (min: number | null, max: number | null) =>
    min === null
      ? t`〜${(max ?? 0).toLocaleString()}`
      : max === null
        ? t`${min.toLocaleString()}〜`
        : t`${min.toLocaleString()}〜${max.toLocaleString()}`

  const visible = data.products.filter((p) => isVisibleInMode(p.rating, mode))
  const heading = tag
    ? `#${tag}`
    : q
      ? t`「${q}」の検索結果`
      : category
        ? i18n._(MARKET_CATEGORY_LABELS[category as MarketCategory])
        : t`すべての商品`

  // いま効いている条件（はずすボタン付きで並べる）
  const active: Array<{ label: string; clear: Record<string, null> }> = []
  if (q) active.push({ label: `「${q}」`, clear: { q: null } })
  if (tag) active.push({ label: `#${tag}`, clear: { tag: null } })
  if (category) {
    active.push({
      label: i18n._(MARKET_CATEGORY_LABELS[category as MarketCategory]),
      clear: { category: null },
    })
  }
  if (minPrice || maxPrice) {
    active.push({
      label: `${priceLabel(
        minPrice ? Number(minPrice) : null,
        maxPrice ? Number(maxPrice) : null,
      )} ${t`コイン`}`,
      clear: { minPrice: null, maxPrice: null },
    })
  }

  const chip = (selected: boolean) =>
    cn(
      "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors",
      selected
        ? "border-foreground bg-foreground font-bold text-background"
        : "hover:bg-muted",
    )

  const locale = getPathLocale(location.pathname)
  const listPath = `/items${tag ? `?tag=${encodeURIComponent(tag)}` : category ? `?category=${category}` : ""}`
  return (
    <MarketLayout>
      <AppJsonLdScript
        jsonLd={[
          marketCollectionJsonLd(locale, {
            name: heading,
            path: listPath,
            products: visible,
          }),
          marketBreadcrumbJsonLd(locale, i18n, [
            { name: t`すべての商品`, path: "/items" },
            ...(tag || category ? [{ name: heading, path: listPath }] : []),
          ]),
        ]}
      />
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-bold text-xl md:text-2xl">{heading}</h1>
          <form
            role="search"
            className="relative w-full sm:w-72"
            onSubmit={(event) => {
              event.preventDefault()
              update({ q: keyword.trim() || null })
            }}
          >
            <SearchIcon className="-translate-y-1/2 absolute top-1/2 left-3 size-4 text-muted-foreground" />
            <input
              type="search"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder={t`キーワード・タグで探す`}
              aria-label={t`キーワード`}
              className="h-10 w-full rounded-full border bg-background pr-3 pl-9 text-sm outline-none focus:border-primary"
            />
          </form>
        </div>

        {/* カテゴリ */}
        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          <button
            type="button"
            className={chip(category === "")}
            onClick={() => update({ category: null })}
          >
            {t`すべて`}
          </button>
          {(Object.keys(MARKET_CATEGORY_LABELS) as MarketCategory[]).map(
            (value) => {
              const Icon = MARKET_CATEGORY_ICONS[value]
              return (
                <button
                  key={value}
                  type="button"
                  className={chip(category === value)}
                  onClick={() =>
                    update({ category: category === value ? null : value })
                  }
                >
                  <Icon className="size-4" />
                  {i18n._(MARKET_CATEGORY_LABELS[value])}
                </button>
              )
            },
          )}
        </div>

        <button
          type="button"
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((value) => !value)}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 font-bold text-sm md:hidden"
        >
          <SlidersHorizontalIcon className="size-4" />
          {t`並び替え・絞り込み`}
          <span className="font-normal text-muted-foreground text-xs">
            {sortLabels[sort as (typeof SORTS)[number]] ?? ""}
            {minPrice || maxPrice ? t`・価格` : ""}
            {mode === "safe" ? t`・全年齢のみ` : ""}
          </span>
        </button>

        {/* 並び替え・価格帯・年齢区分 */}
        <div
          className={cn(
            "flex-col gap-3 rounded-xl border bg-muted/30 p-3 md:flex md:flex-row md:flex-wrap md:items-center md:gap-x-6",
            filtersOpen ? "flex" : "hidden",
          )}
        >
          <label className="flex items-center gap-2 text-sm">
            <span className="shrink-0 text-muted-foreground">{t`並び替え`}</span>
            <select
              value={sort}
              onChange={(event) =>
                update({
                  sort:
                    event.target.value === "new" ? null : event.target.value,
                })
              }
              className="h-9 rounded-md border bg-background px-2 text-sm"
            >
              {SORTS.map((value) => (
                <option key={value} value={value}>
                  {sortLabels[value]}
                </option>
              ))}
            </select>
          </label>

          <div className="flex min-w-0 items-center gap-2 text-sm">
            <span className="shrink-0 text-muted-foreground">{t`価格`}</span>
            <div className="-mr-3 flex gap-1.5 overflow-x-auto pr-3 [scrollbar-width:none] md:mr-0 md:flex-wrap md:pr-0">
              {PRICE_RANGES.map(([min, max]) => {
                const selected =
                  (minPrice ?? "") === (min === null ? "" : String(min)) &&
                  (maxPrice ?? "") === (max === null ? "" : String(max))
                return (
                  <button
                    key={`${min}-${max}`}
                    type="button"
                    className={cn(chip(selected), "h-8 px-2.5 text-xs")}
                    onClick={() =>
                      selected
                        ? update({ minPrice: null, maxPrice: null })
                        : update({
                            minPrice: min === null ? null : String(min),
                            maxPrice: max === null ? null : String(max),
                          })
                    }
                  >
                    {priceLabel(min, max)}
                  </button>
                )
              })}
            </div>
          </div>

          <form
            className="flex items-center gap-1.5 text-sm"
            onSubmit={(event) => {
              event.preventDefault()
              update({
                minPrice: customMin.trim() || null,
                maxPrice: customMax.trim() || null,
              })
            }}
          >
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={customMin}
              onChange={(event) => setCustomMin(event.target.value)}
              placeholder={t`下限`}
              aria-label={t`価格の下限`}
              className="h-9 w-20 rounded-md border bg-background px-2 text-sm"
            />
            <span className="text-muted-foreground">〜</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={customMax}
              onChange={(event) => setCustomMax(event.target.value)}
              placeholder={t`上限`}
              aria-label={t`価格の上限`}
              className="h-9 w-20 rounded-md border bg-background px-2 text-sm"
            />
            <Button type="submit" size="sm" variant="outline" className="h-9">
              {t`適用`}
            </Button>
          </form>

          <div
            className="flex items-center gap-2 text-sm md:ml-auto"
            role="group"
            aria-label={t`年齢区分`}
          >
            <span className="shrink-0 text-muted-foreground">{t`表示`}</span>
            {(
              [
                ["all", t`すべて`],
                ["safe", t`全年齢のみ`],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                className={cn(chip(mode === value), "h-8 px-2.5 text-xs")}
                onClick={() => writeMarketRatingMode(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* タグ */}
        {loaderData.tags.length > 0 && (
          <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {loaderData.tags.map((item) => (
              <button
                key={item.tag}
                type="button"
                onClick={() =>
                  update({ tag: tag === item.tag ? null : item.tag })
                }
                className={cn(
                  "inline-flex h-7 shrink-0 items-center rounded-full px-3 text-xs transition-colors",
                  tag === item.tag
                    ? "bg-primary font-bold text-primary-foreground"
                    : "bg-muted hover:bg-muted-foreground/15",
                )}
              >
                #{item.tag}
              </button>
            ))}
          </div>
        )}

        {active.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {active.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => update(item.clear)}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-primary/10 pr-2 pl-3 font-bold text-primary transition-colors hover:bg-primary/20"
                aria-label={t`${item.label} をはずす`}
              >
                {item.label}
                <XIcon className="size-3.5" />
              </button>
            ))}
            <Link
              to="/items"
              className="inline-flex min-h-8 items-center px-1 text-muted-foreground text-xs underline-offset-2 hover:underline"
            >
              {t`条件をすべてはずす`}
            </Link>
          </div>
        )}

        {loading && visible.length === 0 ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:gap-x-4 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 10 }, (_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 読み込み中の枠
              <div key={index} className="space-y-2">
                <Skeleton className="aspect-square w-full rounded-xl" />
                <Skeleton className="h-3.5 w-4/5" />
                <Skeleton className="h-3 w-2/5" />
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-4 py-14 text-center">
            <SearchXIcon className="size-8 text-muted-foreground" />
            <p className="font-bold">
              {active.length > 0
                ? t`条件に合う商品が見つかりませんでした`
                : t`まだ商品がありません`}
            </p>
            <p className="text-muted-foreground text-sm">
              {active.length > 0
                ? t`条件をゆるめるか、別のキーワードで探してみてください`
                : t`最初の出品者になりませんか？`}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {active.length > 0 && (
                <Button asChild variant="outline" className="rounded-full">
                  <Link to="/items">{t`条件をすべてはずす`}</Link>
                </Button>
              )}
              <Button asChild className="rounded-full">
                <Link to="/sell">{t`出品する`}</Link>
              </Button>
            </div>
          </div>
        ) : (
          <MarketProductGrid
            products={visible}
            users={data.users}
            priorityCount={5}
            className={cn(loading && "opacity-60 transition-opacity")}
          />
        )}

        {hasMore && (
          <div className="pt-2 text-center">
            <Button
              variant="outline"
              className="rounded-full px-8"
              onClick={loadMore}
              disabled={loading}
            >
              {t`もっと見る`}
            </Button>
          </div>
        )}
      </div>
    </MarketLayout>
  )
}
