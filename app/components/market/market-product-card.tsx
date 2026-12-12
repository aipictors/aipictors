import { useLingui } from "@lingui/react/macro"
import { Link } from "@remix-run/react"
import {
  type MarketProduct,
  type MarketUsers,
  isAdultRating,
  marketCategoryLabel,
} from "~/lib/market/market-api"
import { cn } from "~/lib/utils"
import { toResizedImageUrl } from "~/utils/resized-image-url"

export function MarketRatingBadge(props: {
  rating: MarketProduct["rating"]
  className?: string
}) {
  if (props.rating === "G") return null
  const label =
    props.rating === "R18G" ? "R-18G" : props.rating === "R18" ? "R-18" : "R-15"
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded px-1.5 font-bold text-[11px] text-white",
        isAdultRating(props.rating) ? "bg-rose-600" : "bg-amber-500",
        props.className,
      )}
    >
      {label}
    </span>
  )
}

export function MarketCategoryBadge(props: { category: string }) {
  const { i18n } = useLingui()
  return (
    <span className="inline-flex h-5 items-center rounded bg-neutral-800 px-1.5 font-bold text-[11px] text-white dark:bg-neutral-200 dark:text-neutral-900">
      {marketCategoryLabel(props.category, i18n)}
    </span>
  )
}

export function MarketUserAvatar(props: {
  user?: { name: string; iconUrl: string | null } | null
  size?: number
  className?: string
}) {
  const size = props.size ?? 20
  const src = props.user?.iconUrl
    ? (toResizedImageUrl(props.user.iconUrl, size * 2) ?? props.user.iconUrl)
    : "/images/noProfile.webp"
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={cn(
        "shrink-0 rounded-full bg-muted object-cover",
        props.className,
      )}
      style={{ width: size, height: size }}
      // アイコンが消えている・読めないときは既定の画像に
      onError={(event) => {
        const img = event.currentTarget
        if (!img.src.endsWith("/images/noProfile.webp")) {
          img.src = "/images/noProfile.webp"
        }
      }}
    />
  )
}

/** 一覧の商品カード（表紙・年齢区分・カテゴリ・タイトル・出品者・価格） */
export function MarketProductCard(props: {
  product: MarketProduct
  users: MarketUsers
  priority?: boolean
}) {
  const { t } = useLingui()
  const { product } = props
  const user = props.users[product.userId]
  const cover = product.coverUrl ?? product.sampleUrls[0] ?? null
  return (
    <Link
      to={`/products/${product.id}`}
      className="group flex min-w-0 flex-col gap-1.5"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-muted">
        {cover && (
          <img
            src={toResizedImageUrl(cover, 480) ?? cover}
            alt={product.title}
            loading={props.priority ? "eager" : "lazy"}
            decoding="async"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <MarketRatingBadge rating={product.rating} />
        <MarketCategoryBadge category={product.category} />
      </div>
      <p className="line-clamp-2 font-bold text-sm leading-snug group-hover:underline">
        {product.title}
      </p>
      <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground text-xs">
        <MarketUserAvatar user={user} size={18} />
        <span className="truncate">{user?.name ?? ""}</span>
      </div>
      <p className="font-bold text-sm">
        {product.priceCoins.toLocaleString()}
        {t`コイン`}
      </p>
    </Link>
  )
}

export function MarketProductGrid(props: {
  products: MarketProduct[]
  users: MarketUsers
  className?: string
  priorityCount?: number
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-4",
        props.className,
      )}
    >
      {props.products.map((product, index) => (
        <MarketProductCard
          key={product.id}
          product={product}
          users={props.users}
          priority={index < (props.priorityCount ?? 0)}
        />
      ))}
    </div>
  )
}

/** 見出しと「すべてを見る」 */
export function MarketSectionHeading(props: {
  title: string
  moreTo?: string
}) {
  const { t } = useLingui()
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="font-bold text-lg">{props.title}</h2>
      {props.moreTo && (
        <Link
          to={props.moreTo}
          className="rounded-md bg-primary px-3 py-1.5 font-bold text-primary-foreground text-xs hover:opacity-90"
        >
          {t`すべてを見る`}
        </Link>
      )}
    </div>
  )
}
