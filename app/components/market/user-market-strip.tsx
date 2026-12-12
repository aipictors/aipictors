import { useLingui } from "@lingui/react/macro"
import { ChevronRightIcon, ShoppingBagIcon } from "lucide-react"
import { useEffect, useState } from "react"
import type { MarketProduct } from "~/lib/market/market-api"
import { Link } from "~/lib/app/locale-router"
import { toMarketUrl } from "~/lib/market/market-host"
import { toResizedImageUrl } from "~/utils/resized-image-url"

/**
 * プロフィール（www）に出す、その人のマーケットの商品。
 * 出品していれば表紙を数枚とマーケットのページへのリンク、自分のページで出品がなければ出品の入口を出す
 */
export function UserMarketStrip(props: {
  userId: string
  isMyPage: boolean
  /** R-18 のプロフィールを見ているとき */
  isSensitive?: boolean
}) {
  const { t } = useLingui()
  const [products, setProducts] = useState<MarketProduct[] | null>(null)

  useEffect(() => {
    const rating = props.isSensitive ? "all" : "safe"
    fetch(
      `/api/market?op=seller&userId=${encodeURIComponent(props.userId)}&rating=${rating}`,
    )
      .then((response) => response.json())
      .then((json: { data?: { products?: MarketProduct[] } }) =>
        setProducts(json.data?.products ?? []),
      )
      .catch(() => setProducts([]))
  }, [props.userId, props.isSensitive])

  if (products === null) return null

  if (products.length === 0) {
    if (!props.isMyPage) return null
    return (
      <Link
        to={`/market?to=${encodeURIComponent("/sell")}`}
        className="flex items-center gap-3 rounded-2xl border border-dashed p-3 text-sm transition-colors hover:bg-muted/50"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
          <ShoppingBagIcon className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{t`マーケットで作品を販売`}</span>
          <span className="block text-muted-foreground text-xs">
            {t`画像集・壁紙・差分などをコインで販売。売上は換金できます`}
          </span>
        </span>
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    )
  }

  return (
    <a
      href={toMarketUrl(`/sellers/${encodeURIComponent(props.userId)}`)}
      className="group flex items-center gap-3 rounded-2xl border p-3 transition-colors hover:bg-muted/50"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
        <ShoppingBagIcon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-sm">{t`マーケットで販売中`}</span>
        <span className="block text-muted-foreground text-xs">
          {t`${products.length} 件の商品`}
        </span>
      </span>
      <span className="flex shrink-0 gap-1">
        {products.slice(0, 3).map((product) => {
          const cover = product.coverUrl ?? product.sampleUrls[0]
          return cover ? (
            <img
              key={product.id}
              src={toResizedImageUrl(cover, 120) ?? cover}
              alt=""
              loading="lazy"
              className="size-10 rounded-md bg-muted object-cover"
            />
          ) : null
        })}
      </span>
      <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </a>
  )
}
