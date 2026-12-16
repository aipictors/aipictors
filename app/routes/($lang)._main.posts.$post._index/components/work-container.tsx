import { recordTasteView } from "~/utils/local-taste"
import { ServerHtmlSlot, useSsrOnlyData } from "~/lib/ssr-only-data"
import { useLingui } from "@lingui/react/macro"
import { useMutation, useQuery } from "@apollo/client/index"
import { useLocation } from "@remix-run/react"
import { type FragmentOf, graphql } from "gql.tada"
import { ChevronRightIcon } from "lucide-react"
import { useContext, useEffect, useMemo, useRef } from "react"
import { AdSlot } from "~/components/ads/ad-slot"
import { CrossPlatformTooltip } from "~/components/cross-platform-tooltip"
import { PlusUpsellCard } from "~/components/plus-upsell-card"
import { FollowSuggestions } from "~/components/user/follow-suggestions"
import { config } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { NO_VIEW_CONTEXT, useCountWorkView } from "~/hooks/use-count-work-view"
import { useLayoutVariant } from "~/hooks/use-layout-variant"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import {
  HomeAwardWorksSection,
  homeAwardWorksQuery,
} from "~/routes/($lang)._main._index/components/home-award-works"
import { HomeNewCommentsSection } from "~/routes/($lang)._main._index/components/home-new-comments"
import { WorkAlbumCard } from "~/routes/($lang)._main.posts.$post._index/components/work-album-card"
import {
  userSettingFragment,
  WorkArticle,
  workArticleFragment,
} from "~/routes/($lang)._main.posts.$post._index/components/work-article"
import { WorkCommentList } from "~/routes/($lang)._main.posts.$post._index/components/work-comment-list"
import {
  WORK_COMMENTS_SSR_KEY,
  type WorkCommentsData,
} from "~/routes/($lang)._main.posts.$post._index/utils/work-comments-ssr"
import {
  WORK_COMMENTS_ELEMENT_ID,
  WorkCommentJumpButton,
} from "~/routes/($lang)._main.posts.$post._index/components/work-comment-jump-button"
import { WorkDiscoverySections } from "~/routes/($lang)._main.posts.$post._index/components/work-discovery-sections"
import { WorkDiscoverySlot } from "~/routes/($lang)._main.posts.$post._index/components/work-discovery-slot"
import { WorkLazySection } from "~/routes/($lang)._main.posts.$post._index/components/work-lazy-section"
import { WorkPrevNextBar } from "~/routes/($lang)._main.posts.$post._index/components/work-prev-next-bar"
import { WorkAuthorWorksSection } from "~/routes/($lang)._main.posts.$post._index/components/work-related-list"
import { WorkTagsWorks } from "~/routes/($lang)._main.posts.$post._index/components/work-tags-works"
import { WorkUser } from "~/routes/($lang)._main.posts.$post._index/components/work-user"
import {
  newCommentsQuery,
  workCommentsQuery,
} from "~/routes/($lang)._main.posts.$post._index/route"
import {
  nextCommentsRetryDelay,
  pickShownComments,
} from "~/routes/($lang)._main.posts.$post._index/utils/comments-fallback"
import { mergeWorkViewerState } from "~/routes/($lang)._main.posts.$post._index/utils/merge-work-viewer-state"
import type {
  WorkDiscovery,
  WorkDiscoveryTarget,
} from "~/routes/($lang)._main.posts.$post._index/utils/work-discovery"
import { getJstDate } from "~/utils/jst-date"
import { withIconUrlFallback } from "~/utils/with-icon-url-fallback"

/** 作者の他の作品に出す年齢種別（作品ページと一緒に読む分と同じ） */
const AUTHOR_WORKS_RATINGS: ("G" | "R15" | "R18" | "R18G")[] = ["G", "R15"]

type Props = {
  post: string
  work: FragmentOf<typeof workArticleFragment> | null
  /** 下の一覧（loader で取った分）。なければ従来どおりブラウザでタグのおすすめを読む */
  discovery?: WorkDiscovery
  /** 下の一覧を選ぶための作品の情報（一覧はブラウザで取り直す。components/work-discovery-slot.tsx） */
  discoveryTarget?: WorkDiscoveryTarget
}

