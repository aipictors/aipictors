import type { LucideIcon } from "lucide-react"
import {
  ScanEye,
  BarChart3,
  Headset,
  Coins,
  ChevronDown,
  Gift,
  GripVertical,
  History,
  House,
  ImageIcon,
  LayoutGrid,
  Megaphone,
  MessageSquareWarning,
  ShieldAlert,
  Search,
  Shield,
  Boxes,
  Cpu,
  Flag,
  Gavel,
  Users,
  Wallet,
} from "lucide-react"
import { gql, useQuery } from "@apollo/client/index"
import { useLocation } from "@remix-run/react"
import { Link } from "~/lib/app/locale-router"
import { type CSSProperties, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from "react"
import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Separator } from "~/components/ui/separator"
import { AuthContext } from "~/contexts/auth-context"

type AdminNavItem = {
  href: string
  title: string
  description: string
  icon: LucideIcon
}

const adminNavItems: readonly AdminNavItem[] = [
  {
    href: "/admin",
    title: "ダッシュボード",
    description: "管理メニューの入口",
    icon: LayoutGrid,
  },
  {
    href: "/admin/analytics",
    title: "分析",
    description: "売上・会員・PV・流入元の推移",
    icon: BarChart3,
  },
  {
    href: "/admin/costs",
    title: "維持費の内訳",
    description: "GPU サーバー・サービス別の月の維持費",
    icon: Wallet,
  },
  {
    href: "/admin/support",
    title: "お問い合わせ",
    description: "AI から引き継いだ相談に返事する",
    icon: Headset,
  },
  {
    href: "/admin/copyright",
    title: "著作権の申請",
    description: "権利者の申請・異議申し立ての確認",
    icon: Gavel,
  },
  {
    href: "/admin/comments",
    title: "コメント審査",
    description: "通報・異議申し立ての確認",
    icon: MessageSquareWarning,
  },
  {
    href: "/admin/moderation",
    title: "BAN状況",
    description: "自動の非表示・違反・停止の確認と解除",
    icon: Gavel,
  },
  {
    href: "/admin/users",
    title: "ユーザ管理",
    description: "コメントBAN・投稿BAN",
    icon: Users,
  },
  {
    href: "/admin/works",
    title: "作品管理",
    description: "非公開処理・理由通知",
    icon: ImageIcon,
  },
  {
    href: "/admin/coins",
    title: "コイン操作",
    description: "全体・プラン別の一括付与と減少",
    icon: Coins,
  },
  {
    href: "/admin/coin-histories",
    title: "コイン履歴",
    description: "ユーザ別の消費・付与・失効を確認",
    icon: History,
  },
  {
    href: "/admin/gacha",
    title: "ガチャ",
    description: "景品一覧と確率・天井のシミュレーション",
    icon: Gift,
  },
  {
    href: "/admin/releases/new",
    title: "お知らせ追加",
    description: "microCMS と Discord に同時投稿",
    icon: Megaphone,
  },
  {
    href: "/admin/reports",
    title: "作品通報一覧",
    description: "通報理由と対象作品を確認",
    icon: ShieldAlert,
  },
  {
    href: "/admin/auto-moderation",
    title: "画像の自動判定",
    description: "自動で区分を変えた作品・確認待ち・判定違いの連絡",
    icon: ScanEye,
  },
  {
    href: "/admin/user-models",
    title: "みんなのモデル",
    description: "週替わりのピックアップ・X の下書き・通報されたモデル",
    icon: Boxes,
  },
  {
    href: "/admin/user-events",
    title: "ユーザー主催のお題",
    description: "通報されたお題を確認・非表示",
    icon: Flag,
  },
  {
    href: "/admin/ai-models",
    title: "追加されたモデル",
    description: "投稿画面で利用者が追加した使用AIの非表示・統合",
    icon: Cpu,
  },
] as const

type Props = {
  title: string
  description: string
  icon?: LucideIcon
  children: ReactNode
}

