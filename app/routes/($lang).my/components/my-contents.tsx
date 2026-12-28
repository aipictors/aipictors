import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import {
  BanknoteIcon,
  BellIcon,
  BookmarkIcon,
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon,
  FolderIcon,
  GiftIcon,
  HandCoinsIcon,
  HeartIcon,
  HistoryIcon,
  HomeIcon,
  ImageIcon,
  LibraryIcon,
  MessageSquareTextIcon,
  ShoppingBagIcon,
  ThumbsUpIcon,
} from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { LOCALE_PREFIX_PATTERN } from "~/lib/i18n/locales"

const LOCALE_PREFIX = new RegExp(`^\\/${LOCALE_PREFIX_PATTERN}(?=\\/|$)`)

type Props = Readonly<{
  outlet: React.ReactNode
}>

type NavItem = {
  to: string
  label: MessageDescriptor
  icon: React.ComponentType<{ className?: string }>
  /** この項目の中のページ（to の下にない URL。開いているときも項目に色を付ける） */
  paths?: string[]
}

const NAV_ITEMS: NavItem[] = [
  { to: "/my", label: msg`ホーム`, icon: HomeIcon },
  // 運営からのお知らせは見落とすと困るので、横スクロールしなくても見える前のほうに置く
  {
    to: "/my/reports",
    label: msg({ message: `運営からのお知らせ`, context: "Notices" }),
    icon: BellIcon,
  },
  {
    to: "/my/posts",
    label: msg({ message: `作品`, context: "Posts" }),
    icon: ImageIcon,
  },
  {
    to: "/my/albums",
    label: msg({ message: `シリーズ`, context: "Albums" }),
    icon: LibraryIcon,
  },
  {
    to: "/my/folders",
    label: msg({ message: `コレクション`, context: "Folders" }),
    icon: FolderIcon,
  },
  {
    to: "/my/bookmarks",
    label: msg`ブックマーク`,
    icon: BookmarkIcon,
  },
  {
    to: "/my/likes",
    label: msg({ message: `いいね`, context: "Likes" }),
    icon: HeartIcon,
  },
  { to: "/my/comments", label: msg`コメント履歴`, icon: MessageSquareTextIcon },
  {
    to: "/requests/manage",
    label: msg`リクエスト`,
    icon: HandCoinsIcon,
  },
  // マーケットの出品・売上（market.aipictors.com。/market がログインを引き継いで開く）
  {
    to: "/market?to=/dashboard",
    label: msg`マーケットの出品・売上`,
    icon: ShoppingBagIcon,
  },
  {
    to: "/settings/creator-rewards",
    label: msg`収益の受け取り`,
    icon: BanknoteIcon,
  },
  {
    to: "/my/recommended",
    label: msg({ message: `推薦`, context: "Recommended" }),
    icon: ThumbsUpIcon,
  },
  { to: "/my/views", label: msg`閲覧履歴`, icon: EyeIcon },
  { to: "/my/events", label: msg`イベント`, icon: CalendarDaysIcon },
  {
    to: "/my/perks",
    label: msg({ message: `特典`, context: "Perks" }),
    icon: GiftIcon,
    paths: ["/my/calendar"],
  },
  { to: "/my/histories", label: msg`操作履歴`, icon: HistoryIcon },
]

/**
 * いま開いているマイページの項目（/my は完全一致、それ以外は前方一致。/en などの言語付きも同じ）
 */
const isActive = (pathname: string, to: string) => {
  const path = pathname.replace(LOCALE_PREFIX, "") || "/"
  if (to === "/my") return path === "/my" || path === "/my/"
  return path === to || path.startsWith(`${to}/`)
}

/**
 * 項目の行の横スクロール。スクロールバーを出さないので、マウスでも動かせるように
 * 左右の矢印・縦ホイールでの横移動・開いている項目を見える位置へ寄せる、をまとめる
 */
