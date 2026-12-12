import { useLingui } from "@lingui/react/macro"
import { Link } from "@remix-run/react"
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
import { type MarketHomeData, marketGet } from "~/lib/market/market-api"
import { toWwwUrl } from "~/lib/market/market-host"

const EMPTY: MarketHomeData = {
  recommended: [],
  latest: [],
  sellers: [],
  tags: [],
  tagSections: [],
  users: {},
}

/** 上の 3 つの案内（出品・換金・生成） */
function MarketHeroBanners() {
  const { t } = useLingui()
  const items = [
    {
      to: "/sell",
      title: t`あなたのAI作品を販売しよう`,
      text: t`画像集・マンガ・壁紙をプレミアムコインで販売`,
      className: "from-sky-500 to-indigo-600",
    },
    {
      to: toWwwUrl("/settings/creator-rewards"),
      title: t`売上は換金できる`,
      text: t`クリエイター報酬で銀行口座へ振込`,
      className: "from-amber-400 to-rose-500",
    },
    {
      to: toWwwUrl("/generation"),
      title: t`Aipictorsで作品をつくる`,
      text: t`無料で画像生成して、そのまま出品`,
      className: "from-emerald-400 to-teal-600",
    },
  ]
  // スマホでは横に送る 1 行にして、商品の一覧が最初の画面に入るようにする
  return (
    <div className="-mx-3 flex snap-x scroll-px-3 gap-3 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
      {items.map((item) => {
        const className = `flex h-20 w-[78%] shrink-0 snap-start flex-col justify-end rounded-xl bg-gradient-to-br p-3.5 text-white shadow-sm transition-transform hover:scale-[1.01] sm:h-28 sm:w-auto sm:p-4 ${item.className}`
        const inner = (
          <>
            <p className="font-bold text-sm leading-tight sm:text-base">
              {item.title}
            </p>
            <p className="mt-1 text-white/90 text-xs">{item.text}</p>
          </>
        )
        return item.to.startsWith("http") ? (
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

function MarketHomeSidebar(props: { data: MarketHomeData }) {
  const { t } = useLingui()
  return (
    <aside className="space-y-6">
      <div className="space-y-3 rounded-xl border bg-card p-4">
        <p className="font-bold">{t`出品してみませんか？`}</p>
        <p className="text-muted-foreground text-xs leading-relaxed">
          {t`価格は10コインから自由に決められます。全年齢の作品の売上はクリエイター報酬（1コイン0.5円）として、R-18の作品の売上は運営からの銀行振込で換金できます。`}
        </p>
        <Link
          to="/sell"
          className="block rounded-md bg-primary py-2 text-center font-bold text-primary-foreground text-sm hover:opacity-90"
        >
          {t`販売を始める`}
        </Link>
      </div>
      {props.data.tags.length > 0 && (
        <div className="space-y-2">
          <p className="font-bold text-sm">{t`人気のタグ`}</p>
          <ul className="space-y-1.5">
            {props.data.tags.map((tag) => (
              <li key={tag.tag}>
                <Link
                  to={`/items?tag=${encodeURIComponent(tag.tag)}`}
                  className="text-sm hover:underline"
                >
                  # {tag.tag}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  )
}

/**
 * マーケットのトップ（market.aipictors.com/）。www のトップと同じルートで、ドメインで出し分ける
 */
export function MarketHomePage(props: { initial: MarketHomeData | null }) {
  const { t } = useLingui()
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

  const visible = (list: MarketHomeData["latest"]) =>
    list.filter((p) => isVisibleInMode(p.rating, mode))
  const isEmpty =
    !loading && data.latest.length === 0 && data.recommended.length === 0

  return (
    <MarketLayout>
      <div className="grid gap-8 lg:grid-cols-[1fr_240px]">
        <div className="min-w-0 space-y-10">
          <MarketHeroBanners />
          {isEmpty && (
            <div className="rounded-xl border border-dashed p-10 text-center">
              <p className="font-bold">{t`まだ商品がありません`}</p>
              <p className="mt-1 text-muted-foreground text-sm">
                {t`最初の出品者になりませんか？`}
              </p>
              <Link
                to="/sell"
                className="mt-4 inline-block rounded-md bg-primary px-4 py-2 font-bold text-primary-foreground text-sm"
              >
                {t`出品する`}
              </Link>
            </div>
          )}
          {visible(data.recommended).length > 0 && (
            <section>
              <MarketSectionHeading title={t`おすすめ商品`} />
              <MarketProductGrid
                products={visible(data.recommended)}
                users={data.users}
                priorityCount={4}
              />
            </section>
          )}
          {visible(data.latest).length > 0 && (
            <section>
              <MarketSectionHeading
                title={t`新着商品`}
                moreTo="/items?sort=new"
              />
              <MarketProductGrid
                products={visible(data.latest)}
                users={data.users}
              />
            </section>
          )}
          {data.sellers.length > 0 && (
            <section>
              <MarketSectionHeading title={t`おすすめのユーザー`} />
              <div className="-mx-3 flex gap-4 overflow-x-auto px-3 pb-2">
                {data.sellers.map((seller) => {
                  const user = data.users[seller.userId]
                  return (
                    <Link
                      key={seller.userId}
                      to={`/sellers/${seller.userId}`}
                      className="flex w-32 shrink-0 flex-col items-center gap-2 text-center"
                    >
                      <MarketUserAvatar
                        user={user}
                        size={96}
                        className="border"
                      />
                      <p className="line-clamp-1 font-bold text-sm">
                        {user?.name ?? ""}
                      </p>
                      <p className="line-clamp-2 text-muted-foreground text-xs">
                        {seller.bio ||
                          t`${seller.productCount.toLocaleString()} 点を出品中`}
                      </p>
                    </Link>
                  )
                })}
              </div>
            </section>
          )}
          {data.tagSections.map((section) =>
            visible(section.products).length > 0 ? (
              <section key={section.tag}>
                <MarketSectionHeading
                  title={`# ${section.tag}`}
                  moreTo={`/items?tag=${encodeURIComponent(section.tag)}`}
                />
                <MarketProductGrid
                  products={visible(section.products)}
                  users={data.users}
                />
              </section>
            ) : null,
          )}
        </div>
        <MarketHomeSidebar data={data} />
      </div>
    </MarketLayout>
  )
}
