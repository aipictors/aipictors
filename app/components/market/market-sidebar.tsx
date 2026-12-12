import { useLingui } from "@lingui/react/macro"
import type { ReactNode } from "react"
import { ChevronRightIcon, StoreIcon } from "lucide-react"
import {
  MARKET_CATEGORY_ICONS,
  MARKET_CATEGORY_LIST,
} from "~/components/market/market-category-nav"
import { MarketUserAvatar } from "~/components/market/market-product-card"
import { Link } from "~/lib/app/locale-router"
import {
  MARKET_CATEGORY_LABELS,
  type MarketHomeData,
  type MarketUsers,
  pickSellerBio,
} from "~/lib/market/market-api"
import { cn } from "~/lib/utils"

/** 右の枠の見出し */
export function MarketSidebarHeading(props: { children: ReactNode }) {
  return <h2 className="mb-2 font-bold text-base">{props.children}</h2>
}

/** 「あなたの作品を販売しませんか？」（ちちぷいの右上の販売申請の枠に当たる） */
export function MarketSellCta(props: { className?: string }) {
  const { t } = useLingui()
  return (
    <Link
      to="/sell"
      className={cn(
        "group relative block overflow-hidden rounded-xl border bg-gradient-to-br from-sky-50 to-amber-50 p-4 transition-shadow hover:shadow-md dark:from-sky-950/30 dark:to-amber-950/20",
        props.className,
      )}
    >
      <img
        src="/images/pictor-chan/gacha-nice.webp"
        alt=""
        width={246}
        height={320}
        loading="lazy"
        className="-bottom-3 -right-2 absolute h-28 w-auto"
      />
      <p className="pr-20 font-bold text-[11px] text-muted-foreground">
        Aipictors {t`マーケット`}
      </p>
      <p className="mt-0.5 pr-20 font-bold text-sm leading-snug">
        {t`あなたの作品を販売しませんか？`}
      </p>
      <span className="mt-3 inline-flex h-8 items-center gap-1 rounded-full bg-foreground px-3 font-bold text-background text-xs">
        <StoreIcon className="size-3.5" />
        {t`出品する`}
        <ChevronRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  )
}

/** カテゴリの一覧（右の枠） */
export function MarketSidebarCategories() {
  const { t, i18n } = useLingui()
  return (
    <nav aria-label={t`カテゴリ`}>
      <MarketSidebarHeading>{t`カテゴリ`}</MarketSidebarHeading>
      <ul className="space-y-0.5">
        {MARKET_CATEGORY_LIST.map((value) => {
          const Icon = MARKET_CATEGORY_ICONS[value]
          return (
            <li key={value}>
              <Link
                to={`/items?category=${value}`}
                className="flex min-h-9 items-center gap-2 rounded-md px-2 text-sm transition-colors hover:bg-muted"
              >
                <Icon className="size-4 text-muted-foreground" />
                {i18n._(MARKET_CATEGORY_LABELS[value])}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/** 人気のタグ（右の枠）。selected は選んでいるタグ、onSelect を渡すとボタンになる */
export function MarketPopularTags(props: {
  tags: MarketHomeData["tags"]
  selected?: string | null
  onSelect?: (tag: string | null) => void
}) {
  const { t } = useLingui()
  if (props.tags.length === 0) return null
  return (
    <div>
      <MarketSidebarHeading>{t`人気のタグ`}</MarketSidebarHeading>
      <ul className="space-y-0.5">
        {props.tags.slice(0, 15).map((tag) => {
          const selected = props.selected === tag.tag
          const className = cn(
            "flex min-h-8 w-full items-center gap-1 rounded-md px-2 text-left text-sm transition-colors hover:bg-muted",
            selected && "bg-muted font-bold",
          )
          const inner = (
            <>
              <span className="text-muted-foreground">#</span>
              <span className="min-w-0 flex-1 truncate">{tag.tag}</span>
              <span className="text-muted-foreground text-xs tabular-nums">
                {tag.count.toLocaleString()}
              </span>
            </>
          )
          return (
            <li key={tag.tag}>
              {props.onSelect ? (
                <button
                  type="button"
                  aria-pressed={selected}
                  className={className}
                  onClick={() => props.onSelect?.(selected ? null : tag.tag)}
                >
                  {inner}
                </button>
              ) : (
                <Link
                  to={`/items?tag=${encodeURIComponent(tag.tag)}`}
                  className={className}
                >
                  {inner}
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/**
 * おすすめのユーザー（ちちぷいのように大きい丸いアイコン・ショップ名・紹介文）。
 * compact は右の枠用の縦の一覧
 */
export function MarketRecommendedSellers(props: {
  sellers: MarketHomeData["sellers"]
  users: MarketUsers
  compact?: boolean
}) {
  const { t, i18n } = useLingui()
  const sellers = props.sellers.filter((seller) => props.users[seller.userId])
  if (sellers.length === 0) return null
  if (props.compact) {
    return (
      <div>
        <MarketSidebarHeading>{t`おすすめのユーザー`}</MarketSidebarHeading>
        <ul className="space-y-1">
          {sellers.slice(0, 5).map((seller) => {
            const user = props.users[seller.userId]
            return (
              <li key={seller.userId}>
                <Link
                  to={`/sellers/${seller.userId}`}
                  className="flex items-center gap-2.5 rounded-md p-1.5 transition-colors hover:bg-muted"
                >
                  <MarketUserAvatar user={user} size={36} />
                  <span className="min-w-0">
                    <span className="block truncate font-bold text-sm">
                      {t`${user?.name ?? ""}のマーケット`}
                    </span>
                    <span className="block truncate text-muted-foreground text-xs">
                      {pickSellerBio(seller, i18n.locale) ||
                        t`${seller.productCount.toLocaleString()}点を出品中`}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    )
  }
  return (
    <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-5">
      {sellers.map((seller) => {
        const user = props.users[seller.userId]
        return (
          <Link
            key={seller.userId}
            to={`/sellers/${seller.userId}`}
            className="flex w-32 shrink-0 flex-col items-center gap-2 rounded-xl p-2 text-center transition-colors hover:bg-muted/60 sm:w-auto"
          >
            <MarketUserAvatar
              user={user}
              size={104}
              className="ring-1 ring-black/5"
            />
            <p className="line-clamp-1 font-bold text-xs">
              {t`${user?.name ?? ""}のマーケット`}
            </p>
            <p className="line-clamp-2 min-h-[2.5em] text-muted-foreground text-[11px] leading-snug">
              {pickSellerBio(seller, i18n.locale) ||
                t`${seller.productCount.toLocaleString()}点を出品中`}
            </p>
          </Link>
        )
      })}
    </div>
  )
}
