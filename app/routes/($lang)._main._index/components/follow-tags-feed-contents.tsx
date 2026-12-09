import { useLingui } from "@lingui/react/macro"
import {
  useApolloClient,
  useQuery,
  useSuspenseQuery,
} from "@apollo/client/index"
import { type FragmentOf, graphql } from "gql.tada"
import {
  ChevronRightIcon,
  Loader2Icon,
  MessageCircleIcon,
  Plus,
  Settings2Icon,
} from "lucide-react"
import {
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { FeedLoadError, FeedPageEnd } from "~/components/feed-load-error"
import { LikeButton } from "~/components/like-button"
import { OptimizedWorkGrid } from "~/components/optimized-work-grid"
import { ResponsivePagination } from "~/components/responsive-pagination"
import {
  PhotoAlbumWorkFragment,
  ResponsivePhotoWorksAlbum,
} from "~/components/responsive-photo-works-album"
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar"
import { Button } from "~/components/ui/button"
/* ────────────────────────────────────────────────────────────
 * Shared components / hooks
 * ─────────────────────────────────────────────────────── */
import { Card, CardContent, CardHeader } from "~/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { AuthContext } from "~/contexts/auth-context"
import { useFollowTimelineView } from "~/hooks/use-global-feed-mode"
import { useContentText, type ContentText } from "~/hooks/use-content-text"
import { useViewerRatings } from "~/hooks/use-viewer-ratings"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { useFeedLoadMore } from "~/routes/($lang)._main._index/hooks/use-feed-load-more"
import { useInfiniteScroll } from "~/routes/($lang)._main._index/hooks/use-infinite-scroll"
import { usePagedInfinite } from "~/routes/($lang)._main._index/hooks/use-paged-infinite"
import { useScrollRestoration } from "~/routes/($lang)._main._index/hooks/use-scroll-restoration"
import {
  CommentListItemFragment,
  WorkCommentList,
} from "~/routes/($lang)._main.posts.$post._index/components/work-comment-list"
import { WorkTagsWorks } from "~/routes/($lang)._main.posts.$post._index/components/work-tags-works"
import {
  FollowedTagEditor,
  MAX_FOLLOWED_TAGS,
} from "~/routes/($lang).settings.followed.tags/components/followed-tag-editor"
import { toResizedImageUrl } from "~/utils/resized-image-url"
import { toDateTimeText } from "~/utils/to-date-time-text"
import { toIconImageUrl } from "~/utils/with-icon-url-fallback"

/* -----------------------------------------------------------------
 * Constants & helpers
 * -----------------------------------------------------------------*/
const PER_PAGE = 32

function chunkPosts<T>(arr: T[], size: number): T[][] {
  const res: T[][] = []
  for (let i = 0; i < arr.length; i += size) res.push(arr.slice(i, i + size))
  return res
}

/* -----------------------------------------------------------------
 * GraphQL
 * -----------------------------------------------------------------*/
const workFieldsFragment = graphql(`
  fragment PartialWorkFields on WorkNode @_unmask {
    id
    title
    enTitle
    titleTranslations { locale text }
    sourceLocale
    largeThumbnailImageURL
    description
    enDescription
    descriptionTranslations { locale text }
    tagNames
    enTagNames
    localizedTagNames
    isLiked
    likesCount
    createdAt
    commentsCount
    isCommentsEditable
    user {
      id
      name
      login
      iconUrl
    }
    subWorks {
      imageUrl
    }
  }
`)

const followedTagsPreviewQuery = graphql(`
  query FollowedTagsPreview($limit: Int!) {
    viewer {
      id
      followingTags(offset: 0, limit: $limit) {
        id
        name
        enName
      }
    }
  }
`)

const feedQuery = graphql(
  `query TagFeed(
    $limit: Int!
    $offset: Int!
    $feedWhere: FeedWhereInput!
    $feedPostsWhere: FeedPostsWhereInput
  ) {
    feed(where: $feedWhere) {
      posts(limit: $limit, offset: $offset, where: $feedPostsWhere) {
        id
        work {
          ...PartialWorkFields
          comments(offset: 0, limit: 10) {
            ...Comment
          }
        }
      }
    }
  }`,
  [CommentListItemFragment, workFieldsFragment],
)

const feedWorkListQuery = graphql(
  `query TagFeedWorkList(
    $limit: Int!
    $offset: Int!
    $feedWhere: FeedWhereInput!
    $feedPostsWhere: FeedPostsWhereInput
  ) {
    feed(where: $feedWhere) {
      posts(limit: $limit, offset: $offset, where: $feedPostsWhere) {
        id
        work {
          ...PhotoAlbumWork
        }
      }
    }
  }`,
  [PhotoAlbumWorkFragment],
)

/* -----------------------------------------------------------------
 * Types
 * -----------------------------------------------------------------*/
type PostItem = {
  id: string
  work?:
    | (FragmentOf<typeof workFieldsFragment> & {
        comments?: FragmentOf<typeof CommentListItemFragment>[] | null
      })
    | null
}

type FollowTagsFeedContentsProps = {
  _tab?: string
  page: number
  setPage: (p: number) => void
  isPagination: boolean
  onSelect?: (index: string) => void
  updateWorks?: (works: FragmentOf<typeof PhotoAlbumWorkFragment>[]) => void
}

/* -----------------------------------------------------------------
 * Root component
 * -----------------------------------------------------------------*/
export function FollowTagsFeedContents({
  _tab,
  page,
  setPage,
  isPagination,
  onSelect,
  updateWorks,
}: FollowTagsFeedContentsProps) {
  const navigate = useNavigate()
  const t = useContentText()
  const { t: tl } = useLingui()
  const [isTimelineView, setIsTimelineView] = useFollowTimelineView()

  const viewerRatings = useViewerRatings()

  const [followedTagsVersion, setFollowedTagsVersion] = useState(0)
  const [isAddTagOpen, setIsAddTagOpen] = useState(false)
  /** 選んでいるタグ（null はすべての新着） */
  const [selectedTag, setSelectedTag] = useState<string | null>(null)

  /* 登録中のタグ */
  const { data: tagData, refetch: refetchFollowedTagsPreview } =
    useSuspenseQuery(followedTagsPreviewQuery, {
      variables: { limit: MAX_FOLLOWED_TAGS },
    })
  const tags = tagData?.viewer?.followingTags ?? []

  const key = `follow-tags-${isPagination}-${followedTagsVersion}`

  const onTagAdded = useCallback(
    async (tagName: string) => {
      await refetchFollowedTagsPreview()
      setPage(0)
      setFollowedTagsVersion((v) => v + 1)
      setIsAddTagOpen(false)
      // 追加したタグの作品をすぐ見せる（「すべて」には次の投稿から届く）
      setSelectedTag(tagName)
    },
    [refetchFollowedTagsPreview, setPage],
  )

  const chipClassName =
    "inline-flex h-9 shrink-0 items-center rounded-full px-3.5 font-medium text-sm transition-colors"

  return (
    <div className="space-y-4">
      {/* --- タグで絞り込み --- */}
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            aria-pressed={selectedTag === null}
            onClick={() => setSelectedTag(null)}
            className={cn(
              chipClassName,
              selectedTag === null
                ? "bg-foreground text-background"
                : "bg-secondary hover:bg-secondary/70",
            )}
          >
            {tl`すべて`}
          </button>
          {tags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              aria-pressed={selectedTag === tag.name}
              onClick={() => setSelectedTag(tag.name)}
              className={cn(
                chipClassName,
                selectedTag === tag.name
                  ? "bg-foreground text-background"
                  : "bg-secondary hover:bg-secondary/70",
              )}
            >
              #{t.tag(tag.name, tag.enName) ?? tag.name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setIsAddTagOpen(true)}
            className={cn(
              chipClassName,
              "gap-1 border border-dashed text-muted-foreground hover:bg-muted",
            )}
          >
            <Plus className="size-4" />
            {tl`追加`}
          </button>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="shrink-0 rounded-full"
          aria-label={tl`お気に入りタグの管理`}
          title={tl`お気に入りタグの管理`}
          onClick={() => navigate("/settings/followed/tags")}
        >
          <Settings2Icon className="size-4" />
        </Button>
      </div>

      <Dialog open={isAddTagOpen} onOpenChange={setIsAddTagOpen}>
        <DialogContent className="max-h-[90svh] w-[calc(100vw-1rem)] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{tl`お気に入りタグを追加`}</DialogTitle>
          </DialogHeader>
          <FollowedTagEditor
            autoFocus
            followedNames={tags.map((tag) => tag.name)}
            onAdded={onTagAdded}
          />
        </DialogContent>
      </Dialog>

      {tags.length === 0 && (
        <section className="space-y-3 rounded-2xl border p-4">
          <h2 className="font-bold">{tl`好きなタグを登録しましょう`}</h2>
          <p className="text-muted-foreground text-sm">
            {tl`登録したタグの新しい作品が、ここに届きます。`}
          </p>
          <FollowedTagEditor followedNames={[]} onAdded={onTagAdded} />
        </section>
      )}

      {selectedTag !== null && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="truncate font-bold text-lg">#{selectedTag}</h2>
            <Link
              to={`/tags/${encodeURIComponent(selectedTag)}`}
              className="flex min-h-6 shrink-0 items-center text-muted-foreground text-sm hover:text-foreground"
            >
              {tl`タグのページへ`}
              <ChevronRightIcon className="size-4" />
            </Link>
          </div>
          {viewerRatings.isReady && (
            <WorkTagsWorks
              tagName={selectedTag}
              ratings={viewerRatings.normalRatings}
            />
          )}
        </section>
      )}

      {/* --- フィード本体 --- */}
      {selectedTag !== null || tags.length === 0 ? null : isPagination ? (
        <PaginationMode
          key={key}
          _tab={_tab}
          page={page}
          setPage={setPage}
          isTimelineView={isTimelineView}
          setIsTimelineView={setIsTimelineView}
          onSelect={onSelect}
          updateWorks={updateWorks}
        />
      ) : (
        <InfiniteMode
          key={key}
          _tab={_tab}
          isTimelineView={isTimelineView}
          setIsTimelineView={setIsTimelineView}
          onSelect={onSelect}
          updateWorks={updateWorks}
        />
      )}
    </div>
  )
}

/* ===============================================================
 * Pagination Mode
 * ===============================================================*/
function PaginationMode({
  _tab,
  page,
  setPage,
  isTimelineView,
  setIsTimelineView,
  onSelect,
  updateWorks,
}: {
  _tab?: string
  page: number
  setPage: (n: number) => void
  isTimelineView: boolean
  setIsTimelineView: (v: boolean) => void
  onSelect?: (index: string) => void
  updateWorks?: (works: FragmentOf<typeof PhotoAlbumWorkFragment>[]) => void
}) {
  const auth = useContext(AuthContext)
  const viewerRatings = useViewerRatings()
  const _t = useContentText()
  const [prevDataKey, setPrevDataKey] = useState<string>("")

  const offset = page * PER_PAGE
  const { data, loading, error, refetch } = useQuery(
    isTimelineView ? feedQuery : feedWorkListQuery,
    {
      skip: auth.isLoading || auth.isNotLoggedIn || !viewerRatings.isReady,
      variables: {
        limit: PER_PAGE,
        offset,
        feedWhere: { userId: auth.userId ?? "-1", type: "FOLLOW_TAG" },
        feedPostsWhere: { ratings: viewerRatings.normalRatings },
      },
      fetchPolicy: "cache-and-network",
      errorPolicy: "all",
    },
  )

  const posts = data?.feed?.posts ?? []
  useScrollRestoration("follow-tag-pagination", !!posts.length)

  const handlePageChange = (p: number) => {
    setPage(p)
  }

  // updateWorksを正しいタイミングで呼ぶ
  useEffect(() => {
    if (!updateWorks || !data?.feed?.posts || isTimelineView) return

    // データの一意性を確認するためのキーを作成
    const dataKey = `${page}-${data.feed.posts.length}-${data.feed.posts.map((p) => p.id).join(",")}`

    if (dataKey !== prevDataKey) {
      // @ts-ignore
      const works = data.feed.posts
        .map((p) => p.work)
        .filter((w) => !!w) as FragmentOf<typeof PhotoAlbumWorkFragment>[]

      updateWorks(works)
      setPrevDataKey(dataKey)
    }
  }, [data?.feed?.posts, updateWorks, page, isTimelineView, prevDataKey, _tab])

  if (auth.isLoading) return <Loader />
  if (auth.isNotLoggedIn || !auth.userId) return <NeedLoginMessage />
  if (!loading && posts.length === 0 && error !== undefined) {
    return <FeedLoadError onRetry={() => refetch()} />
  }
  if (!loading && posts.length === 0 && page > 0) {
    return <FeedPageEnd onBackToFirstPage={() => setPage(0)} />
  }
  if (!loading && posts.length === 0) return <NoDataMessage />

  return (
    <>
      <FeedContent
        posts={posts as PostItem[]}
        isTimelineView={isTimelineView}
        setIsTimelineView={setIsTimelineView}
        onSelect={onSelect}
      />

      <div className="h-8" />
      <div className="-translate-x-1/2 fixed bottom-[var(--aip-tabbar-h,0px)] left-1/2 z-10 w-full border-border/40 bg-background/95 p-2 backdrop-blur-sm supports-backdrop-filter:bg-background/80">
        <ResponsivePagination
          perPage={PER_PAGE}
          maxCount={1000}
          currentPage={page}
          onPageChange={handlePageChange}
        />
      </div>
    </>
  )
}

function InfiniteMode({
  _tab,
  isTimelineView,
  setIsTimelineView,
  onSelect,
  updateWorks,
}: {
  _tab?: string
  isTimelineView: boolean
  setIsTimelineView: (v: boolean) => void
  onSelect?: (index: string) => void
  updateWorks?: (works: FragmentOf<typeof PhotoAlbumWorkFragment>[]) => void
}) {
  const client = useApolloClient()
  const auth = useContext(AuthContext)
  const viewerRatings = useViewerRatings()
  const [_prevFlatLength, _setPrevFlatLength] = useState<number>(0)

  const feedWhere = useMemo(
    () => ({ userId: auth.userId ?? "-1", type: "FOLLOW_TAG" as const }),
    [auth.userId],
  )
  const feedPostsWhere = {
    ratings: viewerRatings.normalRatings,
  }
  const queryVars = { limit: PER_PAGE, offset: 0, feedWhere, feedPostsWhere }
  const QUERY = isTimelineView ? feedQuery : feedWorkListQuery

  /* キャッシュから初期ページ */
  const initialPages = useMemo(() => {
    if (auth.isLoading || auth.isNotLoggedIn) return []
    try {
      const cached = client.readQuery<{ feed?: { posts?: PostItem[] } }>({
        query: QUERY,
        variables: queryVars,
      })
      return cached?.feed?.posts?.length
        ? chunkPosts(cached.feed.posts, PER_PAGE)
        : []
    } catch {
      return []
    }
  }, [client, QUERY, queryVars, auth.isLoading, auth.isNotLoggedIn])

  const {
    data,
    fetchMore,
    loading: loadingFirst,
    error: firstError,
    refetch: refetchFirst,
  } = useQuery(QUERY, {
    skip: auth.isLoading || auth.isNotLoggedIn || !viewerRatings.isReady,
    variables: queryVars,
    fetchPolicy: "cache-and-network",
    nextFetchPolicy: "cache-first",
    errorPolicy: "all",
  })

  const storeKey = JSON.stringify({
    tv: isTimelineView,
    uid: auth.userId,
    ratings: feedPostsWhere.ratings.join("-"),
  })
  const { pages, appendPage, appendPages, replaceFirstPage, flat } =
    usePagedInfinite<PostItem>(initialPages, storeKey, {
      // 開いたままの画面で 1 ページ分より多く新着が増えたときに、間の作品が抜けないように読み直す
      resetOnFirstPageDisconnect: true,
    })

  /* useRef で “前回の先頭ページ ID 群” を保持 */
  const firstIdsRef = useRef<string>("")

  useEffect(() => {
    const posts = data?.feed?.posts
    if (!posts?.length) return // データなしなら終了

    /* 32件ごとに分割して先頭ページを取得 */
    const chunked = chunkPosts(posts, PER_PAGE)
    const newFirstIds = chunked[0].map((p) => p.id).join(",")

    /* 並びが変わっていればページ差し替え */
    if (newFirstIds !== firstIdsRef.current) {
      replaceFirstPage(chunked[0])
      if (chunked.length > 1) appendPages(chunked.slice(1))
      firstIdsRef.current = newFirstIds // 現在の ID を保存
    }
  }, [data?.feed?.posts, replaceFirstPage, appendPages])

  const _worksFromFlat = useMemo(
    () =>
      flat.map((p) => p.work).filter(Boolean) as unknown as FragmentOf<
        typeof PhotoAlbumWorkFragment
      >[],
    [flat],
  )

  const flatWorks = useMemo(
    () =>
      flat.map((p) => p.work).filter(Boolean) as unknown as FragmentOf<
        typeof PhotoAlbumWorkFragment
      >[],
    [flat],
  )

  const prevIdsRef = useRef<string>("")

  useEffect(() => {
    if (!updateWorks || isTimelineView || flatWorks.length === 0) return

    const ids = flatWorks.map((w) => w.id).join(",")
    if (ids !== prevIdsRef.current) {
      updateWorks(flatWorks)
      prevIdsRef.current = ids
    }
  }, [updateWorks, isTimelineView, flatWorks])

  const ready = initialPages.length > 0 || !!data?.feed?.posts?.length
  useScrollRestoration("follow-tag-infinite", ready)

  const fetchPage = useCallback(
    async (offset: number) => {
      const res = await fetchMore({
        variables: { ...queryVars, offset },
      })
      const posts = res.data?.feed?.posts as PostItem[] | undefined
      // errorPolicy が all だと、失敗しても reject されず data が空で返る
      if (posts === undefined) {
        throw new Error("Failed to load the feed page")
      }
      return posts
    },
    [fetchMore, queryVars],
  )

  const { hasNext, isLoadingMore, isLoadMoreFailed, loadMore, retryLoadMore } =
    useFeedLoadMore<PostItem>({
      perPage: PER_PAGE,
      flatLength: flat.length,
      isReady: !loadingFirst,
      resetKey: storeKey,
      fetchPage,
      appendPage,
    })

  const sentinelRef = useInfiniteScroll(loadMore, {
    hasNext,
    loading: loadingFirst,
  })

  if (auth.isLoading) return <Loader />
  if (auth.isNotLoggedIn || !auth.userId) return <NeedLoginMessage />
  if (!loadingFirst && flat.length === 0 && firstError !== undefined) {
    return <FeedLoadError onRetry={() => refetchFirst()} />
  }
  if (!loadingFirst && flat.length === 0) return <NoDataMessage />

  return (
    <div className="space-y-8">
      {pages.map((p, idx) => (
        <div key={idx.toString()} className="w-full">
          <FeedContent
            posts={p}
            isTimelineView={isTimelineView}
            setIsTimelineView={setIsTimelineView}
            onSelect={onSelect}
          />
          {/* ページ間の視覚的区切り（最後のページ以外） */}
          {idx < pages.length - 1 && !isTimelineView && (
            <div className="mt-8 border-muted/20 border-t" />
          )}
        </div>
      ))}
      {isLoadingMore && <Loader />}
      {hasNext && <div ref={sentinelRef} style={{ height: 1 }} />}
      {isLoadMoreFailed && <FeedLoadError onRetry={retryLoadMore} />}
    </div>
  )
}

/* ===============================================================
 * Feed Content (Timeline / Grid) — タイムライン切り替えボタンは上位で表示済
 * ===============================================================*/
function FeedContent({
  posts,
  isTimelineView,
  setIsTimelineView: _setIsTimelineView,
  onSelect,
}: {
  posts: PostItem[]
  isTimelineView: boolean
  setIsTimelineView: (v: boolean) => void
  onSelect?: (index: string) => void
}) {
  const t = useContentText()
  const [hiddenComments, setHiddenComments] = useState<Record<string, boolean>>(
    {},
  )
  const [subWorksVisible, setSubWorksVisible] = useState<
    Record<string, boolean>
  >({})

  const works = posts
    .filter(
      (p): p is PostItem & { work: NonNullable<PostItem["work"]> } => !!p.work,
    )
    .map((p) => p.work)
  if (works.length === 0) return null

  const toggleCommentsVisibility = (id: string) =>
    setHiddenComments((prev) => ({ ...prev, [id]: !prev[id] }))
  const toggleSubWorksVisibility = (id: string) =>
    setSubWorksVisible((prev) => ({ ...prev, [id]: !prev[id] }))

  return isTimelineView ? (
    <TimelineView
      works={works}
      t={t}
      hiddenComments={hiddenComments}
      subWorksVisible={subWorksVisible}
      toggleCommentsVisibility={toggleCommentsVisibility}
      toggleSubWorksVisibility={toggleSubWorksVisibility}
      onSelect={onSelect}
      index={posts.findIndex((p) => p.work?.id === works[0].id) ?? 0}
    />
  ) : (
    <GridView works={works} onSelect={onSelect} />
  )
}

/* Timeline View component */
function TimelineView({
  works,
  t,
  hiddenComments,
  subWorksVisible,
  toggleCommentsVisibility,
  toggleSubWorksVisibility,
  onSelect,
  index: _index,
}: {
  works: NonNullable<PostItem["work"]>[]
  t: ContentText
  hiddenComments: Record<string, boolean>
  subWorksVisible: Record<string, boolean>
  toggleCommentsVisibility: (id: string) => void
  toggleSubWorksVisibility: (id: string) => void
  onSelect?: (index: string) => void
  index: number
}) {
  const { t: tl } = useLingui()
  return (
    <div className="m-auto w-full space-y-4">
      {works.map((work) => (
        <Card key={work.id} className="rounded-lg border">
          <CardHeader className="m-auto flex max-w-[1200px] justify-start">
            <div className="flex items-center space-x-2">
              <Avatar>
                <AvatarImage
                  className="rounded-full"
                  src={toIconImageUrl(work.user?.iconUrl)}
                  alt=""
                />
                <AvatarFallback />
              </Avatar>
              <Link
                to={`/users/${work.user?.login}`}
                className="flex items-center space-x-2"
              >
                <div className="font-semibold text-md">{work.user?.name}</div>
                <div className="text-sm">@{work.user?.login}</div>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="m-auto max-w-[1200px]">
            <Suspense fallback={<Loader />}>
              <div className="w-full md:flex md:space-x-8">
                <div className="space-y-2 md:w-1/2 md:max-w-[560px]">
                  <div className="relative">
                    <Link to={`/posts/${work.id}`}>
                      <img
                        src={toResizedImageUrl(
                          work.largeThumbnailImageURL,
                          640,
                        )}
                        alt={t.workTitle(work.title, work.enTitle, work)}
                        className="w-full rounded-md"
                      />
                    </Link>
                    {onSelect ? (
                      <button
                        type="button"
                        className="block h-full w-full overflow-hidden rounded"
                        onClick={() => onSelect?.(work.id)}
                      >
                        <Link to={`/posts/${work.id}`}>
                          <img
                            src={toResizedImageUrl(
                              work.largeThumbnailImageURL,
                              640,
                            )}
                            alt={t.workTitle(work.title, work.enTitle, work)}
                            className="w-full rounded-md"
                          />
                        </Link>
                      </button>
                    ) : (
                      <Link to={`/posts/${work.id}`}>
                        <img
                          src={toResizedImageUrl(
                            work.largeThumbnailImageURL,
                            640,
                          )}
                          alt={t.workTitle(work.title, work.enTitle, work)}
                          className="w-full rounded-md"
                        />
                      </Link>
                    )}

                    {work.subWorks?.length ? (
                      <>
                        {!subWorksVisible[work.id] && (
                          <div className="absolute inset-x-0 bottom-0 h-16 rounded-b-md bg-gradient-to-t from-black/80 to-transparent" />
                        )}
                        <Button
                          className="-translate-x-1/2 absolute bottom-2 left-1/2 transform rounded-full opacity-80"
                          variant="secondary"
                          onClick={() => toggleSubWorksVisibility(work.id)}
                        >
                          {subWorksVisible[work.id]
                            ? tl`閉じる`
                            : tl`もっと見る(${work.subWorks.length})`}
                        </Button>
                        {subWorksVisible[work.id] &&
                          work.subWorks.map(
                            (sw, i) =>
                              sw.imageUrl && (
                                <Link
                                  key={i.toString()}
                                  to={`/posts/${work.id}`}
                                >
                                  <img
                                    src={sw.imageUrl}
                                    alt={t.workTitle(
                                      work.title,
                                      work.enTitle,
                                      work,
                                    )}
                                    className="w-full rounded-md"
                                  />
                                </Link>
                              ),
                          )}
                      </>
                    ) : null}
                  </div>
                  <div className="font-semibold text-md">
                    {t.workTitle(work.title, work.enTitle, work)}
                  </div>
                  <div>
                    {t.text(work.description, work.enDescription, {
                      translations: work.descriptionTranslations,
                      sourceLocale: work.sourceLocale,
                    })}
                  </div>
                  <div className="flex items-center space-x-4">
                    <LikeButton
                      size={40}
                      text={tl`いいね`}
                      targetWorkId={work.id}
                      targetWorkOwnerUserId={work.user?.id ?? ""}
                      defaultLiked={work.isLiked}
                      defaultLikedCount={work.likesCount}
                      isBackgroundNone={false}
                      strokeWidth={2}
                    />
                    <Button
                      variant="secondary"
                      className="flex items-center space-x-1"
                      onClick={() => toggleCommentsVisibility(work.id)}
                    >
                      <MessageCircleIcon className="size-5" />
                      <span>{work.commentsCount}</span>
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-x-4">
                    {work.tagNames?.map((tag, index) => {
                      const label = t.tag(
                        tag,
                        work.enTagNames?.[index],
                        null,
                        work.localizedTagNames?.[index],
                      )
                      if (label === null) return null
                      return (
                        <Link key={tag} to={`/tags/${tag}`} className="p-0">
                          <Button variant="link" className="p-0">
                            {label}
                          </Button>
                        </Link>
                      )
                    })}
                  </div>
                  <div className="text-sm">
                    {work.createdAt ? toDateTimeText(work.createdAt) : ""}
                  </div>
                </div>
                <div
                  className={cn(
                    hiddenComments[work.id] ? "block" : "hidden",
                    "w-full overflow-y-auto md:block",
                  )}
                >
                  {work.isCommentsEditable && work.comments && (
                    <WorkCommentList
                      workId={work.id}
                      comments={work.comments}
                      defaultShowCommentCount={3}
                      workOwnerIconImageURL={work.user?.iconUrl}
                    />
                  )}
                </div>
              </div>
            </Suspense>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

/* Grid View component */
function GridView({
  works,
  onSelect,
}: {
  works: NonNullable<PostItem["work"]>[]
  onSelect?: (index: string) => void
}) {
  const t = useContentText()
  // モバイル最適化: 小さい画面では最適化グリッドを使用
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768

  if (isMobile) {
    const optimizedWorks = works.map((work) => ({
      id: work.id,
      title: t.workTitle(work.title, work.enTitle, work),
      imageUrl: work.largeThumbnailImageURL,
      width: 300, // fallback width for mobile
      height: 200, // fallback height for mobile
      userId: work.user?.id,
      userName: work.user?.name,
      userIcon: work.user?.iconUrl ?? undefined,
    }))

    return (
      <div className="m-auto w-full space-y-4">
        <OptimizedWorkGrid
          works={optimizedWorks}
          onWorkClick={onSelect}
          gridCols={3}
          itemHeight={180}
        />
      </div>
    )
  }

  return (
    <div className="m-auto w-full space-y-4">
      <ResponsivePhotoWorksAlbum
        works={works as unknown as FragmentOf<typeof PhotoAlbumWorkFragment>[]}
        size="large"
        isShowProfile
        autoPlayVideoPreview={true}
        onSelect={onSelect}
      />
    </div>
  )
}

/* Helper components */
function Loader() {
  return (
    <div className="flex justify-center py-8">
      <Loader2Icon className="size-8 animate-spin text-border" />
    </div>
  )
}

function NeedLoginMessage() {
  const { t } = useLingui()
  return (
    <div className="flex h-64 items-center justify-center">
      <p className="text-center">
        {t`ログインすることでユーザやタグをフォローして、タイムラインで作品を楽しむことができます`}
      </p>
    </div>
  )
}

function NoDataMessage() {
  const { t } = useLingui()
  return (
    <div className="flex min-h-48 items-center justify-center rounded-2xl bg-muted/50 p-6">
      <p className="text-center text-muted-foreground text-sm leading-relaxed">
        {t`ここにはタグを登録したあとに投稿された作品が届きます。上のタグを押すと、これまでの作品も見られます`}
      </p>
    </div>
  )
}
