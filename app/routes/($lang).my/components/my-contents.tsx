import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import {
  BanknoteIcon,
  BellIcon,
  BookmarkIcon,
  CalendarDaysIcon,
  EyeIcon,
  FolderIcon,
  HandCoinsIcon,
  HeartIcon,
  HistoryIcon,
  HomeIcon,
  ImageIcon,
  LibraryIcon,
  ThumbsUpIcon,
} from "lucide-react"
import { useContext } from "react"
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
  {
    to: "/requests/manage",
    label: msg`リクエスト`,
    icon: HandCoinsIcon,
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
 * マイページの枠（項目の切り替え）
 * スマホでもパソコンでも同じ 1 行の切り替えにして、横にスクロールできるようにする
 */
export function MyContents(props: Props) {
  const authContext = useContext(AuthContext)
  const location = useLocation()
  const { t: tl, i18n } = useLingui()

  if (
    authContext.isLoading ||
    authContext.isNotLoggedIn ||
    !authContext.userId
  ) {
    return null
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      <nav
        aria-label={tl`マイページの項目`}
        className="-mx-2 sticky top-16 z-20 border-b bg-background/90 px-2 backdrop-blur supports-[backdrop-filter]:bg-background/70"
      >
        <ul className="flex gap-1 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV_ITEMS.map((item) => {
            const active = isActive(location.pathname, item.to)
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
      </nav>
      {props.outlet}
    </div>
  )
}