function useHorizontalScroller(activeKey: string) {
  const ref = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const update = () => {
      setEdges({
        left: element.scrollLeft > 4,
        right:
          element.scrollLeft + element.clientWidth < element.scrollWidth - 4,
      })
    }
    // 縦のホイールを横の移動に変える（はみ出していて、横の入力でないときだけ）
    const onWheel = (event: WheelEvent) => {
      if (element.scrollWidth <= element.clientWidth) return
      if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return
      const atStart = element.scrollLeft <= 0 && event.deltaY < 0
      const atEnd =
        element.scrollLeft + element.clientWidth >= element.scrollWidth - 1 &&
        event.deltaY > 0
      if (atStart || atEnd) return
      event.preventDefault()
      element.scrollLeft += event.deltaY
    }
    update()
    element.addEventListener("scroll", update, { passive: true })
    element.addEventListener("wheel", onWheel, { passive: false })
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => {
      element.removeEventListener("scroll", update)
      element.removeEventListener("wheel", onWheel)
      observer.disconnect()
    }
  }, [])

  // 開いている項目が隠れていたら見える位置へ（後ろの項目を開いたとき、行の先頭のままだと見えない）
  useEffect(() => {
    const element = ref.current
    const active = element?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!element || !active) return
    const left = active.offsetLeft - element.offsetLeft
    if (
      left < element.scrollLeft ||
      left + active.offsetWidth > element.scrollLeft + element.clientWidth
    ) {
      element.scrollTo({ left: Math.max(0, left - 48) })
    }
  }, [activeKey])

  const scrollBy = (direction: -1 | 1) => {
    const element = ref.current
    if (!element) return
    element.scrollBy({
      left: direction * element.clientWidth * 0.6,
      behavior: "smooth",
    })
  }

  return { ref, edges, scrollBy }
}

/**
 * マイページの枠（項目の切り替え）
 * スマホでもパソコンでも同じ 1 行の切り替えにして、横にスクロールできるようにする
 */
export function MyContents(props: Props) {
  const authContext = useContext(AuthContext)
  const location = useLocation()
  const { t: tl, i18n } = useLingui()
  const scroller = useHorizontalScroller(location.pathname)

  if (
    authContext.isLoading ||
    authContext.isNotLoggedIn ||
    !authContext.userId
  ) {
    return null
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      {/* PC のヘッダーは背景がなく、スクロールすると項目の行の上に中身が見えていた */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-20 hidden h-16 bg-background md:block"
      />
      <nav
        aria-label={tl`マイページの項目`}
        className="-mx-2 sticky top-14 z-20 border-b bg-background/90 px-2 backdrop-blur supports-[backdrop-filter]:bg-background/70 md:top-16 md:bg-background md:supports-[backdrop-filter]:bg-background"
      >
        <ul
          ref={scroller.ref}
          className="flex gap-1 overflow-x-auto overscroll-x-contain py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const active = [item.to, ...(item.paths ?? [])].some((to) =>
              isActive(location.pathname, to),
            )
            const Icon = item.icon
            return (
              <li key={item.to} className="shrink-0">
                <Link
                  to={item.to}
                  prefetch="intent"
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 font-medium text-sm transition-colors",
                    active
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" />
                  {i18n._(item.label)}
                </Link>
              </li>
            )
          })}
        </ul>
        {/* 続きがある側をぼかし、パソコンでは矢印で送れるようにする */}
        <ScrollEdge
          side="left"
          isVisible={scroller.edges.left}
          label={tl`前の項目`}
          onClick={() => scroller.scrollBy(-1)}
        />
        <ScrollEdge
          side="right"
          isVisible={scroller.edges.right}
          label={tl`次の項目`}
          onClick={() => scroller.scrollBy(1)}
        />
      </nav>
      {props.outlet}
    </div>
  )
}

function ScrollEdge(props: {
  side: "left" | "right"
  isVisible: boolean
  label: string
  onClick(): void
}) {
  const isLeft = props.side === "left"
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-y-0 flex w-14 items-center transition-opacity",
        isLeft
          ? "left-0 justify-start bg-gradient-to-r from-background via-background/80 to-transparent pl-1"
          : "right-0 justify-end bg-gradient-to-l from-background via-background/80 to-transparent pr-1",
        props.isVisible ? "opacity-100" : "opacity-0",
      )}
      aria-hidden={!props.isVisible}
    >
      <button
        type="button"
        tabIndex={props.isVisible ? 0 : -1}
        aria-label={props.label}
        onClick={props.onClick}
        className={cn(
          "hidden size-8 items-center justify-center rounded-full border bg-background shadow-sm hover:bg-muted sm:flex",
          props.isVisible && "pointer-events-auto",
        )}
      >
        {isLeft ? (
          <ChevronLeftIcon className="size-4" />
        ) : (
          <ChevronRightIcon className="size-4" />
        )}
      </button>
    </div>
  )
}
