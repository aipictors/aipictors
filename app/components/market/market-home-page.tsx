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
  ArrowRightIcon,
  BanknoteIcon,
  ChevronRightIcon,
  CoinsIcon,
  DownloadIcon,
  type LucideIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  SparklesIcon,
  StoreIcon,
  TagIcon,
  WandSparklesIcon,
} from "lucide-react"
import { type ReactNode, useEffect, useState } from "react"
import { MarketCategoryNav } from "~/components/market/market-category-nav"
import { MarketLayout } from "~/components/market/market-layout"
import {
  isVisibleInMode,
  useMarketRatingMode,
} from "~/components/market/market-mode"
import {
  MarketProductGrid,
  MarketProductGridSkeleton,
  MarketSectionHeading,
  MarketUserAvatar,
} from "~/components/market/market-product-card"
import {
  type MarketHomeData,
  type MarketProduct,
  marketGet,
  pickSellerBio,
} from "~/lib/market/market-api"
import { toWwwUrl } from "~/lib/market/market-host"
import { cn } from "~/lib/utils"

export { MARKET_CATEGORY_ICONS } from "~/components/market/market-category-nav"

const EMPTY: MarketHomeData = {
  recommended: [],
  popular: [],
  latest: [],
  sellers: [],
  tags: [],
  tagSections: [],
  users: {},
}

/**
 * 上の 3 つの案内。買う人向け 1 つ・売る人向け 2 つを、小さな見出し（買う / 売る）で分ける。
 * 商品を探すのを邪魔しないよう低くし、詳しい説明は下の「マーケットのしくみ」に任せる
 */