/**
 * 作品詳細情報
 */
export function WorkContainer(props: Props) {
  const authContext = useContext(AuthContext)

  const isWorkOwner =
    !authContext.isLoading &&
    authContext.userId !== null &&
    authContext.userId !== undefined &&
    props.work?.user !== null &&
    authContext.userId === props.work?.user.id

  // 右の列（広告・新着コメント・受賞作品）は PC でしか出ないので、スマホでは取得しない
  const { showDesktop } = useLayoutVariant()

  // 全体を取り直すのは、ローダーで取れない作品と自分の作品（非公開のプロンプトなど）だけ
  const needsFullWork = props.work === null || isWorkOwner

  useCountWorkView({ workId: props.post, isWorkOwner })

  // 前に開いた作品に戻ったときも、いいね数などを取り直す（キャッシュの分を先に出す）
  const { data: workRet, refetch: refetchWork } = useQuery(workQuery, {
    skip: !needsFullWork || (props.work === null && authContext.isLoading),
    fetchPolicy: "cache-and-network",
    // 閲覧数はここでは数えない（useCountWorkView で 1 回だけ）
    context: NO_VIEW_CONTEXT,
    variables: {
      id: props.post,
    },
  })

  // 他の人の作品で閲覧者によって変わるのはここだけ（以前は作者の作品 16 件まで全部取り直していた）
  // ページのデータ（いいね数を含む）は拠点で長くキャッシュしているので、ログイン中はいいね数もここで取り直す
  const { data: viewerStateRet, refetch: refetchViewerState } = useQuery(
    workViewerStateQuery,
    {
      skip: needsFullWork || authContext.isLoading || authContext.isNotLoggedIn,
      fetchPolicy: "cache-and-network",
      // 閲覧数はここでは数えない（useCountWorkView で 1 回だけ）
      context: NO_VIEW_CONTEXT,
      variables: {
        id: props.post,
      },
    },
  )

  // SSRではlikedUsersが空で返るため、作品オーナーの場合はネットワークから再取得する
  const { data: likedUsersData, refetch: refetchLikedUsers } = useQuery(
    workLikedUsersQuery,
    {
      skip: !isWorkOwner,
      fetchPolicy: "network-only",
      variables: {
        id: props.post,
      },
    },
  )

  const { data: userSetting } = useQuery(userSettingQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
  })

  const workBase =
    workRet?.work ?? mergeWorkViewerState(props.work, viewerStateRet?.work)
  const likedUsers =
    likedUsersData?.work?.likedUsers ?? workBase?.likedUsers ?? []
  const work = workBase ? { ...workBase, likedUsers } : workBase

  // ログイン状態が分かる前に取ると未ログインとして返り、ミュート・ブロックした人のコメントがそのまま出る。
  // 一度見た作品は前のコメントを先に出して取り直す（戻ったとき読み込み中の枠に縮んで、元の位置に戻した
  // 下の一覧がコメントが届いてから画面ごと押し下げられていた。スマホの CLS）
  const {
    data: workCommentsRet,
    loading: isFetchingComments,
    error: commentsError,
    refetch: refetchComments,
  } = useQuery(workCommentsQuery, {
    skip: authContext.isLoading,
    fetchPolicy: "cache-and-network",
    ssr: false,
    variables: {
      workId: props.post,
    },
  })
  // 取り直しに失敗しても、前に読めたコメント（無ければサーバーの描画）を残す（utils/comments-fallback.ts）
  const lastGoodCommentsRef = useRef<{
    post: string
    comments: NonNullable<
      NonNullable<typeof workCommentsRet>["work"]
    >["comments"]
  } | null>(null)
  const currentComments = workCommentsRet?.work?.comments
  if (currentComments) {
    lastGoodCommentsRef.current = {
      post: props.post,
      comments: currentComments,
    }
  }
  const shownComments = pickShownComments({
    post: props.post,
    current: currentComments,
    lastGood: lastGoodCommentsRef.current,
  })
  const isCommentsFailed = commentsError !== undefined && shownComments === null

  // 失敗したら少し間を空けて取り直す（作品ごとに 3 回まで）
  const commentsRetryRef = useRef({ post: props.post, attempt: 0 })
  useEffect(() => {
    if (commentsRetryRef.current.post !== props.post) {
      commentsRetryRef.current = { post: props.post, attempt: 0 }
    }
    if (commentsError === undefined || isFetchingComments) return
    const delay = nextCommentsRetryDelay(commentsRetryRef.current.attempt)
    if (delay === null) return
    const timer = setTimeout(() => {
      commentsRetryRef.current.attempt += 1
      void refetchComments().catch(() => {})
    }, delay)
    return () => clearTimeout(timer)
  }, [commentsError, isFetchingComments, props.post])

  // 前に読んだ分があれば取り直し中でも読み込み中の枠を出さない（0 件の作品で戻ると、読み込み中の枠が出てから縮んでいた）
  const isLoadingComments =
    (isFetchingComments && shownComments === null) || authContext.isLoading

  // 開いている作品の通知などから同じ作品へ移ったときは画面が作り直されないので、コメントといいねを取り直す
  // （Discord の要望: 通知から飛ぶと、届いたコメントが再読み込みするまで出ない）
  const { key: locationKey } = useLocation()
  const shownLocationRef = useRef({ key: locationKey, post: props.post })
  useEffect(() => {
    const shown = shownLocationRef.current
    shownLocationRef.current = { key: locationKey, post: props.post }
    // 別の作品へ移ったときは変数が変わるので、それぞれの問い合わせが取り直す
    if (shown.key === locationKey || shown.post !== props.post) return
    if (authContext.isLoading) return
    void refetchComments().catch(() => {})
    if (needsFullWork) void refetchWork().catch(() => {})
    else if (authContext.isLoggedIn) void refetchViewerState().catch(() => {})
    if (isWorkOwner) void refetchLikedUsers().catch(() => {})
  }, [locationKey])

  const comments = shownComments ?? []
  // サーバーの描画だけにあるコメント（ローダーが置く。ページには埋め込まない）
  const ssrComments = useSsrOnlyData<WorkCommentsData>(WORK_COMMENTS_SSR_KEY)

  const { data: newCommentsData } = useQuery(newCommentsQuery, {
    skip: !showDesktop,
    fetchPolicy: "cache-first",
    ssr: false,
  })

  const now = getJstDate(new Date())
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)

  const { data: awardWorksData } = useQuery(homeAwardWorksQuery, {
    skip: !showDesktop,
    fetchPolicy: "cache-first",
    ssr: false,
    variables: {
      offset: 0,
      limit: 4,
      where: {
        isSensitive: false,
        year: yesterday.getFullYear(),
        month: yesterday.getMonth() + 1,
        day: yesterday.getDate(),
      },
    },
  })

  const newComments = newCommentsData?.newComments ?? []
  const awardWorks = awardWorksData?.workAwards ?? []

  const tags = work?.tagNames ?? []

  // ログインしていない人の好み（この端末の中だけ。全年齢と R18 は別に数える。utils/local-taste.ts）
  const tasteTagsKey = tags.join("\n")
  // biome-ignore lint/correctness/useExhaustiveDependencies: tasteTagsKey で中身の変化を見ている
  useEffect(() => {
    if (!work?.id || authContext.isLoading || authContext.isLoggedIn) return
    recordTasteView("G", work.id, tags)
  }, [work?.id, tasteTagsKey, authContext.isLoading, authContext.isLoggedIn])

  // 描画のたびに選び直すと「おすすめ」一覧の取得がやり直しになり、一覧が消えて出直す（ページが大きくずれる）ので、
  // 作品ごとに 1 回だけ選ぶ
  const tagsKey = tags.join("\n")
  // biome-ignore lint/correctness/useExhaustiveDependencies: tagsKey で中身の変化を見ている
  const randomTag = useMemo(
    () =>
      tags.length > 0
        ? tags[Math.floor(Math.random() * tags.length)]
        : "女の子",
    [work?.id, tagsKey],
  )

  const { data: pass } = useQuery(viewerCurrentPassQuery, {
    skip: !showDesktop || authContext.isLoading || authContext.isNotLoggedIn,
  })

  const { data: advertisements } = useQuery(randomCustomerAdvertisementQuery, {
    skip: !showDesktop,
    variables: {
      where: {
        isSensitive: false,
        page: "work",
      },
    },
  })

  const [updateClickedCountCustomerAdvertisement] = useMutation(
    updateClickedCountCustomerAdvertisementMutation,
  )

  const onClickAdvertisement = async () => {
    if (advertisements?.randomCustomerAdvertisement) {
      // Update advertisement click count
      await updateClickedCountCustomerAdvertisement({
        variables: {
          id: advertisements.randomCustomerAdvertisement.id,
        },
      })
    }
  }

  const passData = pass?.viewer?.currentPass

  const isSubscriptionUser =
    passData?.type === "LITE" ||
    passData?.type === "STANDARD" ||
    passData?.type === "PREMIUM"

  const t = useContentText()
  const { t: tl } = useLingui()
  const randomTagLabel = randomTag
    ? t.tag(
        randomTag,
        work?.enTagNames?.[work.tagNames.indexOf(randomTag)] ?? null,
        null,
        work?.localizedTagNames?.[work.tagNames.indexOf(randomTag)],
      )
    : null

  // Google 広告は全年齢の作品だけ（R15 以上は規約で出せない）
  const isAdAllowed = work?.rating === "G"

  if (work === null || work.isDeleted === true) {
    return null
  }

  return (
    <div
      className="space-y-4 overflow-hidden"
      style={{
        margin: "auto",
      }}
    >
      <div className="flex w-full justify-center overflow-hidden">
        <div className="flex w-full flex-col items-center overflow-hidden">
          <div className="mx-auto w-full space-y-4">
            <WorkArticle
              work={work}
              userSetting={userSetting?.userSetting ?? undefined}
              isAlbumHidden
              authorSlot={
                work.user ? (
                  <div className="md:hidden">
                    <WorkUser
                      userId={work.user.id}
                      userLogin={work.user.login}
                      userName={work.user.name}
                      userIsOfficial={work.user.isOfficial}
                      userIsModerator={work.user.isModerator}
                      userIconImageURL={withIconUrlFallback(work.user.iconUrl)}
                      avatarFrame={work.user.avatarFrame}
                      userFollowersCount={work.user.followersCount}
                      userBiography={work.user.biography ?? ""}
                      userEnBiography={work.user.enBiography ?? null}
                      userEnName={work.user.enName ?? null}
                      userWorksCount={work.user.worksCount}
                    />
                  </div>
                ) : undefined
              }
            />
            {/* 前後の作品（← → キーでも移れる）→ AI 評価（WorkArticle の中）→ 作者の他の作品（一覧）→ アルバム → コメントの順。
                その下（左右の列の下）に、おすすめ → 前日ランキング → 同じお題の作品 */}
            <WorkPrevNextBar work={work} />
            {work.isCommentsEditable && (
              <WorkCommentJumpButton
                commentCount={isLoadingComments ? null : comments.length}
              />
            )}
            {work.user && (
              <div className="border-t pt-6">
                <WorkAuthorWorksSection
                  user={work.user}
                  currentWorkId={work.id}
                  ratings={AUTHOR_WORKS_RATINGS}
                />
              </div>
            )}
            {work.album && <WorkAlbumCard album={work.album} />}
            {work.isCommentsEditable && (
              <div
                id={WORK_COMMENTS_ELEMENT_ID}
                className="scroll-mt-20 border-t pt-6"
              >
                {/* コメントは最初の HTML に描き、ブラウザで届くまでそのまま残す（届いてから欄が伸びて下が押し下げられないように） */}
                <ServerHtmlSlot
                  name="work-comments"
                  slotKey={props.post}
                  serverContent={
                    ssrComments ? (
                      <WorkCommentList
                        workId={work.id}
                        comments={ssrComments ?? []}
                        isLoadingComments={false}
                        workOwnerId={work.user?.id}
                        workOwnerIconImageURL={work.user?.iconUrl}
                        workOwnerName={work.user?.name}
                        isWorkOwnerBlocked={work.user?.isBlocked ?? false}
                      />
                    ) : null
                  }
                  // 取り直しに失敗している間はサーバーの描画のコメントを残す（空の一覧で消さない）
                  ready={!isLoadingComments && !isCommentsFailed}
                >
                  <WorkCommentList
                    workId={work.id}
                    comments={comments}
                    isLoadingComments={isLoadingComments}
                    workOwnerId={work.user?.id}
                    workOwnerIconImageURL={work.user?.iconUrl}
                    workOwnerName={work.user?.name}
                    isWorkOwnerBlocked={work.user?.isBlocked ?? false}
                  />
                </ServerHtmlSlot>
              </div>
            )}
            {/* スマホは右列が無いので、コメントの下に出す（コメントの上には出さない）。
                大きさを固定し、付かなかったときはプランの案内を同じ高さで出す。大きさが自由な広告は 280px の枠より
                130px ほど高く出たり、付かずに枠ごと消えたりして、下の一覧を見ている人の画面がずれていた（スマホの CLS） */}
            <AdSlot
              slot={config.googleAdsense.slots.workInline}
              enabled={isAdAllowed}
              minHeight={250}
              fixedSize={{ width: 300, height: 250 }}
              fallback={
                <PlusUpsellCard
                  className="h-[250px] overflow-hidden"
                  source="work_inline_unfilled"
                />
              }
              className="border-t pt-4 md:hidden"
            />
            {work.user && authContext.isLoggedIn && (
              <WorkLazySection
                rememberKey={`follow-suggestions:${work.user.id}`}
              >
                <FollowSuggestions
                  userId={work.user.id}
                  userName={work.user.name}
                  title={tl`おすすめのクリエイター`}
                />
              </WorkLazySection>
            )}
          </div>
        </div>
        <div className="mt-2 hidden w-full flex-col items-start space-y-4 pl-4 md:mt-0 md:flex md:max-w-80">
          {work.user && (
            <div className="w-full">
              <WorkUser
                userId={work.user.id}
                userName={work.user.name}
                userIsOfficial={work.user.isOfficial}
                userIsModerator={work.user.isModerator}
                userLogin={work.user.login}
                userIconImageURL={withIconUrlFallback(work.user.iconUrl)}
                avatarFrame={work.user.avatarFrame}
                userFollowersCount={work.user.followersCount}
                userBiography={work.user.biography ?? ""}
                userEnBiography={work.user.enBiography ?? null}
                userEnName={work.user.enName ?? null}
                userWorksCount={work.user.worksCount}
              />
            </div>
          )}
          <div className="invisible flex w-full flex-col space-y-4 md:visible">
            <AdSlot
              slot={config.googleAdsense.slots.workSide}
              enabled={isAdAllowed}
              minHeight={250}
              fixedSize={{ width: 300, height: 250 }}
              fallback={
                <PlusUpsellCard
                  className="h-[250px] overflow-hidden"
                  source="work_side_unfilled"
                />
              }
              className="w-full"
            />
            {/* R15 など Google 広告を出せない作品では、同じ場所にプランの案内を出す */}
            {!isAdAllowed && !isSubscriptionUser && (
              <PlusUpsellCard
                className="aip-ad-free-hide w-full"
                source="work_side_noad"
              />
            )}
            <div className="flex w-full flex-col space-y-4">
              <div className="relative grid gap-4">
                {!isSubscriptionUser &&
                  advertisements &&
                  advertisements.randomCustomerAdvertisement && (
                    <div className="relative border">
                      <Link
                        onClick={onClickAdvertisement}
                        target="_blank"
                        to={advertisements.randomCustomerAdvertisement.url}
                      >
                        <img
                          src={
                            advertisements.randomCustomerAdvertisement.imageUrl
                          }
                          alt="Advertisement"
                        />
                      </Link>
                      <div className="absolute top-0 right-0">
                        <CrossPlatformTooltip
                          text={tl`提携広告です、広告主様を募集中です。メールまたはDMにてご連絡ください。`}
                        />
                      </div>
                    </div>
                  )}
                {newComments.length > 0 ? (
                  <HomeNewCommentsSection comments={newComments} />
                ) : (
                  // 届くまで場所を取っておく（下の告知が押し下げられないように）
                  newCommentsData === undefined && (
                    <div className="min-h-[560px]" />
                  )
                )}
                {!isSubscriptionUser && (
                  <Link to="/generation">
                    <img
                      src="https://assets.aipictors.com/Aipictors_01_640.webp"
                      alt="Aipictors Logo"
                      className="aspect-square h-auto w-full"
                      width={640}
                      height={640}
                      loading="lazy"
                      decoding="async"
                    />
                  </Link>
                )}
                {awardWorks.length > 0 && (
                  <HomeAwardWorksSection works={awardWorks} />
                )}
                {/* PC は前日ランキングの下に出す */}
                <AdSlot
                  slot={config.googleAdsense.slots.workInline}
                  enabled={isAdAllowed}
                  minHeight={250}
                  format="rectangle"
                  className="w-full"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      {props.discoveryTarget ? (
        <WorkDiscoverySlot post={props.post} target={props.discoveryTarget} />
      ) : props.discovery ? (
        // 一覧のデータをページに埋め込んでいたころの HTML（キャッシュに残っているもの）
        <div className="space-y-6">
          <WorkDiscoverySections discovery={props.discovery} />
        </div>
      ) : (
        <section className="m-auto border-t pt-6">
          {randomTag && (
            // タグはブラウザで選ぶので、見出しごと画面に近づいてから出す
            <WorkLazySection minHeightClassName="min-h-[100vh]">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="truncate font-bold text-base">
                    {/* 日本語の画面では randomTagLabel は元のタグ名 */}
                    {randomTagLabel != null
                      ? tl`#${randomTagLabel} のおすすめ`
                      : tl`おすすめ作品`}
                  </h2>
                  <Link
                    to={`/tags/${encodeURIComponent(randomTag)}`}
                    className="flex min-h-6 shrink-0 items-center text-muted-foreground text-sm hover:text-foreground"
                  >
                    {tl`すべて見る`}
                    <ChevronRightIcon className="size-4" />
                  </Link>
                </div>
                <WorkTagsWorks
                  tagName={randomTag}
                  rating={work.rating ?? "G"}
                />
              </div>
            </WorkLazySection>
          )}
        </section>
      )}
      {/* <div className="flex w-full flex-col space-y-4 md:hidden">
        <AppSideMenu />
      </div> */}
    </div>
  )
}

