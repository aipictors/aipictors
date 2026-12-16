import { gql, useLazyQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { useLocation, useNavigation } from "@remix-run/react"
import { ChevronDownIcon, ChevronUpIcon, Loader2Icon } from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { LocaleSwitcherButton } from "~/components/locale-switcher"
import { SnsIconLink } from "~/components/sns-icon"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import { useLiteOffer } from "~/hooks/use-lite-offer"
import { usePlusStatus } from "~/hooks/use-plus-status"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { HomeHeaderNotLoggedInMenu } from "~/routes/($lang)._main._index/components/home-header-not-logged-in-menu"
import { HomeMenuNavigationButton } from "~/routes/($lang)._main._index/components/home-menu-navigation-button"
import { getHomeNavigationSections } from "~/routes/($lang)._main._index/components/home-navigation-sections"
import {
  trackGrowthEvent,
  trackGrowthEventOnce,
} from "~/utils/track-growth-event"

type Props = {
  title?: string
  onClickMenuItem?: () => void
}

export function HomeMenuRouteList({
  title: propTitle,
  onClickMenuItem,
}: Props) {
  const authContext = useContext(AuthContext)
  const [loadViewerModerator, { data: viewerData }] = useLazyQuery(
    viewerIsModeratorQuery,
    {
      fetchPolicy: "network-only",
      nextFetchPolicy: "cache-first",
      errorPolicy: "all",
    },
  )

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

  const navigation = useNavigation()

  const location = useLocation()

  const navigate = useNavigate()

  const { t: tl, i18n } = useLingui()
  // 「その他」（お知らせ・使い方ガイドなど）は最初から開いておく（閉じていると使い方ガイドが見つからない）
  const [isExtraMenuOpen, setIsExtraMenuOpen] = useState(true)
  const plusStatus = usePlusStatus()
  const liteOffer = useLiteOffer().offer
  const isPlusNavVisible = plusStatus === "guest" || plusStatus === "free"

  // メニューを開いてプランの入口が出た回数（ブラウザを開いている間に 1 回）
  useEffect(() => {
    if (isPlusNavVisible) trackGrowthEventOnce("plus_nav_view", "mobile_menu")
  }, [isPlusNavVisible])

  const sensitivePath = /\/r($|\/)/.test(location.pathname)

  const isSensitive = sensitivePath

  const title = propTitle ?? "Aipictors"

  const getSensitiveLink = (path: string) =>
    /^\/r($|\s)/.test(path) ? "" : sensitivePath ? `/r${path}` : path

  const closeHeaderMenu = () => onClickMenuItem?.()

  return (
    <div className="flex h-full w-full flex-col space-y-1 overflow-y-auto bg-background px-2 pt-4">
      {/* Logo ----------------------------------------------------- */}
      <div className="mb-4 flex justify-start">
        <Button
          variant="ghost"
          className="flex items-center space-x-2 p-0 md:p-2"
          onClick={() => navigate(sensitivePath ? "/r" : "/")}
        >
          {navigation.state === "loading" ? (
            <Loader2Icon className="size-8 animate-spin" />
          ) : (
            <img
              src="/icon.svg"
              className="m-auto size-8 rounded-full md:pb-2 lg:mr-2 lg:pb-2"
              alt="Avatar"
              width={40}
              height={40}
            />
          )}
          <span className="inline font-bold text-xl">{title}</span>
        </Button>
      </div>

      {/* Main nav（PC のサイドバーと共通の項目） ------------------- */}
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
              (section.isCollapsible ? (
                <button
                  type="button"
                  onClick={() => setIsExtraMenuOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between px-3 pt-4 pb-1 font-semibold text-[11px] text-muted-foreground tracking-wide"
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
                <p className="px-3 pt-4 pb-1 font-semibold text-[11px] text-muted-foreground tracking-wide">
                  {i18n._(section.title)}
                </p>
              ))}
            {isOpen &&
              section.items.map((item) =>
                item.isExternal ? (
                  <Link
                    key={item.key}
                    className="flex items-center rounded-md px-3 py-2 font-medium text-muted-foreground text-sm transition-colors hover:bg-muted/20 hover:text-foreground"
                    to={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={closeHeaderMenu}
                  >
                    <item.icon className="size-5 shrink-0" />
                    <span className="ml-3">{i18n._(item.label)}</span>
                  </Link>
                ) : (
                  <HomeMenuNavigationButton
                    key={item.key}
                    href={item.href}
                    icon={item.icon}
                    badge={item.badge ? i18n._(item.badge) : undefined}
                    isAccent={item.isAccent}
                    onClick={() => {
                      if (item.growthEvent) {
                        trackGrowthEvent(item.growthEvent, "mobile_menu")
                      }
                      closeHeaderMenu()
                    }}
                  >
                    {i18n._(item.label)}
                  </HomeMenuNavigationButton>
                ),
              )}
          </div>
        )
      })}

      {/* 未ログインの表示の設定（テーマなど。言語はヘッダーの地球のアイコン） */}
      {authContext.isNotLoggedIn && (
        <div className="pt-3">
          <HomeHeaderNotLoggedInMenu variant="row" />
        </div>
      )}

      <div className="pb-4" />

      {/* Footer --------------------------------------------------- */}
      <footer className="mt-auto">
        <div className="flex flex-col space-y-2 p-2">
          <div className="flex items-center space-x-2">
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

          {/* フッターコンテンツ */}
          <div className="space-y-3 pt-2">
            <LocaleSwitcherButton />
            {/* ナビゲーションリンク */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-xs [&>a]:inline-flex [&>a]:min-h-6 [&>a]:items-center">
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

            {/* SNSアイコン */}
            <div className="flex items-center gap-x-2">
              <SnsIconLink url="https://x.com/AIPICTORS" />
              <SnsIconLink url="https://discord.gg/7jA2MmtvtR" />
              <SnsIconLink url="https://github.com/aipictors" />
            </div>

            {/* コピーライト */}
            <p className="text-xs opacity-70">©2026 Aipictors Co.,Ltd.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

const viewerIsModeratorQuery = gql`
  query HomeMenuRouteListViewerIsModerator {
    viewer {
      id
      isModerator
    }
  }
`
