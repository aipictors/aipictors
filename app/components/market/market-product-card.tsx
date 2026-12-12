import { useLingui } from "@lingui/react/macro"
import { Link } from "~/lib/app/locale-router"
import { ChevronRightIcon, HeartIcon } from "lucide-react"
import {
  type MarketProduct,
  type MarketUsers,
  isAdultRating,
  marketCategoryLabel,
} from "~/lib/market/market-api"
import { Skeleton } from "~/components/ui/skeleton"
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
    <span className="inline-flex h-5 items-center rounded bg-neutral-800/85 px-1.5 font-bold text-[11px] text-white dark:bg-neutral-200 dark:text-neutral-900">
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

/**
 * 一覧の商品カード。画像を主役に、作品名・クリエイター・価格・お気に入りの数だけを出す。
 * 表紙はちちぷいのように切らずに全体を見せる（縦長のイラスト集・マンガの表紙が多いので）。
 * preview は出品画面の「見え方」の見本（リンクにせず、価格を伏せて「見本」を付ける）
 */
export function MarketProductCard(props: {
  product: MarketProduct
  users: MarketUsers
  priority?: boolean
  preview?: boolean
  /** 見本で価格の代わりに出す文 */
  previewPriceLabel?: string
}) {
  const { t } = useLingui()
  const { product } = props
  const user = props.users[product.userId]
  const cover = product.coverUrl ?? product.sampleUrls[0] ?? null
  const favoriteCount = product.favoriteCount ?? 0
  const className =
    "group flex min-w-0 flex-col gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
  const body = (
    <>
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-muted ring-1 ring-black/5 transition-shadow duration-200 group-hover:shadow-lg dark:bg-neutral-800 dark:ring-white/10">
        {cover && (
          <>
            {/* 余白に表紙をぼかして敷き、切らずに全体を載せる */}
            <img
              src={toResizedImageUrl(cover, 160) ?? cover}
              alt=""
              aria-hidden
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full scale-110 object-cover opacity-30 blur-xl"
            />
            <img
              src={toResizedImageUrl(cover, 480) ?? cover}
              alt={product.title}
              loading={props.priority ? "eager" : "lazy"}
              decoding="async"
              className="relative size-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </>
        )}
        <div className="absolute top-2 right-2 left-2 flex flex-wrap gap-1">
          <MarketRatingBadge rating={product.rating} />
          <MarketCategoryBadge category={product.category} />
        </div>
        {props.preview && (
          <span className="absolute bottom-2 left-2 rounded-full bg-background/90 px-2 py-0.5 font-bold text-[10px] text-foreground shadow-sm">
            {t`見本`}
          </span>
        )}
        {product.sampleUrls.length > 0 && (
          <span className="absolute right-2 bottom-2 rounded-full bg-black/55 px-1.5 py-0.5 font-bold text-[10px] text-white">
            {t`${product.sampleUrls.length + (product.coverUrl ? 1 : 0)}枚`}
          </span>
        )}
      </div>
      <div className="min-w-0 space-y-1.5 px-0.5">
        <p className="line-clamp-1 font-bold text-sm leading-snug group-hover:text-primary">
          {product.title}
        </p>
        <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground text-xs">
          <MarketUserAvatar user={user} size={18} />
          <span className="truncate">{user?.name ?? ""}</span>
        </div>
        <div className="flex items-center gap-1">
          {props.preview && props.previewPriceLabel ? (
            <span className="text-muted-foreground text-xs">
              {props.previewPriceLabel}
            </span>
          ) : (
            <>
              <span className="font-bold text-base tabular-nums leading-none">
                {product.priceCoins.toLocaleString()}
              </span>
              <span className="text-muted-foreground text-xs">{t`コイン`}</span>
            </>
          )}
          <span
            className="ml-auto inline-flex items-center gap-0.5 text-muted-foreground text-xs tabular-nums"
            title={t`お気に入り`}
          >
            <HeartIcon
              className={cn(
                "size-3.5",
                favoriteCount > 0 && "fill-rose-500 text-rose-500",
              )}
              aria-hidden
            />
            <span className="sr-only">{t`お気に入り`}</span>
            {favoriteCount.toLocaleString()}
          </span>
        </div>
      </div>
    </>
  )
  if (props.preview) {
    return <div className={className}>{body}</div>
  }
  return (
    <Link to={`/products/${product.id}`} className={className}>
      {body}
    </Link>
  )
}

export function MarketProductGrid(props: {
  products: MarketProduct[]
  users: MarketUsers
  className?: string
  priorityCount?: number
  /** スマホ（2 列）で出す数。トップの段がスマホで長くなりすぎないように */
  mobileLimit?: number
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 md:gap-x-5 md:gap-y-8 lg:grid-cols-4 xl:grid-cols-5",
        props.mobileLimit === 4 && "max-sm:[&>*:nth-child(n+5)]:hidden",
        props.mobileLimit === 6 && "max-sm:[&>*:nth-child(n+7)]:hidden",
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

/** 見出しと「すべて見る」 */
export function MarketSectionHeading(props: {
  title: string
  note?: string
  moreTo?: string
}) {
  const { t } = useLingui()
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-bold text-lg leading-tight md:text-xl">
          {props.title}
        </h2>
        {props.note && (
          <p className="mt-0.5 text-muted-foreground text-xs">{props.note}</p>
        )}
      </div>
      {props.moreTo && (
        <Link
          to={props.moreTo}
          className="inline-flex min-h-8 shrink-0 items-center gap-0.5 rounded-full px-2 font-bold text-primary text-sm transition-colors hover:bg-primary/10"
        >
          {t`すべて見る`}
          <ChevronRightIcon className="size-4" />
        </Link>
      )}
    </div>
  )
}

/** 読み込み中の一覧（カードと同じ並び） */
export function MarketProductGridSkeleton(props: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 md:gap-x-5 md:gap-y-8 lg:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: props.count ?? 10 }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 読み込み中の枠
        <div key={index} className="space-y-2.5">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <Skeleton className="h-3.5 w-4/5" />
          <Skeleton className="h-3 w-2/5" />
        </div>
      ))}
    </div>
  )
}
