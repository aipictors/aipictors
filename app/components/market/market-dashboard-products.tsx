import { useLingui } from "@lingui/react/macro"
import {
  CoinsIcon,
  CopyIcon,
  EyeIcon,
  FileIcon,
  HeartIcon,
  ImagesIcon,
  LockIcon,
  MoreHorizontalIcon,
  PackageIcon,
  PauseIcon,
  PencilIcon,
  PlayIcon,
  PlusIcon,
  SearchIcon,
  ShoppingBagIcon,
  Trash2Icon,
  TrendingUpIcon,
} from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "sonner"
import { MarketRatingBadge } from "~/components/market/market-product-card"
import { Button } from "~/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { Input } from "~/components/ui/input"
import { Link } from "~/lib/app/locale-router"
import {
  formatMarketDate,
  type MarketProduct,
  type MarketProductStatus,
  type MarketSales,
  marketErrorMessage,
  marketPost,
} from "~/lib/market/market-api"
import { cn } from "~/lib/utils"
import { toResizedImageUrl } from "~/utils/resized-image-url"

type Filter = "all" | "ACTIVE" | "DRAFT" | "STOPPED"
type Sort = "updated" | "sales" | "revenue" | "new" | "price"

const isStopped = (status: MarketProductStatus) =>
  status === "HIDDEN" || status === "BANNED"