function MarketHeroBanners() {
  const { t } = useLingui()
  const items: Array<{
    to: string
    icon: LucideIcon
    audience: "buy" | "sell"
    title: string
    text: string
  }> = [
    {
      to: "#how-to-buy",
      icon: ShoppingBagIcon,
      audience: "buy",
      title: t`コインで購入`,
      text: t`何度でもダウンロードできる`,
    },
    {
      to: "/sell",
      icon: StoreIcon,
      audience: "sell",
      title: t`AI作品を販売しよう`,
      text: t`画像集・マンガを10コインから`,
    },
    {
      to: toWwwUrl("/generation"),
      icon: WandSparklesIcon,
      audience: "sell",
      title: t`Aipictorsでつくる`,
      text: t`無料で生成して、そのまま出品`,
    },
  ]
  const audienceLabel = { buy: t`買う`, sell: t`売る` }
  // スマホでは横に送る 1 行にして、商品の一覧が最初の画面に入るようにする
  return (
    <div className="-mx-3 flex snap-x scroll-px-3 gap-2.5 overflow-x-auto px-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:px-0">
      {items.map((item) => {
        const className =
          "group flex w-[76%] shrink-0 snap-start items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 transition-colors hover:border-foreground/20 hover:bg-muted/40 sm:w-auto"
        const inner = (
          <>
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg",
                item.audience === "buy"
                  ? "bg-sky-500/10 text-sky-600 dark:text-sky-300"
                  : "bg-muted text-foreground/70",
              )}
            >
              <item.icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "shrink-0 rounded px-1 font-bold text-[10px] leading-4",
                    item.audience === "buy"
                      ? "bg-sky-500/10 text-sky-700 dark:text-sky-300"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {audienceLabel[item.audience]}
                </span>
                <span className="truncate font-bold text-[13px] leading-tight">
                  {item.title}
                </span>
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

/** 人気のタグ（商品を探す入口） */
function MarketTagBar(props: { tags: MarketHomeData["tags"] }) {
  if (props.tags.length === 0) return null
  return (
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
  )
}

/**
 * マーケットのしくみ（買う・売る）。上の案内カードの続きの、詳しい説明。
 * 出品の入口はヘッダー・空状態・案内カードにもあるので、ここは理解してもらうための補助
 */
function MarketHowItWorks() {
  const { t } = useLingui()
  const buy: Array<{ icon: LucideIcon; title: string; text: string }> = [
    {
      icon: CoinsIcon,
      title: t`プレミアムコインで購入`,
      text: t`価格はすべてコイン表示。足りないときは購入画面からそのままコインを買えます（フリーコインは使えません）。`,
    },
    {
      icon: DownloadIcon,
      title: t`買ったらすぐダウンロード`,
      text: t`高画質の元データや差分を保存できます。「購入した商品」からいつでも保存し直せます。`,
    },
    {
      icon: ShieldCheckIcon,
      title: t`R-18 は切り替えで表示`,
      text: t`右上の「すべて / 全年齢」で表示を選べます。デジタル商品のため、購入後のキャンセル・返金はできません。`,
    },
  ]
  const sell: Array<{ icon: LucideIcon; title: string; text: string }> = [
    {
      icon: SparklesIcon,
      title: t`投稿した作品から、すぐ出品`,
      text: t`作品を選ぶと画像・タイトル・タグが入ります。高画質の元データや差分、画像集などを販売できます。`,
    },
    {
      icon: CoinsIcon,
      title: t`価格は10〜50,000コイン・手数料10%`,
      text: t`300コインの商品なら、1件売れるごとに270コインが入ります。R-18 の作品も出品できます。`,
    },
    {
      icon: BanknoteIcon,
      title: t`売上は1コイン0.5円で換金`,
      text: t`購入者が買ったコインで払った分が対象。全年齢はクリエイター報酬（Stripe）、R-18 は運営から銀行振込。`,
    },
  ]
  const column = (
    id: string,
    label: string,
    title: string,
    points: typeof buy,
    footer: ReactNode,
  ) => (
    <div id={id} className="flex scroll-mt-20 flex-col">
      <p className="font-bold text-muted-foreground text-xs">{label}</p>
      <h3 className="mt-0.5 font-bold text-base">{title}</h3>
      <ul className="mt-3 flex-1 space-y-3">
        {points.map((point) => (
          <li key={point.title} className="flex gap-2.5">
            <point.icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p className="font-bold text-sm">{point.title}</p>
              <p className="mt-0.5 text-muted-foreground text-xs leading-relaxed">
                {point.text}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        {footer}
      </div>
    </div>
  )
  return (
    <section
      id="how-to-sell"
      aria-labelledby="market-how-it-works"
      className="scroll-mt-20 rounded-2xl border bg-muted/20 p-5 md:p-6"
    >
      <h2 id="market-how-it-works" className="font-bold text-lg md:text-xl">
        {t`マーケットのしくみ`}
      </h2>
      <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-0 md:divide-x">
        <div className="md:pr-6">
          {column(
            "how-to-buy",
            t`買いたい方`,
            t`作品を買う`,
            buy,
            <Link
              to="/items"
              className="inline-flex min-h-6 items-center gap-1 font-bold text-primary text-sm hover:underline"
            >
              {t`商品をさがす`}
              <ArrowRightIcon className="size-3.5" />
            </Link>,
          )}
        </div>
        <div className="border-t pt-6 md:border-t-0 md:pt-0 md:pl-6">
          {column(
            "how-to-sell-detail",
            t`売りたい方`,
            t`作品を売る`,
            sell,
            <>
              <Link
                to="/sell"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 font-bold text-primary-foreground text-sm transition-opacity hover:opacity-90"
              >
                <StoreIcon className="size-4" />
                {t`出品する`}
              </Link>
              <a
                href={toWwwUrl("/market/terms")}
                className="inline-flex min-h-6 items-center text-muted-foreground text-xs underline-offset-2 hover:underline"
              >
                {t`マーケット利用規約`}
              </a>
            </>,
          )}
        </div>
      </div>
    </section>
  )
}

/**
 * 商品がまだ無いとき。ぴくたーちゃんのイラストと、出品までの 3 ステップで「次にすること」を見せる。
 * 出品する（塗り）＞ しくみを見る（文字のリンク）の順に目立たせる
 */
function MarketEmptyShowcase() {
  const { t } = useLingui()
  const steps = [
    { title: t`作品を選ぶ`, text: t`投稿した作品から選ぶだけ` },
    { title: t`価格を決める`, text: t`10〜50,000コイン` },
    { title: t`販売スタート`, text: t`売上は円で受け取れる` },
  ]
  return (
    <section className="overflow-hidden rounded-2xl border bg-gradient-to-br from-sky-50/70 via-background to-amber-50/50 dark:from-sky-950/20 dark:to-amber-950/10">
      <div className="flex items-center gap-4 p-4 sm:gap-8 sm:px-8 sm:py-10 lg:gap-10 lg:px-12 lg:py-12">
        <img
          src="/images/market/pictor-chan-gallery.webp"
          alt=""
          width={480}
          height={480}
          loading="lazy"
          decoding="async"
          className="size-32 shrink-0 self-start rounded-xl max-[359px]:size-20 object-cover shadow-sm ring-1 ring-black/5 sm:size-48 sm:self-center lg:size-[272px]"
        />
        <div className="min-w-0 flex-1">
          <p className="font-bold text-lg leading-snug sm:text-2xl">
            {/* 日本語は「、」の後でだけ折り返す（狭い幅で「はじま / ったばかり」と切れないように） */}
            {t`マーケットは、はじまったばかり`.split(/(?<=、)/).map((part) => (
              <span key={part} className="inline-block">
                {part}
              </span>
            ))}
          </p>
          <p className="mt-1 text-muted-foreground text-xs leading-relaxed sm:mt-2 sm:text-sm">
            {t`ここに並ぶ最初の作品は、あなたの作品かもしれません。Aipictors に投稿した作品から、数分で出品できます。`}
          </p>
          <ol className="mt-5 hidden max-w-2xl grid-cols-3 gap-2 sm:grid">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="rounded-xl border bg-background/80 px-3 py-2.5"
              >
                <p className="flex items-center gap-1.5 font-bold text-sm">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-foreground font-bold text-[11px] text-background">
                    {index + 1}
                  </span>
                  {step.title}
                </p>
                <p className="mt-1 truncate text-muted-foreground text-xs">
                  {step.text}
                </p>
              </li>
            ))}
          </ol>
          <div className="mt-6 hidden items-center gap-4 sm:flex">
            <EmptyActions />
          </div>
        </div>
      </div>
      {/* スマホ: ボタンは画像の下に横幅いっぱいで */}
      <div className="flex items-center gap-3 border-t bg-background/60 px-4 py-3 sm:hidden">
        <EmptyActions />
      </div>
    </section>
  )
}

function EmptyActions() {
  const { t } = useLingui()
  return (
    <>
      <Link
        to="/sell"
        className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-4 font-bold text-primary-foreground text-sm shadow-sm transition-opacity hover:opacity-90 sm:flex-none sm:px-6"
      >
        <StoreIcon className="size-4" />
        {t`作品を出品する`}
      </Link>
      <a
        href="#how-to-sell"
        className="inline-flex min-h-10 shrink-0 items-center gap-1 px-1 text-muted-foreground text-sm underline-offset-4 hover:text-foreground hover:underline"
      >
        {t`しくみを見る`}
        <ChevronRightIcon className="size-4" />
      </a>
    </>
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
        <div className="space-y-5">
          <MarketHeroBanners />
          <div className="space-y-3">
            <MarketCategoryNav selected="" />
            <MarketTagBar tags={data.tags} />
          </div>
        </div>

        {loading && <MarketProductGridSkeleton />}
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
                      {pickSellerBio(seller, i18n.locale) ||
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

        <MarketHowItWorks />
      </div>
    </MarketLayout>
  )
}
