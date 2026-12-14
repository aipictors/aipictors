import { useLingui } from "@lingui/react/macro"
import { Link } from "~/lib/app/locale-router"
import { ChevronDownIcon, ChevronRightIcon, HeartIcon } from "lucide-react"
import { Fragment, useState } from "react"
import {
  type MarketProduct,
  type MarketUsers,
  isAdultRating,
  marketCategoryLabel,
} from "~/lib/market/market-api"
import { Skeleton } from "~/components/ui/skeleton"
import { PictorChanWalking } from "~/components/market/pictor-chan-walking"
import { cn } from "~/lib/utils"
import { toResizedImageUrl } from "~/utils/resized-image-url"

export function MarketRatingBadge(props: {
  rating: MarketProduct["rating"]
  className?: string
  /** 全年齢も緑のラベルで出す（一覧のカード） */
  showAllAges?: boolean
}) {
  const { t } = useLingui()
  if (props.rating === "G") {
    if (!props.showAllAges) return null
    return (
      <span
        className={cn(
          "inline-flex h-5 items-center rounded bg-emerald-600 px-1.5 font-bold text-[11px] text-white",
          props.className,
        )}
      >
        {t`全年齢`}
      </span>
    )
  }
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
 * 一覧の商品カード（ちちぷいマーケットの並びを参考に）。薄い灰色の枠の上に 4:3 の表紙を切らずに載せ、
 * 下に年齢区分・カテゴリのラベル、作品名、クリエイター、価格とお気に入りの数。
 * preview は出品画面の「見え方」の見本（リンクにせず「見本」を付ける）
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
  const imageCount = product.sampleUrls.length + (product.coverUrl ? 1 : 0)
  const className =
    "group flex min-w-0 flex-col overflow-hidden rounded-lg bg-muted/50 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring dark:bg-neutral-900"
  const body = (
    <>
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted dark:bg-neutral-800">
        {cover && (
          <>
            {/* 余白に表紙をぼかして敷き、切らずに全体を載せる */}
            <img
              src={toResizedImageUrl(cover, 160) ?? cover}
              alt=""
              aria-hidden
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full scale-110 object-cover opacity-40 blur-xl"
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
        {props.preview && (
          <span className="absolute bottom-1.5 left-1.5 rounded-full bg-background/90 px-2 py-0.5 font-bold text-[10px] text-foreground shadow-sm">
            {t`見本`}
          </span>
        )}
        {imageCount > 1 && (
          <span className="absolute right-1.5 bottom-1.5 rounded-full bg-black/55 px-1.5 py-0.5 font-bold text-[10px] text-white">
            {t`${imageCount}枚`}
          </span>
        )}
      </div>
      <div className="min-w-0 space-y-1 p-2.5">
        <div className="flex flex-wrap gap-1">
          <MarketRatingBadge rating={product.rating} showAllAges />
          <MarketCategoryBadge category={product.category} />
        </div>
        <p className="line-clamp-1 font-bold text-sm leading-snug group-hover:underline">
          {product.title}
        </p>
        <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground text-xs">
          <MarketUserAvatar user={user} size={16} />
          <span className="truncate">{user?.name ?? ""}</span>
        </div>
        <div className="flex items-center gap-1 pt-0.5">
          {props.preview && props.previewPriceLabel ? (
            <span className="text-muted-foreground text-xs">
              {props.previewPriceLabel}
            </span>
          ) : (
            <span className="font-bold text-sm tabular-nums">
              {t`${product.priceCoins.toLocaleString()}コイン`}
            </span>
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
  mobileLimit?: 4 | 6 | 8
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:gap-3 lg:grid-cols-4",
        props.mobileLimit === 4 && "max-sm:[&>*:nth-child(n+5)]:hidden",
        props.mobileLimit === 6 && "max-sm:[&>*:nth-child(n+7)]:hidden",
        props.mobileLimit === 8 && "max-sm:[&>*:nth-child(n+9)]:hidden",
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

/**
 * 一覧で、同じ出品者の商品を perSeller 点までにまとめるグリッド。
 * 残りは 2 点目の後ろの「もっと見る」のタイルにまとめ、押すとその場に広げる（ページの中で）
 */
export function MarketGroupedProductGrid(props: {
  products: MarketProduct[]
  users: MarketUsers
  perSeller?: number
  className?: string
  priorityCount?: number
}) {
  const { t } = useLingui()
  const perSeller = props.perSeller ?? 2
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  // 出品者ごとの商品（並びの順）
  const bySeller = new Map<string, MarketProduct[]>()
  for (const product of props.products) {
    const list = bySeller.get(product.userId) ?? []
    list.push(product)
    bySeller.set(product.userId, list)
  }
  const shownCount = new Map<string, number>()
  let index = 0
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:gap-3 lg:grid-cols-4",
        props.className,
      )}
    >
      {props.products.map((product) => {
        const sellerId = product.userId
        const all = bySeller.get(sellerId) ?? []
        const n = shownCount.get(sellerId) ?? 0
        // まとめた残りは、広げたときに perSeller 点目の後ろへまとめて出すので、ここでは出さない
        if (n >= perSeller) return null
        shownCount.set(sellerId, n + 1)
        const isLast = n + 1 === perSeller
        const rest = isLast ? all.slice(perSeller) : []
        const open = expanded.has(sellerId)
        const card = (item: MarketProduct) => (
          <MarketProductCard
            key={item.id}
            product={item}
            users={props.users}
            priority={index++ < (props.priorityCount ?? 0)}
          />
        )
        return (
          <Fragment key={product.id}>
            {card(product)}
            {rest.length > 0 &&
              (open ? (
                rest.map(card)
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setExpanded((prev) => new Set(prev).add(sellerId))
                  }
                  className="group flex min-h-40 min-w-0 flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/30 p-3 text-center transition-colors hover:bg-muted"
                >
                  <MarketUserAvatar user={props.users[sellerId]} size={40} />
                  <span className="line-clamp-1 max-w-full text-muted-foreground text-xs">
                    {props.users[sellerId]?.name ?? ""}
                  </span>
                  <span className="font-bold text-sm">
                    {t`ほか${rest.length}点`}
                  </span>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-foreground px-3 py-1 font-bold text-background text-xs">
                    {t`もっと見る`}
                    <ChevronDownIcon className="size-3.5" />
                  </span>
                </button>
              ))}
          </Fragment>
        )
      })}
    </div>
  )
}

/** 見出しと「すべてを見る」（ちちぷいのように見出しは大きく、右にボタン） */
export function MarketSectionHeading(props: {
  title: string
  note?: string
  moreTo?: string
}) {
  const { t } = useLingui()
  return (
    <div className="mb-3 flex items-end justify-between gap-3 md:mb-4">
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
          className="inline-flex h-8 shrink-0 items-center gap-0.5 rounded-full bg-foreground pr-2.5 pl-3.5 font-bold text-background text-xs transition-opacity hover:opacity-85"
        >
          {t`すべてを見る`}
          <ChevronRightIcon className="size-3.5" />
        </Link>
      )}
    </div>
  )
}

/** 読み込み中の一覧（カードと同じ並び） */
export function MarketProductGridSkeleton(props: {
  count?: number
  /** 歩くぴくたーちゃんを上に出す（小さな枠では出さない） */
  mascot?: boolean
}) {
  const { t } = useLingui()
  return (
    <div className="space-y-3">
      {props.mascot !== false && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 text-muted-foreground text-sm"
        >
          <PictorChanWalking size={72} />
          {t`作品を探しています…`}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:gap-3 lg:grid-cols-4">
        {Array.from({ length: props.count ?? 10 }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 読み込み中の枠
          <div key={index} className="space-y-2.5">
            <Skeleton className="aspect-square w-full rounded-xl" />
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="h-3 w-2/5" />
          </div>
        ))}
      </div>
    </div>
  )
}