const workQuery = graphql(
  `query Work($id: ID!) {
    work(id: $id) {
      ...WorkArticle
    }
  }`,
  [workArticleFragment],
)

const workViewerStateQuery = graphql(
  `query WorkViewerState($id: ID!) {
    work(id: $id) {
      id
      isLiked
      likesCount
      isBookmarked
      isMyRecommended
      user {
        id
        isFollower
        isFollowee
        isMuted
        isBlocked
      }
    }
  }`,
)

const workLikedUsersQuery = graphql(
  `query WorkLikedUsers($id: ID!) {
    work(id: $id) {
      id
      likedUsers(offset: 0, limit: 120) {
        id
        name
        iconUrl
        login
        avatarFrame {
          id
          frameType
          backgroundStyle
          overlayImageUrl
          borderPadding
        }
      }
    }
  }`,
)

const userSettingQuery = graphql(
  `query UserSetting {
    userSetting {
      ...UserSetting
    }
  }`,
  [userSettingFragment],
)

const updateClickedCountCustomerAdvertisementMutation = graphql(
  `mutation UpdateClickedCountCustomerAdvertisement($id: ID!) {
    updateClickedCountCustomerAdvertisement(id: $id) {
      id
    }
  }`,
)

const viewerCurrentPassQuery = graphql(
  `query ViewerCurrentPass {
    viewer {
      id
      currentPass {
        id
        type
      }
    }
  }`,
)

const SideMenuAdvertisementsFragment = graphql(
  `fragment SideMenuAdvertisementsFields on CustomerAdvertisementNode @_unmask {
      id
      imageUrl
      url
      displayProbability
      clickCount
      impressionCount
      isSensitive
      createdAt
      page
      startAt
      endAt
      isActive
  }`,
)

const randomCustomerAdvertisementQuery = graphql(
  `query RandomCustomerAdvertisement($where: RandomCustomerAdvertisementWhereInput!) {
    randomCustomerAdvertisement(where: $where) {
      ...SideMenuAdvertisementsFields
    }
  }`,
  [SideMenuAdvertisementsFragment],
)
