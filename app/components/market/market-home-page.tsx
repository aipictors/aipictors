import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { useLocation } from "@remix-run/react"
import { getPathLocale } from "~/utils/locale-path"
import {
  marketCollectionJsonLd,
  marketWebSiteJsonLd,
} from "~/components/market/market-jsonld"
import { useLingui } from "@lingui/react/macro"
import { Link } from "~/lib/app/locale-router"
import {
  BanknoteIcon,
  BookOpenIcon,
  CameraIcon,
  ChevronRightIcon,
  ClapperboardIcon,
  CoinsIcon,
  ImageIcon,
  LayoutGridIcon,
  type LucideIcon,
  MonitorIcon,
  PackageIcon,
  ShoppingBagIcon,
  SparklesIcon,
  StoreIcon,
  TagIcon,
  WandSparklesIcon,
} from "lucide-react"
import { useEffect, useState } from "react"
import { MarketLayout } from "~/components/market/market-layout"
import {
  isVisibleInMode,
  useMarketRatingMode,
} from "~/components/market/market-mode"
import {
  MarketProductGrid,
  MarketSectionHeading,
  MarketUserAvatar,
} from "~/components/market/market-product-card"
import { Skeleton } from "~/components/ui/skeleton"
import {
  MARKET_CATEGORY_LABELS,
  type MarketCategory,
  type MarketHomeData,
  type MarketProduct,
  marketGet,
} from "~/lib/market/market-api"
import { toWwwUrl } from "~/lib/market/market-host"
import { cn } from "~/lib/utils"

const EMPTY: MarketHomeData = {
  recommended: [],
  popular: [],
  latest: [],
  sellers: [],
  tags: [],
  tagSections: [],
  users: {},
}

export const MARKET_CATEGORY_ICONS: Record<MarketCategory, LucideIcon> = {
  ILLUSTRATION: ImageIcon,
  MANGA: BookOpenIcon,
  PHOTO: CameraIcon,
  VIDEO: ClapperboardIcon,
  WALLPAPER: MonitorIcon,
  OTHER: PackageIcon,
}

/**
 * 上の 3 つの案内（販売する・換金・つくる）。低く、アイコンと 2 行だけ。
 * 出品のボタンはヘッダーと下の「出品のしくみ」にあるので、ここは説明の入口にする
 */
function MarketHeroBanners() {
  const { t } = useLingui()
  const items: Array<{
    to: string
    icon: LucideIcon
    title: string
    text: string
    tone: string
  }> = [
    {
      to: "/sell",
      icon: StoreIcon,
      title: t`AI作品を販売しよう`,
      text: t`画像集・マンガ・壁紙を、10コインから`,
      tone: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
    },
    {
      to: "#how-to-sell",
      icon: BanknoteIcon,
      title: t`売上は換金できる`,
      text: t`1コイン0.5円で銀行口座へ`,
      tone: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
    },
    {
      to: toWwwUrl("/generation"),
      icon: WandSparklesIcon,
      title: t`Aipictorsでつくる`,
      text: t`無料で画像生成して、そのまま出品`,
      tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
    },
  ]
  // スマホでは横に送る 1 行にして、商品の一覧が最初の画面に入るようにする
  return (
    <div className="-mx-3 flex snap-x scroll-px-3 gap-3 overflow-x-auto px-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
      {items.map((item) => {
        const className =
          "group flex w-[80%] shrink-0 snap-start items-center gap-3 rounded-xl border bg-card p-3 transition-colors hover:border-foreground/20 hover:bg-muted/40 sm:w-auto"
        const inner = (
          <>
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-lg",
                item.tone,
              )}
            >
              <item.icon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold text-sm leading-tight">
                {item.title}
              </span>
              <span className="mt-0.5 block truncate text-muted-foreground text-xs">
                {item.text}
              </span>
            </span>
            <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </>
        )
        return item.to.startsWith("http") || item.to.startsWith("#") ? (
          <a key={item.title} href={item.to} className={className}>
            {inner}
          </a>
        ) : (
          <Link key={item.title} to={item.to} className={className}>
            {inner}
          </Link>
        )
      })}
    </div>
  )
}

