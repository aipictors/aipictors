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
  UserCheckIcon,
  SlidersHorizontalIcon,
  XIcon,
} from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { MarketCategoryNav } from "~/components/market/market-category-nav"
import {
  MarketPopularTags,
  MarketSellCta,
  MarketSidebarHeading,
} from "~/components/market/market-sidebar"
import {
  MarketLayout,
  toMarketLoginUrl,
} from "~/components/market/market-layout"
import { marketMeta } from "~/components/market/market-meta"
import {
  isVisibleInMode,
  useMarketRatingMode,
  writeMarketRatingMode,
} from "~/components/market/market-mode"
import {
  MarketGroupedProductGrid,
  MarketProductGridSkeleton,
} from "~/components/market/market-product-card"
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

const PAGE_SIZE = 48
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

/** ?following=1 はフォロー中のクリエイターの商品だけ（ログインが要るので、ブラウザで読む） */
const isFollowingList = (params: URLSearchParams) =>
  params.get("following") === "1"

/** ページ（?p=2 など。1 から） */
const pageOf = (params: URLSearchParams) =>
  Math.min(200, Math.max(1, Math.floor(Number(params.get("p") ?? 1)) || 1))

const toQuery = (
  params: URLSearchParams,
  rating: string,
  offset = (pageOf(params) - 1) * PAGE_SIZE,
) => {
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
    isFollowingList(url.searchParams)
      ? Promise.resolve(null)
      : fetchMarketInternal<ListData>(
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
    params.get("following") === "1" ||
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
  const auth = useContext(AuthContext)
  const following = isFollowingList(searchParams)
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
  const page = pageOf(searchParams)
  const pageHref = (target: number) => {
    const next = new URLSearchParams(searchParams)
    if (target <= 1) next.delete("p")
    else next.set("p", String(target))
    const query = next.toString()
    return `/items${query ? `?${query}` : ""}`
  }

  useEffect(() => setKeyword(q), [q])
  useEffect(() => {
    setCustomMin(minPrice ?? "")
    setCustomMax(maxPrice ?? "")
  }, [minPrice, maxPrice])

  useEffect(() => {
    if (mode === "all" && initial && !following) {
      setData(initial)
      setHasMore(initial.products.length >= PAGE_SIZE)
      return
    }
    if (following && !auth.isLoggedIn) {
      setData({ products: [], users: {} })
      setHasMore(false)
      return
    }
    let canceled = false
    setLoading(true)
    const query = Object.fromEntries(toQuery(searchParams, mode))
    marketGet<ListData>(
      following
        ? {
            op: "following",
            sort: query.sort ?? "",
            rating: query.rating,
            limit: query.limit,
            offset: query.offset,
          }
        : { op: "products", ...query },
    )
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
  }, [key, mode, initial, following, auth.isLoggedIn])

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams)
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    // 条件を変えたら 1 ページ目へ
    if (!("p" in changes)) next.delete("p")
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
  const heading = following
    ? t`フォロー中のクリエイター`
    : tag
      ? `#${tag}`
      : q
        ? t`「${q}」の検索結果`
        : category
          ? i18n._(MARKET_CATEGORY_LABELS[category as MarketCategory])
          : t`すべての商品`

  // いま効いている条件（はずすボタン付きで並べる）
  const active: Array<{
    label: string
    clear: Record<string, null>
    isCategory?: boolean
  }> = []
  if (q) active.push({ label: `「${q}」`, clear: { q: null } })
  if (tag) active.push({ label: `#${tag}`, clear: { tag: null } })
  if (category) {
    active.push({
      label: i18n._(MARKET_CATEGORY_LABELS[category as MarketCategory]),
      clear: { category: null },
      isCategory: true,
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

  // 絞り込み（PC は右の枠、スマホは「絞り込み」で開く）
  const filterBlocks = (
    <>
      <form
        role="search"
        className="relative"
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

      <div>
        <MarketSidebarHeading>{t`価格`}</MarketSidebarHeading>
        <div className="flex flex-wrap gap-1.5">
          {PRICE_RANGES.map(([min, max]) => {
            const selected =
              (minPrice ?? "") === (min === null ? "" : String(min)) &&
              (maxPrice ?? "") === (max === null ? "" : String(max))
            return (
              <button
                key={`${min}-${max}`}
                type="button"
                aria-pressed={selected}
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
        <form
          className="mt-2 flex items-center gap-1.5 text-sm"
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
            className="h-9 w-full min-w-0 rounded-md border bg-background px-2 text-sm"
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
            className="h-9 w-full min-w-0 rounded-md border bg-background px-2 text-sm"
          />
          <Button type="submit" size="sm" variant="outline" className="h-9">
            {t`適用`}
          </Button>
        </form>
      </div>

      <div role="group" aria-label={t`年齢区分`}>
        <MarketSidebarHeading>{t`表示`}</MarketSidebarHeading>
        <div className="flex gap-1.5">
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
              className={cn(chip(mode === value), "h-8 px-3 text-xs")}
              onClick={() => writeMarketRatingMode(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <MarketPopularTags
        tags={loaderData.tags}
        selected={tag}
        onSelect={(value) => update({ tag: value })}
      />
    </>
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
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_248px]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
            <h1 className="font-bold text-xl md:text-2xl">{heading}</h1>
            {!loading && (
              <p className="text-muted-foreground text-xs">
                {hasMore || page > 1
                  ? t`${page}ページ目`
                  : t`${visible.length.toLocaleString()}件`}
              </p>
            )}
          </div>

          {/* カテゴリ（ちちぷいの一覧のような下線のタブ） */}
          <MarketCategoryNav
            variant="tabs"
            selected={
              category in MARKET_CATEGORY_LABELS
                ? (category as MarketCategory)
                : ""
            }
            onSelect={(value) => update({ category: value || null })}
          />

          <div className="flex flex-wrap items-center gap-2">
            {
              <button
                type="button"
                aria-pressed={following}
                onClick={() =>
                  update({
                    following: following ? null : "1",
                    category: null,
                    tag: null,
                    q: null,
                    minPrice: null,
                    maxPrice: null,
                  })
                }
                className={cn(chip(following), "font-bold")}
              >
                <UserCheckIcon className="size-4" />
                {t`フォロー中`}
              </button>
            }
            {active
              .filter((item) => !item.isCategory)
              .map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => update(item.clear)}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-primary/10 pr-2 pl-3 font-bold text-primary text-sm transition-colors hover:bg-primary/20"
                  aria-label={t`${item.label} をはずす`}
                >
                  {item.label}
                  <XIcon className="size-3.5" />
                </button>
              ))}
            <button
              type="button"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((value) => !value)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 font-bold text-sm lg:hidden"
            >
              <SlidersHorizontalIcon className="size-4" />
              {t`絞り込み`}
            </button>
            <label className="ml-auto flex items-center gap-2 text-sm">
              <span className="sr-only">{t`並び替え`}</span>
              <select
                value={sort}
                onChange={(event) =>
                  update({
                    sort:
                      event.target.value === "new" ? null : event.target.value,
                  })
                }
                className="h-8 rounded-md border bg-background px-2 text-sm"
              >
                {SORTS.map((value) => (
                  <option key={value} value={value}>
                    {sortLabels[value]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* スマホ: 絞り込み（右の枠と同じ中身） */}
          {filtersOpen && (
            <div className="space-y-5 rounded-xl border bg-muted/30 p-4 lg:hidden">
              {filterBlocks}
            </div>
          )}

          {loading && visible.length === 0 ? (
            <MarketProductGridSkeleton />
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-4 py-14 text-center">
              <SearchXIcon className="size-8 text-muted-foreground" />
              <p className="font-bold">
                {following
                  ? auth.isLoggedIn
                    ? t`フォロー中のクリエイターの商品はまだありません`
                    : t`ログインすると、フォロー中のクリエイターの商品が見られます`
                  : active.length > 0
                    ? t`条件に合う商品が見つかりませんでした`
                    : t`まだ商品がありません`}
              </p>
              <p className="text-muted-foreground text-sm">
                {following
                  ? t`Aipictors でフォローしたクリエイターが出品すると、ここに並びます`
                  : active.length > 0
                    ? t`条件をゆるめるか、別のキーワードで探してみてください`
                    : t`最初の出品者になりませんか？`}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {(active.length > 0 || following) && (
                  <Button asChild variant="outline" className="rounded-full">
                    <Link to="/items">{t`条件をすべてはずす`}</Link>
                  </Button>
                )}
                {following && !auth.isLoggedIn ? (
                  <Button asChild className="rounded-full">
                    <a href={toMarketLoginUrl(`/items?following=1`)}>
                      {t`ログイン`}
                    </a>
                  </Button>
                ) : (
                  <Button asChild className="rounded-full">
                    <Link to="/sell">{t`出品する`}</Link>
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <MarketGroupedProductGrid
              key={key}
              products={visible}
              users={data.users}
              perSeller={2}
              priorityCount={4}
              className={cn(loading && "opacity-60 transition-opacity")}
            />
          )}

          {/* ページ送り（ちちぷいのように番号と「次へ」） */}
          {(page > 1 || hasMore) && (
            <nav
              aria-label={t`ページ`}
              className="flex items-center justify-center gap-1.5 pt-4"
            >
              {page > 1 && (
                <Link
                  to={pageHref(page - 1)}
                  className="inline-flex h-10 items-center rounded-full border px-4 text-sm transition-colors hover:bg-muted"
                >
                  {t`前へ`}
                </Link>
              )}
              {Array.from(
                { length: Math.min(page, 3) },
                (_, index) => page - Math.min(page, 3) + 1 + index,
              ).map((number) => (
                <Link
                  key={number}
                  to={pageHref(number)}
                  aria-current={number === page ? "page" : undefined}
                  className={cn(
                    "inline-flex size-10 items-center justify-center rounded-full text-sm tabular-nums transition-colors",
                    number === page
                      ? "bg-foreground font-bold text-background"
                      : "border hover:bg-muted",
                  )}
                >
                  {number}
                </Link>
              ))}
              {hasMore && (
                <Link
                  to={pageHref(page + 1)}
                  className="inline-flex h-10 items-center rounded-full border px-4 font-bold text-sm transition-colors hover:bg-muted"
                >
                  {t`次へ`}
                </Link>
              )}
            </nav>
          )}
        </div>

        <aside className="hidden space-y-6 lg:sticky lg:top-20 lg:block lg:self-start">
          {filterBlocks}
          <MarketSellCta />
        </aside>
      </div>
    </MarketLayout>
  )
}
