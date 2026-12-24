import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { useId, useState } from "react"
import { AppAnimatedTabs } from "~/components/app/app-animated-tabs"
import { FirstStepsCard } from "~/components/first-steps-card"
import { HomeInternationalHero } from "~/components/home-international-hero"
import { MarketHomePage } from "~/components/market/market-home-page"
import { marketHomeMeta } from "~/components/market/market-meta"
import { Tabs } from "~/components/ui/tabs"
import { WorkViewerDialog } from "~/components/work/lazy-work-viewer-dialog"
import { META } from "~/config"
import { loadMarketHome } from "~/lib/market/market-home.server"
import { HomeFeedTabContent } from "~/routes/($lang)._main._index/components/home-feed-tab-content"
import {
  HomeFollowTagTabContent,
  HomeFollowUserTabContent,
} from "~/routes/($lang)._main._index/components/home-follow-tab-contents"
import { HomeGuestHero } from "~/routes/($lang)._main._index/components/home-guest-hero"
import { ChristmasHero } from "~/routes/($lang)._main._index/components/christmas/christmas-hero"
import { HomeCoinSaleBanner } from "~/routes/($lang)._main._index/components/home-coin-sale-banner"
import { HomeImportantReleaseBanner } from "~/routes/($lang)._main._index/components/home-important-release-banner"
import { HomeNewTabContent } from "~/routes/($lang)._main._index/components/home-new-tab-content"
import { HomeNewcomerReactionsCard } from "~/routes/($lang)._main._index/components/home-newcomer-reactions-card"
import { HomeRankingTabContent } from "~/routes/($lang)._main._index/components/home-ranking-tab-content"
import { HomeRecommendedTabContent } from "~/routes/($lang)._main._index/components/home-recommended-tab-content"
import { homeLoader } from "~/routes/($lang)._main._index/home-loader.server"
import { useHomePageState } from "~/routes/($lang)._main._index/hooks/use-home-page-state"
import {
  HOME_TAB_PATHS,
  type HomeTab,
} from "~/routes/($lang)._main._index/utils/home-tabs"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction<typeof loader> = (props) => {
  if (props.data && "marketHome" in props.data) {
    return marketHomeMeta(props.params.lang)
  }
  return createMeta(META.HOME, undefined, props.params.lang)
}

/** market.aipictors.com のトップはマーケット（app/lib/market/market-host.ts）。それ以外は Aipictors のトップ */
export async function loader(props: LoaderFunctionArgs) {
  const market = await loadMarketHome(props)
  if (market) return market
  return homeLoader(props)
}

type HomeIndexPageProps = {
  forcedTab?: HomeTab
  /** /new-works として表示している（ページの見出しを変える） */
  isNewWorksPage?: boolean
}