/** カテゴリと人気のタグの入口（商品を探す） */
function MarketBrowseBar(props: { tags: MarketHomeData["tags"] }) {
  const { t, i18n } = useLingui()
  return (
    <div className="space-y-3">
      <div className="-mx-3 flex gap-2 overflow-x-auto px-3 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        <Link
          to="/items"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-bold text-sm transition-colors hover:bg-muted"
        >
          <LayoutGridIcon className="size-4" />
          {t`すべての商品`}
        </Link>
        {(Object.keys(MARKET_CATEGORY_LABELS) as MarketCategory[]).map(
          (value) => {
            const Icon = MARKET_CATEGORY_ICONS[value]
            return (
              <Link
                key={value}
                to={`/items?category=${value}`}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors hover:bg-muted"
              >
                <Icon className="size-4 text-muted-foreground" />
                {i18n._(MARKET_CATEGORY_LABELS[value])}
              </Link>
            )
          },
        )}
      </div>
      {props.tags.length > 0 && (
        <div className="-mx-3 flex items-center gap-2 overflow-x-auto px-3 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          <TagIcon className="size-4 shrink-0 text-muted-foreground" />
          {props.tags.map((tag) => (
            <Link
              key={tag.tag}
              to={`/items?tag=${encodeURIComponent(tag.tag)}`}
              className="inline-flex h-7 shrink-0 items-center rounded-full bg-muted px-3 text-xs transition-colors hover:bg-muted-foreground/15"
            >
              #{tag.tag}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

/** 出品のしくみ（メリット・価格・換金）と、出品のボタン。ここが出品の入口の本体 */
function MarketSellGuide(props: { isEmpty: boolean }) {
  const { t } = useLingui()
  const points: Array<{ icon: LucideIcon; title: string; text: string }> = [
    {
      icon: SparklesIcon,
      title: t`投稿した作品から、すぐ出品`,
      text: t`Aipictors に投稿した作品を選ぶと、画像・タイトル・タグが入ります。販売するのは高画質の元データや差分、まとめた画像集など。`,
    },
    {
      icon: CoinsIcon,
      title: t`価格は10〜50,000コインで自由に`,
      text: t`手数料は売上の10%だけ。300コインの商品なら1件売れるごとに270コインが入ります。R-18 の作品も出品できます。`,
    },
    {
      icon: BanknoteIcon,
      title: t`売上は円で受け取れる`,
      text: t`購入者が買ったコインで払った分は1コイン0.5円で換金。全年齢はクリエイター報酬（Stripe）、R-18 は運営から銀行振込。`,
    },
  ]
  return (
    <section
      id="how-to-sell"
      className="scroll-mt-20 rounded-2xl border bg-muted/30 p-5 md:p-7"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-bold text-primary text-xs">
            {t`クリエイターのみなさんへ`}
          </p>
          <h2 className="mt-1 font-bold text-xl md:text-2xl">
            {props.isEmpty
              ? t`最初の出品者になりませんか？`
              : t`あなたの作品も販売してみませんか？`}
          </h2>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link
            to="/sell"
            className="inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-6 font-bold text-primary-foreground text-sm transition-opacity hover:opacity-90"
          >
            <StoreIcon className="size-4" />
            {t`出品する`}
          </Link>
          <a
            href={toWwwUrl("/market/terms")}
            className="inline-flex h-11 items-center rounded-full border bg-background px-4 text-sm transition-colors hover:bg-muted"
          >
            {t`規約`}
          </a>
        </div>
      </div>
      <ul className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
        {points.map((point) => (
          <li
            key={point.title}
            className="flex gap-3 rounded-xl bg-background p-4"
          >
            <point.icon className="mt-0.5 size-5 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="font-bold text-sm">{point.title}</p>
              <p className="mt-1 text-muted-foreground text-xs leading-relaxed">
                {point.text}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** 商品がまだ無いとき。ダミーの商品は出さず、並ぶ予定の場所を形だけ見せて出品へ誘う */
function MarketEmptyShowcase() {
  const { t } = useLingui()
  return (
    <section className="relative overflow-hidden rounded-2xl border">
      <div
        aria-hidden
        className="grid grid-cols-3 gap-3 p-4 opacity-60 sm:grid-cols-5"
      >
        {Array.from({ length: 10 }, (_, index) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: 形だけの枠
            key={index}
            className={cn("space-y-2", index >= 6 && "hidden sm:block")}
          >
            <div className="aspect-square rounded-xl bg-gradient-to-br from-muted to-muted/40" />
            <div className="h-2.5 w-4/5 rounded bg-muted" />
            <div className="h-2.5 w-2/5 rounded bg-muted" />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-background via-background/85 to-background/30 p-4">
        <div className="max-w-md text-center">
          <ShoppingBagIcon className="mx-auto size-8 text-primary" />
          <p className="mt-2 font-bold text-lg md:text-xl">
            {t`マーケットは、はじまったばかり`}
          </p>
          <p className="mt-1 text-muted-foreground text-sm leading-relaxed">
            {t`ここに並ぶ最初の作品は、あなたの作品かもしれません。投稿した作品から数分で出品できます。`}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link
              to="/sell"
              className="inline-flex h-10 items-center rounded-full bg-primary px-5 font-bold text-primary-foreground text-sm transition-opacity hover:opacity-90"
            >
              {t`出品する`}
            </Link>
            <a
              href="#how-to-sell"
              className="inline-flex h-10 items-center rounded-full border bg-background px-4 text-sm transition-colors hover:bg-muted"
            >
              {t`しくみを見る`}
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

function MarketHomeSkeleton() {
  return (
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
  )
}

/**
 * マーケットのトップ（market.aipictors.com/）。www のトップと同じルートで、ドメインで出し分ける
 */
export function MarketHomePage(props: { initial: MarketHomeData | null }) {
  const { t, i18n } = useLingui()
  const location = useLocation()
  const locale = getPathLocale(location.pathname)
  const mode = useMarketRatingMode()
  const [data, setData] = useState<MarketHomeData>(props.initial ?? EMPTY)
  const [loading, setLoading] = useState(props.initial === null)

  // サーバーは R-18 を含めて描画する。全年齢だけにしている人と、サーバーで読めなかったときは読み直す
  useEffect(() => {
    if (mode === "all" && props.initial !== null) {
      setData(props.initial)
      return
    }
    let canceled = false
    setLoading(true)
    marketGet<MarketHomeData>({ op: "home", rating: mode })
      .then((next) => {
        if (!canceled) setData(next)
      })
      .catch(() => {})
      .finally(() => {
        if (!canceled) setLoading(false)
      })
    return () => {
      canceled = true
    }
  }, [mode, props.initial])

  const visible = (list: MarketProduct[] | undefined) =>
    (list ?? []).filter((p) => isVisibleInMode(p.rating, mode))
  const recommended = visible(data.recommended)
  const popular = visible(data.popular)
  const latest = visible(data.latest)
  const isEmpty = !loading && recommended.length === 0 && latest.length === 0
  // 商品が少ないうちは、おすすめ・新着が同じ顔ぶれになるので新着だけにする
  const fewProducts = (data.stats?.productCount ?? latest.length) <= 8
  const sellers = data.sellers.filter((seller) => data.users[seller.userId])

  return (
    <MarketLayout>
      <AppJsonLdScript
        jsonLd={[
          marketWebSiteJsonLd(locale, i18n),
          marketCollectionJsonLd(locale, {
            name: t`新着`,
            path: "/items",
            products: latest,
          }),
        ]}
      />
      <div className="space-y-8 md:space-y-10">
        <MarketHeroBanners />
        <MarketBrowseBar tags={data.tags} />

        {loading && <MarketHomeSkeleton />}
        {isEmpty && <MarketEmptyShowcase />}

        {!fewProducts && recommended.length > 0 && (
          <section>
            <MarketSectionHeading
              title={t`おすすめ`}
              note={t`よく売れている・新しい作品`}
              moreTo="/items?sort=recommended"
            />
            <MarketProductGrid
              products={recommended}
              users={data.users}
              priorityCount={5}
              mobileLimit={6}
            />
          </section>
        )}

        {popular.length > 0 && (
          <section>
            <MarketSectionHeading
              title={t`人気`}
              note={t`購入の多い作品`}
              moreTo="/items?sort=popular"
            />
            <MarketProductGrid
              products={popular}
              users={data.users}
              mobileLimit={4}
            />
          </section>
        )}

        {latest.length > 0 && (
          <section>
            <MarketSectionHeading
              title={t`新着`}
              note={
                data.stats
                  ? t`${data.stats.productCount.toLocaleString()}点の作品・${data.stats.sellerCount.toLocaleString()}人のクリエイター`
                  : undefined
              }
              moreTo="/items"
            />
            <MarketProductGrid
              products={latest}
              users={data.users}
              priorityCount={fewProducts ? 5 : 0}
              mobileLimit={fewProducts ? undefined : 6}
            />
          </section>
        )}

        {sellers.length > 0 && (
          <section>
            <MarketSectionHeading title={t`注目のクリエイター`} />
            <div className="-mx-3 flex gap-3 overflow-x-auto px-3 pb-1 [scrollbar-width:none]">
              {sellers.map((seller) => {
                const user = data.users[seller.userId]
                return (
                  <Link
                    key={seller.userId}
                    to={`/sellers/${seller.userId}`}
                    className="flex w-40 shrink-0 flex-col items-center gap-2 rounded-xl border p-4 text-center transition-colors hover:border-foreground/20 hover:bg-muted/40"
                  >
                    <MarketUserAvatar user={user} size={64} />
                    <p className="line-clamp-1 font-bold text-sm">
                      {user?.name ?? ""}
                    </p>
                    <p className="line-clamp-2 min-h-[2.5em] text-muted-foreground text-xs">
                      {seller.bio ||
                        t`${seller.productCount.toLocaleString()}点を出品中`}
                    </p>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        {data.tagSections.map((section) => {
          const products = visible(section.products)
          // 同じタグの商品が 2 点以上あるときだけ（1 点だけの段は寂しいので出さない）
          if (products.length < 2 || fewProducts) return null
          return (
            <section key={section.tag}>
              <MarketSectionHeading
                title={`#${section.tag}`}
                moreTo={`/items?tag=${encodeURIComponent(section.tag)}`}
              />
              <MarketProductGrid
                products={products}
                users={data.users}
                mobileLimit={4}
              />
            </section>
          )
        })}

        <MarketSellGuide isEmpty={isEmpty} />
      </div>
    </MarketLayout>
  )
}