export function AdminPageShell(props: Props) {
  const location = useLocation()
  const authContext = useContext(AuthContext)
  const HeaderIcon = props.icon ?? Shield
  const [menuQuery, setMenuQuery] = useState("")
  // スマホではメニューを畳んでおき、ページの中身を先に見せる
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [sidebarWidth, setSidebarWidth] = useState(320)
  const [isResizing, setIsResizing] = useState(false)
  const dragStateRef = useRef<{ startX: number; startWidth: number }>({
    startX: 0,
    startWidth: 320,
  })

  const filteredNavItems = useMemo(() => {
    const normalizedQuery = menuQuery.trim().toLowerCase()

    if (normalizedQuery.length === 0) {
      return adminNavItems
    }

    return adminNavItems.filter((item) => {
      return [item.title, item.description, item.href]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery)
    })
  }, [menuQuery])

  const { data: viewerData } = useQuery(adminShellViewerQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
  })

  const { data: badgeData } = useQuery(adminShellBadgeQuery, {
    skip:
      authContext.isLoading ||
      authContext.isNotLoggedIn ||
      !viewerData?.viewer?.isModerator,
    fetchPolicy: "network-only",
  })

  const badgeMap = useMemo(() => {
    const map = new Map<string, number>()

    const commentCount = badgeData?.adminCommentModerationItemsCount ?? 0
    const workReportCount = badgeData?.adminWorkReportsCount ?? 0

    if (commentCount > 0) {
      map.set("/admin/comments", commentCount)
    }

    if (workReportCount > 0) {
      map.set("/admin/reports", workReportCount)
    }

    return map
  }, [badgeData])

  useEffect(() => {
    const savedWidth = window.localStorage.getItem("admin-sidebar-width")
    if (!savedWidth) {
      return
    }

    const parsedWidth = Number.parseInt(savedWidth, 10)
    if (Number.isFinite(parsedWidth)) {
      setSidebarWidth(Math.min(480, Math.max(0, parsedWidth)))
    }
  }, [])

  useEffect(() => {
    if (!isResizing) {
      return
    }

    const handlePointerMove = (event: MouseEvent) => {
      const nextWidth =
        dragStateRef.current.startWidth + (event.clientX - dragStateRef.current.startX)
      const clampedWidth = Math.min(480, Math.max(0, nextWidth))
      setSidebarWidth(clampedWidth)
    }

    const handlePointerUp = () => {
      setIsResizing(false)
      window.localStorage.setItem("admin-sidebar-width", String(sidebarWidth))
    }

    document.body.style.cursor = "col-resize"
    document.body.style.userSelect = "none"
    window.addEventListener("mousemove", handlePointerMove)
    window.addEventListener("mouseup", handlePointerUp)

    return () => {
      document.body.style.cursor = ""
      document.body.style.userSelect = ""
      window.removeEventListener("mousemove", handlePointerMove)
      window.removeEventListener("mouseup", handlePointerUp)
    }
  }, [isResizing, sidebarWidth])

  const startResize = (event: React.MouseEvent<HTMLButtonElement>) => {
    dragStateRef.current = {
      startX: event.clientX,
      startWidth: sidebarWidth,
    }
    setIsResizing(true)
  }

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#11182a_0%,#182235_100%)] text-slate-100">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-2 py-2 sm:gap-6 sm:px-4 sm:py-4 lg:flex-row lg:px-6 lg:py-6">
        <aside
          className="w-full overflow-hidden rounded-2xl border border-white/10 bg-slate-950/35 p-2 backdrop-blur sm:rounded-[28px] lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)] lg:w-[var(--admin-sidebar-width)] lg:min-w-0 lg:max-w-[480px] lg:overflow-auto lg:p-4"
          style={{ "--admin-sidebar-width": `${sidebarWidth}px` } as CSSProperties}
        >
          <button
            type="button"
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-200 active:bg-white/10 lg:hidden"
          >
            <span className="flex items-center gap-2">
              <LayoutGrid className="size-4 text-cyan-300" />
              管理メニュー
            </span>
            <ChevronDown
              className={`size-4 text-slate-400 transition ${isMenuOpen ? "rotate-180" : ""}`}
            />
          </button>
          <div className={isMenuOpen ? "p-2 lg:p-0" : "hidden lg:block"}>
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={menuQuery}
                onChange={(event) => setMenuQuery(event.target.value)}
                placeholder="メニューを検索"
                className="border-white/10 bg-white/5 pl-9 text-slate-200"
              />
            </div>
            <p className="text-xs text-slate-400">モデレーター専用メニュー</p>
          </div>

          <Separator className="my-4 bg-white/10" />

          <div className="mb-4">
            <Button
              asChild
              variant="outline"
              className="w-full justify-start gap-2 border-cyan-400/25 bg-cyan-500/10 text-cyan-100 hover:bg-cyan-500/20"
            >
              <Link to="/">
                <House className="size-4" />
                トップページへ
              </Link>
            </Button>
          </div>

          <nav className="space-y-3">
            {filteredNavItems.map((item) => {
              const Icon = item.icon
              const isCurrent =
                item.href === "/admin"
                  ? location.pathname === "/admin"
                  : location.pathname.startsWith(item.href)

              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={[
                    "flex items-center gap-3 rounded-3xl border px-4 py-4 transition",
                    isCurrent
                      ? "border-indigo-300/40 bg-indigo-500/20 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]"
                      : "border-white/10 bg-white/5 hover:bg-white/10",
                  ].join(" ")}
                >
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <Icon className="size-5 text-slate-100" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-medium text-sm text-white">
                      <span>{item.title}</span>
                      {badgeMap.get(item.href) ? (
                        <Badge className="bg-rose-500 text-white hover:bg-rose-500">
                          {badgeMap.get(item.href)}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="text-xs text-slate-400">{item.description}</div>
                  </div>
                </Link>
              )
            })}

            {filteredNavItems.length === 0 && (
              <div className="rounded-3xl border border-dashed border-white/10 bg-white/5 px-4 py-6 text-sm text-slate-400">
                一致するメニューがありません。
              </div>
            )}
          </nav>
          </div>
        </aside>

        <button
          type="button"
          aria-label="左メニューの幅を調整"
          onMouseDown={startResize}
          className="hidden h-[calc(100vh-2rem)] w-3 shrink-0 cursor-col-resize items-center justify-center self-start rounded-full border border-white/10 bg-white/5 text-slate-400 transition hover:bg-white/10 lg:sticky lg:top-4 lg:flex"
        >
          <GripVertical className="size-4" />
        </button>

        <main className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-slate-950/25 p-3 backdrop-blur sm:rounded-[28px] sm:p-6">
          <div className="flex flex-col gap-4 border-b border-white/10 pb-3 sm:pb-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2 sm:gap-3">
                <HeaderIcon className="size-5 text-cyan-300 sm:size-7" />
                <h1 className="font-bold text-xl tracking-tight sm:text-3xl">{props.title}</h1>
                <Badge variant="secondary" className="bg-white/10 text-slate-200">
                  noindex
                </Badge>
              </div>
              <p className="text-xs text-slate-400 sm:text-sm">{props.description}</p>
            </div>

            <Button
              asChild
              variant="outline"
              className="hidden border-cyan-400/25 bg-cyan-500/10 text-cyan-100 hover:bg-cyan-500/20 md:inline-flex"
            >
              <Link to="/">
                <House className="mr-2 size-4" />
                トップページへ
              </Link>
            </Button>
          </div>

          <div className="space-y-6 py-4 sm:py-8">{props.children}</div>
        </main>
      </div>
    </div>
  )
}

const adminShellViewerQuery = gql`
  query AdminShellViewer {
    viewer {
      id
      isModerator
    }
  }
`

const adminShellBadgeQuery = gql`
  query AdminShellBadges {
    adminCommentModerationItemsCount
    adminWorkReportsCount(onlyUnhandled: true)
  }
`