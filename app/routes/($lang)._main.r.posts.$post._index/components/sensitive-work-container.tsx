import { recordTasteView } from "~/utils/local-taste"
import { ServerHtmlSlot, useSsrOnlyData } from "~/lib/ssr-only-data"
import { useLingui } from "@lingui/react/macro"
import { useMutation, useQuery } from "@apollo/client/index"
import { type FragmentOf, graphql } from "gql.tada"
import { ChevronRightIcon } from "lucide-react"
import { useContext, useEffect, useMemo } from "react"
import { CrossPlatformTooltip } from "~/components/cross-platform-tooltip"
import { DlsiteAffiliateCard } from "~/components/sensitive/dlsite-affiliate-card"
import { FollowSuggestions } from "~/components/user/follow-suggestions"
import { AuthContext } from "~/contexts/auth-context"
import { NO_VIEW_CONTEXT, useCountWorkView } from "~/hooks/use-count-work-view"
import { useLayoutVariant } from "~/hooks/use-layout-variant"
import { useContentText } from "~/hooks/use-content-text"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { Link, useNavigate } from "~/lib/app/locale-router"
import {
  HomeAwardWorksSection,
  homeAwardWorksQuery,
} from "~/routes/($lang)._main._index/components/home-award-works"
import {
  HomeNewCommentsFragment,
  HomeNewCommentsSection,
} from "~/routes/($lang)._main._index/components/home-new-comments"
import { WorkAlbumCard } from "~/routes/($lang)._main.posts.$post._index/components/work-album-card"
import {
  sensitiveWorkArticleFragment,
  userSettingFragment,
  WorkArticle,
  type workArticleFragment,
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
import { WorkNextAndPrevious } from "~/routes/($lang)._main.posts.$post._index/components/work-next-and-previous"
import { WorkAuthorWorksSection } from "~/routes/($lang)._main.posts.$post._index/components/work-related-list"
import { WorkUser } from "~/routes/($lang)._main.posts.$post._index/components/work-user"
import { workCommentsQuery } from "~/routes/($lang)._main.posts.$post._index/route"
import { mergeWorkViewerState } from "~/routes/($lang)._main.posts.$post._index/utils/merge-work-viewer-state"
import type {
  WorkDiscovery,
  WorkDiscoveryTarget,
} from "~/routes/($lang)._main.posts.$post._index/utils/work-discovery"
import { SensitiveWorkTagsWorks } from "~/routes/($lang)._main.r.posts.$post._index/components/sensitive-work-tags-works"
import { getJstDate } from "~/utils/jst-date"
import { withIconUrlFallback } from "~/utils/with-icon-url-fallback"

/** 作者の他の作品に出す年齢種別（作品ページと一緒に読む分と同じ） */
const AUTHOR_WORKS_RATINGS: ("G" | "R15" | "R18" | "R18G")[] = ["R18", "R18G"]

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
export function SensitiveWorkContainer(props: Props) {
  const authContext = useContext(AuthContext)

  const isWorkOwner =
    !authContext.isLoading &&
    authContext.userId !== null &&
    authContext.userId !== undefined &&
    props.work?.user !== null &&
    authContext.userId === props.work?.user?.id

  // 全体を取り直すのは、ローダーで取れない作品と自分の作品（非公開のプロンプトなど）だけ
  const needsFullWork = props.work === null || isWorkOwner

  useCountWorkView({ workId: props.post, isWorkOwner })

  const { data } = useQuery(sensitiveWorkQuery, {
    skip: !needsFullWork || (props.work === null && authContext.isLoading),
    // 閲覧数はここでは数えない（useCountWorkView で 1 回だけ）
    context: NO_VIEW_CONTEXT,
    variables: {
      id: props.post,
    },
  })

  // 他の人の作品で閲覧者によって変わるのはここだけ
  const { data: viewerStateRet } = useQuery(sensitiveWorkViewerStateQuery, {
    skip: needsFullWork || authContext.isLoading || authContext.isNotLoggedIn,
    // 閲覧数はここでは数えない（useCountWorkView で 1 回だけ）
    context: NO_VIEW_CONTEXT,
    variables: {
      id: props.post,
    },
  })

  // SSRではlikedUsersが空で返るため、作品オーナーの場合はネットワークから再取得する
  const { data: likedUsersData } = useQuery(workLikedUsersQuery, {
    skip: !isWorkOwner,
    fetchPolicy: "network-only",
    variables: {
      id: props.post,
    },
  })

  const workBase =
    data?.work ?? mergeWorkViewerState(props.work, viewerStateRet?.work)
  const likedUsers =
    likedUsersData?.work?.likedUsers ?? workBase?.likedUsers ?? []
  const work = workBase ? { ...workBase, likedUsers } : workBase

  // 右の列（広告・新着コメント・受賞作品）は PC でしか出ないので、スマホでは取得しない
  const { showDesktop } = useLayoutVariant()

  // コメントはブラウザで取る（全年齢の作品ページと同じ。ページの描画では取らない）。
  // ログイン状態が分かる前に取ると未ログインとして返り、ミュート・ブロックした人のコメントがそのまま出る。
  // 一度見た作品は前のコメントを先に出して取り直す（戻ったとき読み込み中の枠に縮んで、元の位置に戻した
  // 下の一覧がコメントが届いてから画面ごと押し下げられていた。スマホの CLS）
  const { data: workCommentsRet, loading: isFetchingComments } = useQuery(
    workCommentsQuery,
    {
      skip: authContext.isLoading,
      fetchPolicy: "cache-and-network",
      ssr: false,
      variables: {
        workId: props.post,
      },
    },
  )
  // 前に読んだ分があれば取り直し中でも読み込み中の枠を出さない（0 件の作品で戻ると、読み込み中の枠が出てから縮んでいた）
  const isLoadingComments =
    (isFetchingComments && workCommentsRet === undefined) ||
    authContext.isLoading

  const comments = workCommentsRet?.work?.comments ?? []
  // サーバーの描画だけにあるコメント（ローダーが置く。ページには埋め込まない）
  const ssrComments = useSsrOnlyData<WorkCommentsData>(WORK_COMMENTS_SSR_KEY)

  const { data: newCommentsData } = useQuery(sensitiveNewCommentsQuery, {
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
        isSensitive: true,
        year: yesterday.getFullYear(),
        month: yesterday.getMonth() + 1,
        day: yesterday.getDate(),
      },
    },
  })

  const newComments = newCommentsData?.newComments ?? []
  const awardWorks = awardWorksData?.workAwards ?? []

  const { data: userSetting } = useQuery(userSensitiveSettingQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
  })

  const tags = work?.tagNames ?? []

  // ログインしていない人の好み（この端末の中だけ。R18 は全年齢と別に数える。utils/local-taste.ts）
  const tasteTagsKey = tags.join("\n")
  // biome-ignore lint/correctness/useExhaustiveDependencies: tasteTagsKey で中身の変化を見ている
  useEffect(() => {
    if (!work?.id || authContext.isLoading || authContext.isLoggedIn) return
    recordTasteView("R18", work.id, tags)
  }, [work?.id, tasteTagsKey, authContext.isLoading, authContext.isLoggedIn])

  // 描画のたびに選び直すと「おすすめ」一覧の取得がやり直しになり、ページが大きくずれるので作品ごとに 1 回だけ選ぶ
  const tagsKey = tags.join("\n")
  // biome-ignore lint/correctness/useExhaustiveDependencies: tagsKey で中身の変化を見ている
  const randomTag = useMemo(
    () =>
      tags.length > 0 ? tags[Math.floor(Math.random() * tags.length)] : null,
    [work?.id, tagsKey],
  )

  const _navigate = useNavigate()

  // 未ログインの人にはプランがないので問い合わせない
  const { data: pass } = useQuery(viewerCurrentPassQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
  })

  // 広告は PC の右の列にしか出ないので、スマホでは取得しない
  const { data: advertisements } = useQuery(randomCustomerAdvertisementQuery, {
    skip: !showDesktop,
    variables: {
      where: {
        isSensitive: true,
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
  const { t: tl, i18n } = useLingui()
  const randomTagLabel = randomTag
    ? t.tag(
        randomTag,
        work?.enTagNames?.[work.tagNames.indexOf(randomTag)] ?? null,
        null,
        work?.localizedTagNames?.[work.tagNames.indexOf(randomTag)],
      )
    : null
  const isDefaultLocale = i18n.locale === DEFAULT_LOCALE
  const randomTagName = isDefaultLocale ? randomTag : randomTagLabel

  if (work === null || work.isDeleted === true) {
    return null
  }

  const albumCandidate = (work as any).album
  const albumForArticle =
    albumCandidate &&
    typeof albumCandidate === "object" &&
    "id" in albumCandidate &&
    "title" in albumCandidate &&
    "description" in albumCandidate
      ? albumCandidate
      : null

  const workForArticle = {
    ...work,
    album: albumForArticle,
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
              work={workForArticle}
              userSetting={userSetting?.userSetting ?? undefined}
              isSensitive
              isAlbumHidden
              authorSlot={
                workForArticle.user ? (
                  <div className="md:hidden">
                    <WorkUser
                      showSupportRewardNote={false}
                      userId={workForArticle.user.id}
                      userLogin={workForArticle.user.login}
                      userName={workForArticle.user.name}
                      userIsOfficial={workForArticle.user.isOfficial}
                      userIsModerator={workForArticle.user.isModerator}
                      userIconImageURL={withIconUrlFallback(
                        workForArticle.user.iconUrl,
                      )}
                      avatarFrame={workForArticle.user.avatarFrame}
                      userFollowersCount={workForArticle.user.followersCount}
                      userBiography={workForArticle.user.biography ?? ""}
                      userEnBiography={workForArticle.user.enBiography ?? null}
                      userEnName={workForArticle.user.enName ?? null}
                      userWorksCount={workForArticle.user.worksCount}
                    />
                  </div>
                ) : undefined
              }
            />
            {workForArticle.isCommentsEditable && (
              <WorkCommentJumpButton
                commentCount={isLoadingComments ? null : comments.length}
              />
            )}
            {workForArticle.user && (
              <div className="border-t pt-6">
                <WorkAuthorWorksSection
                  user={workForArticle.user}
                  currentWorkId={workForArticle.id}
                  ratings={AUTHOR_WORKS_RATINGS}
                />
              </div>
            )}
            {workForArticle.album && (
              <WorkAlbumCard album={workForArticle.album} />
            )}
            {!isSubscriptionUser && (
              <div className="aip-ad-free-hide md:hidden">
                <DlsiteAffiliateCard tags={tags} source="r_post_mobile" />
              </div>
            )}
            {workForArticle.isCommentsEditable && (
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
                        workId={workForArticle.id}
                        comments={ssrComments ?? []}
                        isLoadingComments={false}
                        workOwnerId={workForArticle.user?.id}
                        workOwnerIconImageURL={workForArticle.user?.iconUrl}
                        workOwnerName={workForArticle.user?.name}
                        isWorkOwnerBlocked={workForArticle.user?.isBlocked ?? false}
                      />
                    ) : null
                  }
                  ready={!isLoadingComments}
                >
                  <WorkCommentList
                    workId={workForArticle.id}
                    comments={comments}
                    isLoadingComments={isLoadingComments}
                    workOwnerId={workForArticle.user?.id}
                    workOwnerIconImageURL={workForArticle.user?.iconUrl}
                    workOwnerName={workForArticle.user?.name}
                    isWorkOwnerBlocked={workForArticle.user?.isBlocked ?? false}
                  />
                </ServerHtmlSlot>
              </div>
            )}
            {workForArticle.user && authContext.isLoggedIn && (
              <WorkLazySection
                rememberKey={`follow-suggestions:${workForArticle.user.id}`}
              >
                <FollowSuggestions
                  userId={workForArticle.user.id}
                  userName={workForArticle.user.name}
                  title={tl`おすすめのクリエイター`}
                />
              </WorkLazySection>
            )}
          </div>
        </div>
        <div className="mt-2 hidden w-full flex-col items-start space-y-4 pl-4 md:mt-0 md:flex md:max-w-80">
          {workForArticle.user !== null && (
            <div className="w-full">
              <WorkUser
                showSupportRewardNote={false}
                userId={workForArticle.user.id}
                userName={workForArticle.user.name}
                userIsOfficial={workForArticle.user.isOfficial}
                userIsModerator={workForArticle.user.isModerator}
                userLogin={workForArticle.user.login}
                userIconImageURL={withIconUrlFallback(
                  workForArticle.user.iconUrl,
                )}
                avatarFrame={workForArticle.user.avatarFrame}
                userFollowersCount={workForArticle.user.followersCount}
                userBiography={workForArticle.user.biography ?? ""}
                userEnBiography={workForArticle.user.enBiography ?? null}
                userEnName={workForArticle.user.enName ?? null}
                userWorksCount={workForArticle.user.worksCount}
              />
            </div>
          )}
          <div className="invisible flex w-full flex-col space-y-4 md:visible">
            <WorkNextAndPrevious work={work} />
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
                {!isSubscriptionUser && (
                  <div className="aip-ad-free-hide">
                    <DlsiteAffiliateCard tags={tags} source="r_post_side" />
                  </div>
                )}
                {newComments.length > 0 ? (
                  <HomeNewCommentsSection comments={newComments} isSensitive />
                ) : (
                  // 届くまで場所を取っておく（下の告知が押し下げられないように）
                  showDesktop &&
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
              </div>
            </div>
          </div>
        </div>
      </div>
      {props.discoveryTarget ? (
        <WorkDiscoverySlot
          post={props.post}
          target={props.discoveryTarget}
          isSensitive
        />
      ) : props.discovery ? (
        // 一覧のデータをページに埋め込んでいたころの HTML（キャッシュに残っているもの）
        <div className="space-y-6">
          <WorkDiscoverySections discovery={props.discovery} isSensitive />
        </div>
      ) : (
        <section className="m-auto border-t pt-6">
          {randomTag && (
            // タグはブラウザで選ぶので、見出しごと画面に近づいてから出す
            <WorkLazySection minHeightClassName="min-h-[100vh]">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="truncate font-bold text-base">
                    {isDefaultLocale || randomTagName
                      ? tl`#${randomTagName} のおすすめ`
                      : tl`おすすめ作品`}
                  </h2>
                  <Link
                    to={`/r/tags/${encodeURIComponent(randomTag)}`}
                    className="flex min-h-6 shrink-0 items-center text-muted-foreground text-sm hover:text-foreground"
                  >
                    {tl`すべて見る`}
                    <ChevronRightIcon className="size-4" />
                  </Link>
                </div>
                <SensitiveWorkTagsWorks
                  tagName={randomTag}
                  rating={work.rating ?? "R18"}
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

const sensitiveWorkQuery = graphql(
  `query Work($id: ID!) {
    work(id: $id) {
      ...WorkArticle
    }
  }`,
  [sensitiveWorkArticleFragment],
)

const sensitiveWorkViewerStateQuery = graphql(
  `query SensitiveWorkViewerState($id: ID!) {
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
  `query SensitiveWorkLikedUsers($id: ID!) {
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

const userSensitiveSettingQuery = graphql(
  `query UserSetting {
    userSetting {
      ...UserSetting
    }
  }`,
  [userSettingFragment],
)

const sensitiveNewCommentsQuery = graphql(
  `query NewComments {
    newComments: newComments(
      offset: 0,
      limit: 8,
      where: {
        isSensitive: true,
        isTextOnly: true,
        ratings: [R18, R18G],
      }
    ) {
      ...HomeNewComments
    }
  }`,
  [HomeNewCommentsFragment],
)
