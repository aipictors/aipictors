import { HomeForYouShelf } from "~/routes/($lang)._main._index/components/home-for-you-shelf"
import { ShelfTracker } from "~/components/shelf-tracker"
import { useLingui } from "@lingui/react/macro"
import type { FragmentOf } from "gql.tada"
import { type CSSProperties, useMemo } from "react"
import { HomeStyleCreatorsSection } from "~/components/style-creators/style-creators-shelf"
import { TabsContent } from "~/components/ui/tabs"
import { UserModelPickupBanner } from "~/components/user-models/user-model-pickup-banner"
import {
  HOME_PICKS_FILL_COUNT,
  HomePromotionWorksSection,
} from "~/components/work/work-promotion"
import { HomeDailyThemeCard } from "~/routes/($lang)._main._index/components/home-daily-theme-card"
import {
  HomeDeferredSection,
  HomeWorkSectionPlaceholder,
} from "~/routes/($lang)._main._index/components/home-deferred-section"
import {
  HomeModelLinks,
  HomeNewCreators,
  HomeTopCreators,
} from "~/routes/($lang)._main._index/components/home-discovery-links"
import { HomeQuickLinks } from "~/routes/($lang)._main._index/components/home-quick-links"
import { HomeWhatsNewStrip } from "~/routes/($lang)._main._index/components/home-whats-new-strip"
import { HomeQuickPreviewBar } from "~/routes/($lang)._main._index/components/home-quick-preview-bar"
import { HomeSidebar } from "~/routes/($lang)._main._index/components/home-sidebar"
import { HomeTagList } from "~/routes/($lang)._main._index/components/home-tag-list"
import {
  HomeTagWorksPlaceholder,
  HomeTagWorksSection,
  HomeWorksShelf,
} from "~/routes/($lang)._main._index/components/home-tag-works-section"
import { HomeWorksGeneratedSection } from "~/routes/($lang)._main._index/components/home-works-generated-section"
import type { HomePromotionWorkFragment } from "~/routes/($lang)._main._index/components/home-works-users-recommended-section"
import { HomeWorksUsersRecommendedSection } from "~/routes/($lang)._main._index/components/home-works-users-recommended-section"
import type { HomeLoaderData } from "~/routes/($lang)._main._index/home-loader.server"
import type { HomePageState } from "~/routes/($lang)._main._index/hooks/use-home-page-state"
import { useLocale } from "~/hooks/use-locale"
import { CHRISTMAS } from "~/lib/seasonal/christmas"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"

/**
 * 画面の外にある一覧は、近づくまでレイアウト・描画を省く（content-visibility: auto）。
 * スマホではトップの要素の 4 割が最初の画面の外にあり、表示直後のレイアウトが長いタスクになっていた。
 * 高さは描画するまでの仮の値（スマホでの実際の高さ。一度描画すると実際の高さを覚える）
 */
const offscreenSectionProps = (estimatedHeight: number) => ({
  style: {
    contentVisibility: "auto",
    containIntrinsicHeight: `auto ${estimatedHeight}px`,
  } satisfies CSSProperties,
  // 見積もりの高さ。表示のずれ（cls_shift）の記録で実際の高さと比べる（app/utils/cls-attribution.ts）
  "data-cih": String(estimatedHeight),
})

/**
 * 「ホーム」タブの中身
 */