/** ダッシュボードの上の数字（販売中・下書き・売上など） */
export function MarketDashboardOverview(props: { sales: MarketSales }) {
  const { t } = useLingui()
  const products = props.sales.products
  const active = products.filter((p) => p.status === "ACTIVE").length
  const drafts = products.filter((p) => p.status === "DRAFT").length
  const recent = products.reduce((sum, p) => sum + (p.recentSales ?? 0), 0)
  const favorites = products.reduce((sum, p) => sum + (p.favoriteCount ?? 0), 0)
  const items: Array<{
    label: string
    value: string
    note?: string
    Icon: typeof CoinsIcon
    tone: string
  }> = [
    {
      label: t`販売中`,
      value: active.toLocaleString(),
      note: drafts > 0 ? t`下書き ${drafts}` : undefined,
      Icon: PackageIcon,
      tone: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
    },
    {
      label: t`売上（累計）`,
      value: t`${props.sales.totals.coins.toLocaleString()} コイン`,
      note: t`${props.sales.totals.count.toLocaleString()} 件`,
      Icon: CoinsIcon,
      tone: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
    },
    {
      label: t`直近30日`,
      value: t`${recent.toLocaleString()} 件`,
      Icon: TrendingUpIcon,
      tone: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    },
    {
      label: t`お気に入り`,
      value: favorites.toLocaleString(),
      Icon: HeartIcon,
      tone: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
    },
  ]
  return (
    <div className="mb-6 grid grid-cols-2 gap-2.5 md:grid-cols-4">
      {items.map(({ label, value, note, Icon, tone }) => (
        <div
          key={label}
          className="flex items-center gap-3 rounded-xl border bg-card p-3"
        >
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-lg",
              tone,
            )}
          >
            <Icon className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-muted-foreground text-xs">{label}</p>
            <p className="truncate font-bold text-base tabular-nums md:text-lg">
              {value}
            </p>
            {note && (
              <p className="text-[11px] text-muted-foreground">{note}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

function StatusBadge(props: { status: MarketProductStatus }) {
  const { t } = useLingui()
  const map: Record<string, [string, string]> = {
    ACTIVE: [
      t`販売中`,
      "bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200",
    ],
    DRAFT: [t`下書き`, "bg-muted text-muted-foreground"],
    HIDDEN: [
      t`販売停止中`,
      "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200",
    ],
    BANNED: [
      t`運営が停止中`,
      "bg-red-100 text-red-900 dark:bg-red-500/20 dark:text-red-200",
    ],
  }
  const [label, tone] = map[props.status] ?? [props.status, "bg-muted"]
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded px-1.5 font-bold text-[11px]",
        tone,
      )}
    >
      {label}
    </span>
  )
}

/** 出品物の一覧と管理（絞り込み・並べ替え・公開/停止・削除） */
export function MarketDashboardProducts(props: {
  sales: MarketSales
  onChange: (products: MarketProduct[]) => void
}) {
  const { t, i18n } = useLingui()
  const [filter, setFilter] = useState<Filter>("all")
  const [sort, setSort] = useState<Sort>("updated")
  const [query, setQuery] = useState("")
  const [busy, setBusy] = useState<string | null>(null)
  const products = props.sales.products

  const counts = {
    all: products.length,
    ACTIVE: products.filter((p) => p.status === "ACTIVE").length,
    DRAFT: products.filter((p) => p.status === "DRAFT").length,
    STOPPED: products.filter((p) => isStopped(p.status)).length,
  }

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = products.filter((p) => {
      if (filter === "ACTIVE" && p.status !== "ACTIVE") return false
      if (filter === "DRAFT" && p.status !== "DRAFT") return false
      if (filter === "STOPPED" && !isStopped(p.status)) return false
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.tags.some((tag) => tag.toLowerCase().includes(q))
      )
        return false
      return true
    })
    const key: Record<Sort, (p: MarketProduct) => number> = {
      updated: (p) => p.updatedAt,
      sales: (p) => p.salesCount,
      revenue: (p) => p.revenueCoins ?? 0,
      new: (p) => p.createdAt,
      price: (p) => p.priceCoins,
    }
    return [...filtered].sort((a, b) => key[sort](b) - key[sort](a))
  }, [products, filter, sort, query])

  const replace = (next: MarketProduct) =>
    props.onChange(
      products.map((p) =>
        p.id === next.id
          ? {
              ...p,
              ...next,
              revenueCoins: p.revenueCoins,
              recentSales: p.recentSales,
            }
          : p,
      ),
    )

  const changeStatus = async (
    product: MarketProduct,
    action: "publish" | "hide" | "delete",
  ) => {
    if (
      action === "delete" &&
      !window.confirm(
        t`「${product.title}」を削除しますか？（購入した人は引き続き見られます）`,
      )
    )
      return
    setBusy(product.id)
    try {
      const result = await marketPost<{ product: MarketProduct }>({
        op: "status",
        id: product.id,
        action,
      })
      if (action === "delete") {
        props.onChange(products.filter((p) => p.id !== product.id))
        toast.success(t`削除しました`)
      } else {
        replace(result.product)
        toast.success(
          action === "publish" ? t`販売を始めました` : t`販売を止めました`,
        )
      }
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
    } finally {
      setBusy(null)
    }
  }

  const copyUrl = async (product: MarketProduct) => {
    const url = `${window.location.origin}/products/${product.id}`
    try {
      await navigator.clipboard.writeText(url)
      toast.success(t`商品ページの URL をコピーしました`)
    } catch {
      toast.error(url)
    }
  }

  if (products.length === 0) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-10 text-center">
        <PackageIcon className="mx-auto size-10 text-muted-foreground" />
        <p className="font-bold text-lg">{t`はじめての出品`}</p>
        <ol className="space-y-2 text-left text-sm">
          {[
            t`表紙・サンプル画像とタイトルを決める（Aipictors に投稿した作品からも作れます）`,
            t`価格（10コイン〜）と年齢区分を選ぶ`,
            t`中身を入れて販売開始（Aipictors の作品を紐づける・ファイルを入れる）`,
          ].map((text, index) => (
            <li key={text} className="flex gap-2 rounded-lg bg-muted/60 p-3">
              <span className="font-bold">{index + 1}.</span>
              {text}
            </li>
          ))}
        </ol>
        <Button asChild size="lg" className="font-bold">
          <Link to="/sell">{t`出品する`}</Link>
        </Button>
      </div>
    )
  }

  const filters: Array<[Filter, string]> = [
    ["all", t`すべて`],
    ["ACTIVE", t`販売中`],
    ["DRAFT", t`下書き`],
    ["STOPPED", t`停止中`],
  ]
  const sorts: Array<[Sort, string]> = [
    ["updated", t`更新が新しい順`],
    ["sales", t`売れた数が多い順`],
    ["revenue", t`売上が多い順`],
    ["new", t`作成が新しい順`],
    ["price", t`価格が高い順`],
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div
          className="-mx-3 flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none] md:mx-0 md:px-0"
          role="tablist"
        >
          {filters.map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              onClick={() => setFilter(value)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-bold text-sm transition-colors",
                filter === value
                  ? "border-foreground bg-foreground text-background"
                  : "text-muted-foreground hover:bg-muted",
              )}
            >
              {label}
              <span
                className={cn(
                  "rounded-full px-1.5 text-[11px] tabular-nums",
                  filter === value
                    ? "bg-background/20"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {counts[value]}
              </span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1 md:w-56 md:flex-none">
            <SearchIcon className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t`タイトル・タグで探す`}
              className="h-9 pl-9"
              aria-label={t`出品物を探す`}
            />
          </div>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as Sort)}
            aria-label={t`並べ替え`}
            className="h-9 rounded-md border bg-background px-2 text-sm"
          >
            {sorts.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {list.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground text-sm">{t`該当する出品物がありません`}</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border">
          <li className="hidden grid-cols-[minmax(0,1fr)_90px_120px_70px_150px] items-center gap-3 bg-muted/50 px-3 py-2 text-muted-foreground text-xs md:grid">
            <span>{t`商品`}</span>
            <span className="text-right">{t`価格`}</span>
            <span className="text-right">{t`売上`}</span>
            <span className="text-right">{t`お気に入り`}</span>
            <span className="text-right">{t`操作`}</span>
          </li>
          {list.map((p) => {
            const works = p.workCount ?? 0
            return (
              <li
                key={p.id}
                className={cn(
                  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3 md:grid-cols-[minmax(0,1fr)_90px_120px_70px_150px]",
                  busy === p.id && "opacity-60",
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Link
                    to={`/sell/${p.id}`}
                    className="size-16 shrink-0 overflow-hidden rounded-lg bg-muted"
                  >
                    {p.coverUrl && (
                      <img
                        src={toResizedImageUrl(p.coverUrl, 160) ?? p.coverUrl}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    )}
                  </Link>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <StatusBadge status={p.status} />
                      <MarketRatingBadge rating={p.rating} />
                    </div>
                    <Link
                      to={`/sell/${p.id}`}
                      className="block truncate font-bold text-sm hover:underline"
                    >
                      {p.title}
                    </Link>
                    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-muted-foreground">
                      {works > 0 && (
                        <span className="inline-flex items-center gap-0.5">
                          <ImagesIcon className="size-3" />
                          {t`作品 ${works}`}
                        </span>
                      )}
                      {p.fileCount > 0 && (
                        <span className="inline-flex items-center gap-0.5">
                          <FileIcon className="size-3" />
                          {t`ファイル ${p.fileCount}`}
                        </span>
                      )}
                      <span>{t`更新 ${formatMarketDate(p.updatedAt)}`}</span>
                    </p>
                    {/* スマホ: 数字はタイトルの下に */}
                    <p className="flex flex-wrap gap-x-3 text-xs md:hidden">
                      <span className="font-bold">{t`${p.priceCoins.toLocaleString()} コイン`}</span>
                      <span className="text-muted-foreground">{t`${p.salesCount} 件売れた`}</span>
                      {(p.favoriteCount ?? 0) > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-muted-foreground">
                          <HeartIcon className="size-3" />
                          {p.favoriteCount}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <p className="hidden text-right font-bold text-sm tabular-nums md:block">
                  {p.priceCoins.toLocaleString()}
                </p>
                <div className="hidden text-right md:block">
                  <p className="font-bold text-sm tabular-nums">{t`${p.salesCount} 件`}</p>
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    {t`${(p.revenueCoins ?? 0).toLocaleString()} コイン`}
                    {(p.recentSales ?? 0) > 0 && (
                      <span className="ml-1 text-emerald-600 dark:text-emerald-400">{t`+${p.recentSales}（30日）`}</span>
                    )}
                  </p>
                </div>
                <p className="hidden text-right text-sm tabular-nums md:block">
                  {(p.favoriteCount ?? 0).toLocaleString()}
                </p>
                <div className="flex items-center justify-end gap-1">
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="hidden h-8 gap-1 sm:inline-flex"
                  >
                    <Link to={`/sell/${p.id}`}>
                      <PencilIcon className="size-3.5" />
                      {t`編集`}
                    </Link>
                  </Button>
                  {p.status === "ACTIVE" ? (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8"
                      aria-label={t`販売を止める`}
                      title={t`販売を止める`}
                      disabled={busy !== null}
                      onClick={() => changeStatus(p, "hide")}
                    >
                      <PauseIcon className="size-4" />
                    </Button>
                  ) : (
                    p.status !== "BANNED" && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-8 text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                        aria-label={t`販売を始める`}
                        title={t`販売を始める`}
                        disabled={
                          busy !== null ||
                          !p.coverUrl ||
                          (p.fileCount === 0 && works === 0)
                        }
                        onClick={() => changeStatus(p, "publish")}
                      >
                        <PlayIcon className="size-4" />
                      </Button>
                    )
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-8"
                        aria-label={t`そのほかの操作`}
                      >
                        <MoreHorizontalIcon className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      <DropdownMenuItem asChild className="sm:hidden">
                        <Link to={`/sell/${p.id}`}>
                          <PencilIcon className="mr-2 size-4" />
                          {t`編集`}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to={`/products/${p.id}`}>
                          <EyeIcon className="mr-2 size-4" />
                          {t`商品ページを見る`}
                        </Link>
                      </DropdownMenuItem>
                      {(works > 0 || p.fileCount > 0) && (
                        <DropdownMenuItem asChild>
                          <Link to={`/products/${p.id}/view`}>
                            <LockIcon className="mr-2 size-4" />
                            {t`購入者のページを確かめる`}
                          </Link>
                        </DropdownMenuItem>
                      )}
                      {p.status === "ACTIVE" && (
                        <DropdownMenuItem onClick={() => copyUrl(p)}>
                          <CopyIcon className="mr-2 size-4" />
                          {t`URL をコピー`}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => changeStatus(p, "delete")}
                      >
                        <Trash2Icon className="mr-2 size-4" />
                        {t`削除`}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground text-xs">
        <p className="inline-flex items-center gap-1">
          <ShoppingBagIcon className="size-3.5" />
          {t`購入した人は、削除・販売停止のあとも中身を見られます`}
        </p>
        <Button
          asChild
          size="sm"
          variant="secondary"
          className="gap-1 rounded-full"
        >
          <Link to="/sell">
            <PlusIcon className="size-4" />
            {t`新しく出品する`}
          </Link>
        </Button>
      </div>
    </div>
  )
}
