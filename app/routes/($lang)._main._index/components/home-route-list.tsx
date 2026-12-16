import { gql, useLazyQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { useLocation, useNavigation } from "@remix-run/react"
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronUpIcon,
  Loader2Icon,
  MenuIcon,
} from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { LocaleSwitcherButton } from "~/components/locale-switcher"
import { PlanLogoBadge } from "~/components/plan-logo-badge"
import {
  SidebarNavigationButton,
  sidebarItemClassName,
} from "~/components/sidebar-navigation-button"
import { SnsIconLink } from "~/components/sns-icon"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import { useSidebar } from "~/contexts/sidebar-context"
import { useLiteOffer } from "~/hooks/use-lite-offer"
import { usePlusStatus } from "~/hooks/use-plus-status"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { getHomeNavigationSections } from "~/routes/($lang)._main._index/components/home-navigation-sections"
import {
  trackGrowthEvent,
  trackGrowthEventOnce,
} from "~/utils/track-growth-event"

type Props = {
  title?: string
  onClickMenuItem?: () => void
}

export function HomeRouteList({ title: propTitle, onClickMenuItem }: Props) {
  const authContext = useContext(AuthContext)
  const [loadViewerModerator, { data: viewerData }] = useLazyQuery(
    viewerIsModeratorQuery,
    {
      fetchPolicy: "network-only",
      nextFetchPolicy: "cache-first",
      errorPolicy: "all",
    },
  )
  const navigation = useNavigation()
  const location = useLocation()
  const { t: tl, i18n } = useLingui()
  const { sidebarState, toggleSidebar, minimizeSidebar } = useSidebar()
  // 「その他」（お知らせ・使い方ガイドなど）は最初から開いておく（閉じていると使い方ガイドが見つからない）
  const [isExtraMenuOpen, setIsExtraMenuOpen] = useState(true)
  const plusStatus = usePlusStatus()
  const liteOffer = useLiteOffer().offer
  const isPlusNavVisible =
    sidebarState !== "minimal" &&
    (plusStatus === "guest" || plusStatus === "free")

  // PC のメニューにプランの入口が出た回数（ブラウザを開いている間に 1 回。スマホ幅ではメニューが隠れているので数えない）
  useEffect(() => {
    if (!isPlusNavVisible) return
    if (!window.matchMedia("(min-width: 768px)").matches) return
    trackGrowthEventOnce("plus_nav_view", "sidebar")
  }, [isPlusNavVisible])

  useEffect(() => {
    if (authContext.isLoading || authContext.isNotLoggedIn) {
      return
    }

    void loadViewerModerator()
  }, [authContext.isLoading, authContext.isNotLoggedIn, loadViewerModerator])

  const isModerator =
    authContext.isLoggedIn &&
    viewerData?.viewer?.id === authContext.userId &&
    viewerData.viewer.isModerator

  const sensitivePath = /\/r($|\/)/.test(location.pathname)
  const isSensitive = sensitivePath
  const title = propTitle ?? "Aipictors"

  const getSensitiveLink = (path: string) =>
    /^\/r($|\s)/.test(path) ? "" : sensitivePath ? `/r${path}` : path

  const closeHeaderMenu = () => onClickMenuItem?.()

  const isExpanded = sidebarState === "expanded"

  // ロゴと三本線は、メニューの開閉・最小化で動かない（どの状態でも同じ場所に固定）
  const brand = (
    <div className="fixed top-4 left-7 z-[61] hidden h-10 items-center gap-1 md:flex">
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleSidebar}
        aria-label={tl`メニューの表示を切り替える`}
        aria-expanded={isExpanded}
        className="icon-motion size-10 rounded-lg hover:bg-muted"
      >
        <MenuIcon className="size-5" />
      </Button>
      <Link
        to={sensitivePath ? "/r" : "/"}
        className="flex h-10 items-center gap-2 rounded-lg px-2 transition-colors hover:bg-muted"
      >
        {navigation.state === "loading" ? (
          <Loader2Icon className="size-8 animate-spin" />
        ) : (
          <img
            src="/icon.svg"
            className="size-8 rounded-full"
            alt=""
            width={40}
            height={40}
          />
        )}
        <span className="whitespace-nowrap font-bold text-xl">{title}</span>
        <PlanLogoBadge />
      </Link>
    </div>
  )

  // 最小化状態ではメニューを出さない（三本線で開く）
  if (sidebarState === "minimal") {
    return brand
  }

  return (
    <>
      {brand}
      <div
        className={cn(
          "fixed top-16 bottom-0 hidden flex-col overflow-y-auto overflow-x-hidden bg-background px-2 pt-2 transition-[width] duration-200 [scrollbar-width:thin] sm:z-30 md:z-[60] md:flex",
          // aip-sidebar-expanded: たたむ人には描画前に隠す目印（app/utils/sidebar-state.ts）
          isExpanded ? "aip-sidebar-expanded-panel w-[232px]" : "w-20",
        )}
      >
        {/* Navigation Items（PC のサイドバーとスマホのメニューで共通の項目） */}
        {getHomeNavigationSections({
          isSensitive,
          isModerator: !!isModerator,
          plusStatus,
          liteOffer,
        }).map((section) => {
          const isOpen = !section.isCollapsible || isExtraMenuOpen
          return (
            <div key={section.key} className="space-y-0.5">
              {section.title &&
                (isExpanded ? (
                  section.isCollapsible ? (
                    <button
                      type="button"
                      onClick={() => setIsExtraMenuOpen((prev) => !prev)}
                      className="mt-3 mr-1 ml-3 flex w-[calc(100%-1rem)] items-center justify-between rounded-lg px-2.5 py-1.5 font-semibold text-[11px] text-muted-foreground tracking-wide transition-colors hover:bg-muted hover:text-foreground"
                      aria-expanded={isExtraMenuOpen}
                    >
                      <span>{i18n._(section.title)}</span>
                      {isExtraMenuOpen ? (
                        <ChevronUpIcon className="size-3.5" />
                      ) : (
                        <ChevronDownIcon className="size-3.5" />
                      )}
                    </button>
                  ) : (
                    <p className="mt-3 ml-3 px-2.5 py-1.5 font-semibold text-[11px] text-muted-foreground tracking-wide">
                      {i18n._(section.title)}
                    </p>
                  )
                ) : (
                  <div className="my-2 ml-3 w-10 border-t" />
                ))}
              {(isOpen || !isExpanded) &&
                section.items.map((item) => (
                  <SidebarNavigationButton
                    key={item.key}
                    href={item.href}
                    icon={item.icon}
                    isExternal={item.isExternal}
                    badge={item.badge ? i18n._(item.badge) : undefined}
                    isAccent={item.isAccent}
                    onClick={() => {
                      if (item.growthEvent) {
                        trackGrowthEvent(item.growthEvent, "sidebar")
                      }
                      closeHeaderMenu()
                    }}
                  >
                    {i18n._(item.label)}
                  </SidebarNavigationButton>
                ))}
            </div>
          )
        })}

        <div className="pb-2" />

        {/* 閉じているとき: メニューごと隠すボタン */}
        {!isExpanded && (
          <div className="mt-auto pb-3">
            <button
              type="button"
              onClick={minimizeSidebar}
              aria-label={tl`メニューを閉じる`}
              title={tl`メニューを閉じる`}
              className={cn(
                "icon-motion",
                sidebarItemClassName(false),
                "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <ChevronLeftIcon className="size-5" />
            </button>
          </div>
        )}

        {/* Footer */}
        {isExpanded && (
          <footer className="mt-auto">
            <div className="ml-3 flex flex-col space-y-3 px-2.5 pt-3 pb-4">
              <div className="flex items-center gap-2">
                <Link
                  target="_blank"
                  rel="noopener noreferrer"
                  to="https://apps.apple.com/jp/app/aipictors-ai%E3%83%94%E3%82%AF%E3%82%BF%E3%83%BC%E3%82%BA/id6466581636"
                >
                  <img
                    src="/apple/download.svg"
                    alt={tl`App Store からダウンロード`}
                    className="h-8 w-auto"
                    width={109}
                    height={40}
                    loading="lazy"
                    decoding="async"
                  />
                </Link>
                <Link
                  target="_blank"
                  rel="noopener noreferrer"
                  to="https://play.google.com/store/apps/details?id=com.aipictors.app&hl=ja"
                >
                  <img
                    src="/google/download.png"
                    alt={tl`Google Play で手に入れよう`}
                    className="h-10 w-auto"
                    width={646}
                    height={250}
                    loading="lazy"
                    decoding="async"
                  />
                </Link>
              </div>

              {/* SNSアイコン */}
              <div className="flex items-center gap-x-2">
                <SnsIconLink url="https://x.com/AIPICTORS" />
                <SnsIconLink url="https://discord.gg/7jA2MmtvtR" />
                <SnsIconLink url="https://github.com/aipictors" />
              </div>

              <LocaleSwitcherButton className="self-start" />
              <div className="flex flex-wrap gap-x-3 text-muted-foreground text-xs [&>a]:inline-flex [&>a]:min-h-6 [&>a]:items-center">
                <Link className="hover:text-foreground" to="/contact">
                  {tl`お問い合わせ`}
                </Link>
                <Link className="hover:text-foreground" to="/terms">
                  {tl({ message: "利用規約", context: "Terms" })}
                </Link>
                <Link className="hover:text-foreground" to="/privacy">
                  {tl`プライバシーポリシー`}
                </Link>
              </div>
              <p className="text-muted-foreground text-xs">
                ©2026 Aipictors Co.,Ltd.
              </p>
            </div>
          </footer>
        )}
      </div>
    </>
  )
}

const viewerIsModeratorQuery = gql`
  query HomeRouteListViewerIsModerator {
    viewer {
      id
      isModerator
    }
  }
`