export function HomeFeedTabContent(
  props: Pick<
    HomePageState,
    | "authContext"
    | "isDialogMode"
    | "openWork"
    | "sidebar"
    | "updateHomeSectionWorks"
  > & { data: HomeLoaderData },
) {
  const { t } = useLingui()
  // 日本語以外のページでは、お知らせ（中身は日本の利用者向けが多い）より作品を先に出す
  const isDefaultLocale = useLocale() === DEFAULT_LOCALE
  const {
    authContext,
    data,
    isDialogMode,
    openWork,
    sidebar,
    updateHomeSectionWorks,
  } = props
  const forYouPool = useMemo(
    () => [
      ...data.trendWorks,
      ...data.rankingWorks,
      ...(data.newWorksShelf ?? []),
      ...data.tagWorkRows.flatMap((row) => row.works),
      ...(data.newUserWorksShelf ?? []),
    ],
    [data],
  )

  return (
    <TabsContent value="home" className="m-0 flex flex-col space-y-4">
      {/* 今日のお題を先頭にしたタグの横並び（丸いタブのすぐ下、スマホも PC も） */}
      {(data.dailyTheme || data.hotTags.length > 0) && (
        <HomeTagList
          themeTitle={data.dailyTheme?.title}
          themeEnTitle={data.dailyTheme?.enTitle}
          hotTags={data.hotTags}
        />
      )}
      <div className="block space-y-4 md:flex md:space-x-6 md:space-y-0">
        <div className="flex w-full min-w-0 flex-col space-y-6 md:max-w-[calc(100%_-_286px)] md:space-y-8">
          {/* お知らせ（開催中のイベント・サイトのお知らせ）は一番上（日本語以外はおすすめ作品の下） */}
          {isDefaultLocale && (
            <HomeQuickPreviewBar
              events={data.eventPreviews}
              featuredReleases={data.featuredReleaseList}
              releaseList={data.releaseList}
            />
          )}
          {/* おすすめ作品（先頭に宣伝中の作品を PR の印付きで、残りをおすすめで埋める）とユーザからの推薦は、お知らせのすぐ下で一番目立つ位置に。
              おすすめの先頭の作品をここに使う（その作品は下の推薦・ほかのおすすめには出さない） */}
          <ShelfTracker name="home_picks">
            <HomePromotionWorksSection
              initialWorks={data.promotionPickWorks}
              priorityCount={isDefaultLocale ? 2 : 4}
              compactHeader={!isDefaultLocale}
              fillWorks={(data.promotionFillWorks ?? []).slice(
                0,
                HOME_PICKS_FILL_COUNT,
              )}
            />
          </ShelfTracker>
          {/* クリスマス（12/25 だけ）: クリスマスの作品を、おすすめのすぐ下に大きく 2 段 */}
          {data.christmasWorks && (
            <section id="christmas-works" className="scroll-mt-24 space-y-6">
              <ShelfTracker name="home_christmas_popular">
                <HomeWorksShelf
                  title={t`🎄 クリスマスの人気作品`}
                  description={t`この季節にいいねが集まったクリスマスの作品`}
                  link={CHRISTMAS.tagPath}
                  works={data.christmasWorks.popular}
                  imageWidth={320}
                />
              </ShelfTracker>
              <ShelfTracker name="home_christmas_latest">
                <HomeWorksShelf
                  title={t`🎁 新着のクリスマス作品`}
                  description={t`いま投稿されたばかりのクリスマスの作品`}
                  link={CHRISTMAS.tagPath}
                  works={data.christmasWorks.latest}
                />
              </ShelfTracker>
            </section>
          )}
          {/* 新しくできた機能の紹介は、作品の棚の下に細い 1 行で（トップは作品を見る場所なので上には置かない） */}
          {isDefaultLocale && <HomeWhatsNewStrip />}
          {!isDefaultLocale && (
            <HomeQuickPreviewBar
              events={data.eventPreviews}
              featuredReleases={data.featuredReleaseList}
              releaseList={data.releaseList}
            />
          )}
          {/* おすすめ作品（ユーザからの推薦）。サーバーで取った一覧をすぐ出す（スクロールやログイン確認を待たない） */}
          <HomeWorksUsersRecommendedSection
            works={
              data.promotionWorks as FragmentOf<
                typeof HomePromotionWorkFragment
              >[]
            }
            fillWorks={
              (data.promotionFillWorks ?? []).slice(
                HOME_PICKS_FILL_COUNT,
              ) as FragmentOf<typeof HomePromotionWorkFragment>[]
            }
            onSelect={isDialogMode ? (idx) => openWork(idx) : undefined}
            onWorksLoaded={(works) =>
              updateHomeSectionWorks("recommended", works)
            }
          />
          {/* ここから下はちちぷいのトップと同じく、作品の一覧を何段も続ける（いま人気 → 絵柄で出会う作家 → ランキング → 新着 → タグごと）。
              お題やプランの案内・バナーは作品の一覧の後ろに置く */}
          <ShelfTracker name="home_trend">
          <HomeWorksShelf
            title={t`いま人気`}
            description={t`いま反応が集まっている作品`}
            link="/new-works?view=popular"
            works={data.trendWorks}
            imageWidth={320}
          />
          </ShelfTracker>
          {/* 絵柄で出会う作家: 絵柄やこだわりで選んだ、最近アクティブな作家（ログイン中は好みに近い・まだフォローしていない作家）。
              いろいろな絵柄の作家に出会えるように、ランキングより上に置く */}
          <ShelfTracker name="home_style_creators">
            <HomeStyleCreatorsSection />
          </ShelfTracker>
          {/* あなたへのおすすめ（1 段）。全員共通の HTML はそのままキャッシュし、表示後に作る（ログイン中は学習した並び、
              ログインしていない人はこの端末で見た作品のタグで上の一覧の作品を並べ替える） */}
          <ShelfTracker name="home_for_you">
            <HomeForYouShelf pool={forYouPool} />
          </ShelfTracker>
          {/* 新規クリエイターとその初投稿作品。新規クリエイターは PC では右カラムの新規コメントの上に出すので、ここはスマホだけ */}
          <HomeNewCreators
            className="md:hidden"
            users={sidebar.sidebarNewPostedUsers}
          />
          <ShelfTracker name="home_new_user">
            <HomeWorksShelf
              title={t`新規クリエイターの初投稿作品`}
              description={t`はじめて投稿した人の作品です。いいねで応援しよう`}
              link="/new-works?view=new-user"
              works={data.newUserWorksShelf ?? []}
            />
          </ShelfTracker>
          {/* デイリーランキング（上位 12 件） */}
          {data.rankingWorks.length > 0 && (
            <ShelfTracker name="home_ranking">
            <HomeWorksShelf
              title={t`デイリーランキング（${data.rankingDateText.slice(5)}）`}
              link={`/rankings/${data.rankingDateText}`}
              works={data.rankingWorks}
              showRank
            />
            </ShelfTracker>
          )}
          {/* 新着作品（4 段） */}
          <ShelfTracker name="home_new">
            <HomeWorksShelf
              title={t`新着作品`}
              link="/new-works"
              works={data.newWorksShelf ?? []}
            />
          </ShelfTracker>
          {/* タグごとの作品（今日のお題・人気タグ 5 つ）。loader で取れていれば最初の HTML に入れ、なければ画面に近づいてから読む */}
          <ShelfTracker name="home_tag_rows">
          <div {...offscreenSectionProps(2400)}>
            {data.tagWorkRows.length > 0 ? (
              <HomeTagWorksSection initialRows={data.tagWorkRows} />
            ) : (
              <HomeDeferredSection fallback={<HomeTagWorksPlaceholder />}>
                <HomeTagWorksSection />
              </HomeDeferredSection>
            )}
          </div>
          </ShelfTracker>
          {/* 作品以外の入口（ちちぷいのトップの「モデルから作品をさがす」「おすすめのユーザー」） */}
          <HomeModelLinks />
          <ShelfTracker name="home_top_creators">
            <HomeTopCreators creators={data.topCreators ?? []} />
          </ShelfTracker>
          {/* 今日のお題への参加・ランキング・プランの案内 */}
          <div className="space-y-3">
            {data.dailyTheme && (
              <HomeDailyThemeCard
                theme={{
                  ...data.dailyTheme,
                  firstWork: data.dailyTheme.firstWork ?? null,
                }}
              />
            )}
            <HomeQuickLinks />
          </div>
          {/* 週替わりのピックアップモデル（みんなのモデルの看板） */}
          <UserModelPickupBanner />
          {/* 作品を選んで無料生成（生成への入口。ログインしている人だけ: 未ログインでは中身が取れず、見出しだけ出ていた） */}
          {authContext.isLoggedIn && (
            <div {...offscreenSectionProps(1000)}>
              <HomeDeferredSection
                fallback={
                  <HomeWorkSectionPlaceholder title={t`作品を選んで無料生成`} />
                }
              >
                <HomeWorksGeneratedSection
                  works={[]}
                  dateText={data.awardDateText}
                  onSelect={isDialogMode ? (idx) => openWork(idx) : undefined}
                  onWorksLoaded={(works) =>
                    updateHomeSectionWorks("generated", works)
                  }
                />
              </HomeDeferredSection>
            </div>
          )}
        </div>
        {/* 右カラム（スクロールしても見えるように固定）。PC だけ新しいコメント・人気タグも */}
        <HomeSidebar {...sidebar} recommendedTags={data.recommendedTags} />
      </div>
    </TabsContent>
  )
}
