import { useLingui } from "@lingui/react/macro"
import {
  BookOpenIcon,
  CameraIcon,
  ClapperboardIcon,
  ImageIcon,
  LayoutGridIcon,
  type LucideIcon,
  MonitorIcon,
  PackageIcon,
} from "lucide-react"
import { useEffect, useRef } from "react"
import { Link } from "~/lib/app/locale-router"
import {
  MARKET_CATEGORY_LABELS,
  type MarketCategory,
} from "~/lib/market/market-api"
import { cn } from "~/lib/utils"

export const MARKET_CATEGORY_ICONS: Record<MarketCategory, LucideIcon> = {
  ILLUSTRATION: ImageIcon,
  MANGA: BookOpenIcon,
  PHOTO: CameraIcon,
  VIDEO: ClapperboardIcon,
  WALLPAPER: MonitorIcon,
  OTHER: PackageIcon,
}

export const MARKET_CATEGORY_LIST = Object.keys(
  MARKET_CATEGORY_LABELS,
) as MarketCategory[]

/**
 * カテゴリの切り替え（すべて・イラスト・マンガ…）。選んでいるものは黒地に白で塗る。
 * スマホは横に送る 1 行（右端を薄くして続きがあるのを見せ、選んでいるものを見える位置へ寄せる）。
 * onSelect を渡すとボタン（一覧の絞り込み）、渡さなければ一覧へのリンク（トップ）
 */
export function MarketCategoryNav(props: {
  /** 選んでいるカテゴリ。"" は「すべて」 */
  selected: MarketCategory | ""
  onSelect?: (category: MarketCategory | "") => void
  /** tabs: ちちぷいの一覧のような下線のタブ（一覧のページ） */
  variant?: "chips" | "tabs"
}) {
  if (props.variant === "tabs") return <MarketCategoryTabs {...props} />
  const { t, i18n } = useLingui()
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const active = scroller.current?.querySelector<HTMLElement>(
      "[data-selected=true]",
    )
    const box = scroller.current
    if (!active || !box || box.scrollWidth <= box.clientWidth) return
    box.scrollTo({
      left: active.offsetLeft - box.clientWidth / 2 + active.offsetWidth / 2,
      behavior: "smooth",
    })
  }, [props.selected])

  const items: Array<{
    value: MarketCategory | ""
    label: string
    icon: LucideIcon
  }> = [
    { value: "", label: t`すべて`, icon: LayoutGridIcon },
    ...MARKET_CATEGORY_LIST.map((value) => ({
      value,
      label: i18n._(MARKET_CATEGORY_LABELS[value]),
      icon: MARKET_CATEGORY_ICONS[value],
    })),
  ]

  return (
    <nav aria-label={t`カテゴリ`} className="-mx-3 sm:mx-0">
      <div
        ref={scroller}
        className="flex snap-x scroll-px-3 gap-2 overflow-x-auto px-3 pb-0.5 [mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:px-0 sm:[mask-image:none]"
      >
        {items.map((item) => {
          const selected = props.selected === item.value
          const className = cn(
            "inline-flex h-9 shrink-0 snap-start items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors",
            selected
              ? "border-foreground bg-foreground font-bold text-background"
              : "bg-background text-foreground/80 hover:border-foreground/30 hover:bg-muted",
          )
          const inner = (
            <>
              <item.icon
                className={cn(
                  "size-4",
                  selected ? "text-background" : "text-muted-foreground",
                )}
                aria-hidden
              />
              {item.label}
            </>
          )
          return props.onSelect ? (
            <button
              key={item.value || "all"}
              type="button"
              aria-pressed={selected}
              data-selected={selected}
              className={className}
              onClick={() => props.onSelect?.(item.value)}
            >
              {inner}
            </button>
          ) : (
            <Link
              key={item.value || "all"}
              to={item.value ? `/items?category=${item.value}` : "/items"}
              data-selected={selected}
              className={className}
            >
              {inner}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

/** 下線のタブ（一覧のページの見出しの下）。スマホは横に送る */
function MarketCategoryTabs(props: {
  selected: MarketCategory | ""
  onSelect?: (category: MarketCategory | "") => void
}) {
  const { t, i18n } = useLingui()
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = scroller.current
    const active = box?.querySelector<HTMLElement>("[data-selected=true]")
    if (!active || !box || box.scrollWidth <= box.clientWidth) return
    box.scrollTo({ left: active.offsetLeft - 24, behavior: "smooth" })
  }, [props.selected])
  const items: Array<{ value: MarketCategory | ""; label: string }> = [
    { value: "", label: t`すべて` },
    ...MARKET_CATEGORY_LIST.map((value) => ({
      value,
      label: i18n._(MARKET_CATEGORY_LABELS[value]),
    })),
  ]
  return (
    <nav aria-label={t`カテゴリ`} className="-mx-3 border-b sm:mx-0">
      <div
        ref={scroller}
        className="flex gap-1 overflow-x-auto px-3 [scrollbar-width:none] sm:px-0"
      >
        {items.map((item) => {
          const selected = props.selected === item.value
          return (
            <button
              key={item.value || "all"}
              type="button"
              aria-pressed={selected}
              data-selected={selected}
              onClick={() => props.onSelect?.(item.value)}
              className={cn(
                "-mb-px relative h-10 shrink-0 border-b-2 px-3 text-sm transition-colors",
                selected
                  ? "border-foreground font-bold text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