export function HomeIndexPage(props: HomeIndexPageProps = {}) {
  const data = useLoaderData<typeof homeLoader>()

  const { t } = useLingui()
  const checkboxId = useId()

  const state = useHomePageState({ data, forcedTab: props.forcedTab })
  const {
    currentTab,
    displayedWorks,
    followFeedNew,
    handleTabChange,
    hasNextPage,
    internalIsPagination,
    isLoadingMore,
    loadMore,
    workDialog,
  } = state

  const isLoggedIn = state.authContext.isLoggedIn

  // ランキングはページを移らずタブの中で出す（URL は変えない。サーバーの描画では常に閉じている）
  const [isRankingOpen, setIsRankingOpen] = useState(false)
  const shownTab = isRankingOpen ? "ranking" : currentTab
  /** 今のページのタブを押したときは、移動せずにランキングを閉じるだけ（ページのデータを取り直さない） */
  const closeRankingOnSameTab =
    (tab: HomeTab) => (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (isRankingOpen && tab === currentTab) {
        event.preventDefault()
        setIsRankingOpen(false)
        return
      }
      setIsRankingOpen(false)
    }

  if (data === null) {
    return null
  }

  return (
    // ページの本文（読み上げソフトが本文の位置を見つけられるように main で囲む）
    <div className="space-y-4">
      {/* ページの見出し（画面には出さず、検索エンジンと読み上げのために置く） */}
      <h1 className="sr-only">
        {props.isNewWorksPage
          ? t`新着のAIイラスト・AI画像`
          : t`Aipictors（AIピクターズ）- AIイラスト・AI画像の投稿・生成サイト`}
      </h1>
      {data.importantRelease && (
        <HomeImportantReleaseBanner release={data.importantRelease} />
      )}
      {/* クリスマス（12/25 だけ）: 雪・Merry Christmas の演出。ホームのタブだけ */}
      {data.isChristmas && currentTab === "home" && <ChristmasHero />}
      {/* 期間限定のコインセール（絵つきの細い帯。期間外は出ない） */}
      <HomeCoinSaleBanner />
      {isLoggedIn && <HomeNewcomerReactionsCard />}
      {isLoggedIn && <FirstStepsCard variant="inline" />}

      <Tabs
        value={currentTab}
        defaultValue={currentTab}
        onValueChange={handleTabChange}
        className="space-y-3"
      >
        {/* はじめての人への入口は「ホーム」タブだけ（ほかのタブでは作品を上に出す） */}
        {currentTab === "home" && !isRankingOpen && (
          <>
            <HomeInternationalHero />
            <HomeGuestHero />
          </>
        )}
        {/* ヘッダー部分: タブ */}
        <div className="-mx-4 bg-background/98 px-4 py-1">
          <div className="flex items-center justify-between gap-x-3 md:gap-x-6">
            <div className="min-w-0 flex-1">
              <AppAnimatedTabs
                tabs={[
                  {
                    label: t`ホーム`,
                    value: "home",
                    href: HOME_TAB_PATHS.home,
                    onClick: closeRankingOnSameTab("home"),
                  },
                  // フォロー中・お気に入りタグはログインしている人だけ（ログインしていないと中身が無い）
                  ...(isLoggedIn || currentTab === "follow-user"
                    ? [
                        {
                          label: t`フォロー中`,
                          value: "follow-user",
                          href: HOME_TAB_PATHS["follow-user"],
                          onClick: closeRankingOnSameTab("follow-user"),
                          badge:
                            followFeedNew.count > 0 &&
                            currentTab !== "follow-user" ? (
                              <span className="fade-in-0 zoom-in-50 ml-1 inline-flex min-w-5 animate-in items-center justify-center rounded-full bg-clear-bright-blue px-1.5 align-middle font-bold text-[10px] text-white leading-5">
                                {followFeedNew.count >= 100
                                  ? "99+"
                                  : followFeedNew.count}
                              </span>
                            ) : null,
                        },
                      ]
                    : []),
                  {
                    label: t({ message: "おすすめ", context: "For you" }),
                    value: "recommended",
                    href: HOME_TAB_PATHS.recommended,
                    onClick: closeRankingOnSameTab("recommended"),
                  },
                  ...(isLoggedIn || currentTab === "follow-tag"
                    ? [
                        {
                          label: t`お気に入りタグ`,
                          value: "follow-tag",
                          href: HOME_TAB_PATHS["follow-tag"],
                          onClick: closeRankingOnSameTab("follow-tag"),
                        },
                      ]
                    : []),
                  {
                    label: t({ message: "ランキング", context: "Ranking" }),
                    value: "ranking",
                  },
                  {
                    label: t`新着`,
                    value: "new",
                    href: HOME_TAB_PATHS.new,
                    onClick: closeRankingOnSameTab("new"),
                  },
                ]}
                value={shownTab}
                onChange={(tab) => {
                  if (tab === "ranking") {
                    setIsRankingOpen(true)
                    return
                  }
                  handleTabChange(tab)
                }}
                variant="pill"
              />
            </div>
          </div>
        </div>
        {/* ---------------------- タブ: ランキング（ページを移らずに出す） ---------------------- */}
        {isRankingOpen && <HomeRankingTabContent />}
        {/* ランキングを開いている間も、元のタブの中身は消さずに隠す（戻ったときに読み直さない） */}
        <div className={isRankingOpen ? "hidden" : "contents"}>
          {/* ---------------------- タブ: ホーム（推薦・ランキングなどの欄） ---------------------- */}
          <HomeFeedTabContent {...state} data={data} />
          {/* ---------------------- タブ: おすすめ ---------------------- */}
          <HomeRecommendedTabContent {...state} data={data} />
          {/* ---------------------- タブ: 新着・人気 ---------------------- */}
          <HomeNewTabContent {...state} checkboxId={checkboxId} data={data} />
          {/* ---------------------- タブ: フォロー中のユーザ ---------------------- */}
          <HomeFollowUserTabContent {...state} />
          {/* ---------------------- タブ: お気に入りタグ ---------------------- */}
          <HomeFollowTagTabContent {...state} />
        </div>
      </Tabs>

      {/* ────────── 作品ダイアログ ────────── */}
      {workDialog.isOpen && workDialog.workId && (
        <WorkViewerDialog
          works={displayedWorks}
          startWorkId={workDialog.workId}
          onClose={workDialog.closeDialog}
          loadMore={!internalIsPagination ? loadMore : undefined}
          hasNextPage={hasNextPage}
          isLoadingMore={isLoadingMore}
        />
      )}
    </div>
  )
}

export default function Index() {
  const data = useLoaderData<typeof loader>()
  if ("marketHome" in data) {
    return <MarketHomePage initial={data.marketHome} />
  }
  return <HomeIndexPage forcedTab="home" />
}

export const headers: HeadersFunction = ({ loaderHeaders }) => ({
  "Cache-Control":
    loaderHeaders.get("Cache-Control") ??
    "no-store, no-cache, must-revalidate, max-age=0",
})
