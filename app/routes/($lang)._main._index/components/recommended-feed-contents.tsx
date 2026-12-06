import { Trans, useLingui } from "@lingui/react/macro"
import { useApolloClient, useQuery } from "@apollo/client/index"
import { type FragmentOf, graphql } from "gql.tada"
import { EyeOffIcon, Loader2Icon, SparklesIcon } from "lucide-react"
import {
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { toast } from "sonner"
import {
  PhotoAlbumWorkFragment,
  ResponsivePhotoWorksAlbum,
} from "~/components/responsive-photo-works-album"
import { AuthContext } from "~/contexts/auth-context"
import { useGridLayout } from "~/hooks/use-grid-layout"
import { useViewerHiddenUserIds } from "~/hooks/use-viewer-hidden-user-ids"
import { filterWorksByRatings } from "~/utils/viewer-ratings"
import { useViewerRatings } from "~/hooks/use-viewer-ratings"
import { Link } from "~/lib/app/locale-router"
import { HomeGuestJoinCard } from "~/routes/($lang)._main._index/components/home-guest-join-card"
import { HomeNewWorksSkeleton } from "~/routes/($lang)._main._index/components/home-new-works-skeleton"
import { RecommendedFeedShelf } from "~/routes/($lang)._main._index/components/recommended-feed-shelf"
import { useFeedEvents } from "~/routes/($lang)._main._index/hooks/use-feed-events"
import { useInfiniteScroll } from "~/routes/($lang)._main._index/hooks/use-infinite-scroll"
import {
  pickRecommendedFeedSnapshot,
  readRecommendedFeedSnapshot,
  saveRecommendedFeedSnapshot,
} from "~/routes/($lang)._main._index/utils/recommended-feed-snapshot"

export const RECOMMENDED_PER_PAGE = 32

/** 一覧を区切って、途中に棚（フォロー新着・お気に入りタグ新着）を差し込む位置 */
const SHELF_AT = [24, 56]

type Work = FragmentOf<typeof PhotoAlbumWorkFragment>

/** 届く前の空の一覧（毎回新しい配列にすると、一覧を受け取る親の更新が止まらなくなる） */
const NO_WORKS: Work[] = []

type Props = {
  /** サーバーで取ったログインしていない人向けの最初の一覧（すぐ出すため） */
  initialWorks: Work[]
  onSelect?: (index: string) => void
  updateWorks?: (works: Work[]) => void
  /** R18 のおすすめ（R18 の作品から選ぶ。サーバーでは取らず、表示してから読む） */
  isSensitive?: boolean
}

/**
 * 「おすすめ」の一覧（続けてスクロールで読み込む）
 * ログイン中はフォロー・いいねの傾向に合わせた並び、ログインしていなければ反応の勢いと新しさの並び
 */
export function RecommendedFeedContents(props: Props) {
  const { t: tl } = useLingui()
  const authContext = useContext(AuthContext)
  const viewerRatings = useViewerRatings()
  const isSquare = useGridLayout().gridLayout === "square"

  const isSensitive = props.isSensitive === true

  // おすすめは全年齢・R15 の中から（R18 は R18 のページのおすすめで見る）
  const ratings = useMemo(
    () =>
      isSensitive
        ? viewerRatings.sensitiveRatings.filter((rating) => rating === "R18")
        : viewerRatings.normalRatings.filter(
            (rating) => rating === "G" || rating === "R15",
          ),
    [isSensitive, viewerRatings.normalRatings, viewerRatings.sensitiveRatings],
  )

  /** ログインしていない人向けの並び（全年齢は最初の一覧をサーバーで取ってある） */
  const guestRatings = useMemo<("G" | "R15" | "R18")[]>(
    () => (isSensitive ? ["R18"] : ["G", "R15"]),
    [isSensitive],
  )

  // ログインしていない人と、ログイン状態を確認中（サーバーでの描画を含む）は、サーバーで取った一覧を出す
  const isPersonal = authContext.isLoggedIn && viewerRatings.isReady

  const client = useApolloClient()

  // R18 はサーバーで取っていないので、ログインしていない人の並びもここで読む
  const isGuestQuery = isSensitive && !isPersonal && !authContext.isLoading
  const { data, loading, error } = useQuery(recommendedFeedWorksQuery, {
    skip: !isPersonal && !isGuestQuery,
    variables: {
      offset: 0,
      limit: RECOMMENDED_PER_PAGE,
      ratings: isPersonal && ratings.length > 0 ? ratings : guestRatings,
    },
    // 並びは人ごとに変わるので、毎回取り直す
    fetchPolicy: "network-only",
    nextFetchPolicy: "cache-first",
  })

  const [extraWorks, setExtraWorks] = useState<Work[]>([])
  const [hasNext, setHasNext] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  const personalWorks = data?.recommendedFeedWorks
  const userId = authContext.userId
  const ratingsKey = ratings.join(",")

  // 前回のあなた向けの一覧（届くまで全員向けの一覧を出して、届いたら全部入れ替わるのを避ける）。
  // 出したらこの回は入れ替えない
  const [snapshotWorks, setSnapshotWorks] = useState<Work[] | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: ログインが分かったときに 1 回だけ
  useEffect(() => {
    if (isSensitive) return
    if (!isPersonal || userId === null) {
      if (authContext.isNotLoggedIn) setSnapshotWorks(null)
      return
    }
    if (snapshotWorks !== null || personalWorks !== undefined) return
    const works = pickRecommendedFeedSnapshot(
      readRecommendedFeedSnapshot<Work>(),
      { userId, ratingsKey, now: Date.now() },
    )
    if (works !== null) setSnapshotWorks(works)
  }, [isSensitive, isPersonal, userId, ratingsKey, authContext.isNotLoggedIn])

  // 取り直した並びは次に開いたときのために覚えておく
  useEffect(() => {
    if (isSensitive || !isPersonal || userId === null) return
    if (personalWorks === undefined || personalWorks.length === 0) return
    saveRecommendedFeedSnapshot({
      userId,
      ratingsKey,
      savedAt: Date.now(),
      works: personalWorks,
    })
  }, [isSensitive, isPersonal, userId, ratingsKey, personalWorks])

  const isShowingSnapshot = !isSensitive && isPersonal && snapshotWorks !== null

  // あなた向けの並びが届くまでは、サーバーで取った一覧（または前回の一覧）を出しておく
  const isUsingInitial = isSensitive
    ? !isPersonal
    : !isPersonal || (personalWorks === undefined && !isShowingSnapshot)
  // サーバーの一覧は G と R15。一覧の上のボタンで R-15 を隠しているときは外す
  const initialWorks = useMemo(
    () => filterWorksByRatings(props.initialWorks, viewerRatings.normalRatings),
    [props.initialWorks, viewerRatings.normalRatings],
  )
  const baseWorks = isShowingSnapshot
    ? (snapshotWorks ?? NO_WORKS)
    : isSensitive || !isUsingInitial
      ? (personalWorks ?? NO_WORKS)
      : initialWorks

  // 並びが入れ替わったら、続きの読み込みもやり直す
  // biome-ignore lint/correctness/useExhaustiveDependencies: 入れ替わったときだけ
  useEffect(() => {
    setExtraWorks([])
    setHasNext(true)
  }, [isUsingInitial])

  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set())
  // ブロック・ミュートした人の作品は出さない（おすすめの API とサーバーで取った一覧は絞っていない）
  const hiddenUserIds = useViewerHiddenUserIds()

  const works = useMemo(() => {
    const seen = new Set<string>()
    return [...baseWorks, ...extraWorks].filter((work) => {
      if (seen.has(work.id) || hiddenIds.has(work.id)) return false
      const userId = (work as { user?: { id?: string } | null }).user?.id
      if (userId && hiddenUserIds.has(userId)) return false
      seen.add(work.id)
      return true
    })
  }, [baseWorks, extraWorks, hiddenIds, hiddenUserIds])

  // 見た・開いた・興味なしを記録して、おすすめの並べ替えと学習に使う
  const feedEvents = useFeedEvents()
  const listRef = useRef<HTMLDivElement>(null)
  const { observe } = feedEvents
  // biome-ignore lint/correctness/useExhaustiveDependencies: 一覧が出たときに見張り始める
  useEffect(() => observe(listRef.current), [observe, works.length > 0])

  const onHide = useCallback(
    (workId: string) => {
      feedEvents.record(workId, "HIDE")
      setHiddenIds((current) => new Set(current).add(workId))
      toast(tl`この作品を表示しないようにしました。似た作品も出にくくなります`)
    },
    [feedEvents, tl],
  )

  const onSelect = props.onSelect
    ? (workId: string) => {
        feedEvents.record(workId, "CLICK")
        props.onSelect?.(workId)
      }
    : undefined

  const renderHideButton = (workId: string) =>
    authContext.isLoggedIn ? (
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          onHide(workId)
        }}
        title={tl`興味なし`}
        aria-label={tl`興味なし`}
        className="absolute top-1.5 right-1.5 z-20 flex size-7 items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition-opacity focus:opacity-100 group-hover/item:opacity-100 [@media(hover:none)]:opacity-70 hover:bg-black/75"
      >
        <EyeOffIcon className="size-3.5" />
      </button>
    ) : null

  const chunks = useMemo(() => {
    const result: Work[][] = []
    let start = 0
    for (const end of [...SHELF_AT, Number.POSITIVE_INFINITY]) {
      const chunk = works.slice(start, end)
      if (chunk.length > 0) result.push(chunk)
      start = end
    }
    return result
  }, [works])

  /** 一覧の position 件目の前に差し込む棚 */
  const renderShelf = (position: number) => {
    // 棚（フォロー新着・お気に入りタグ新着）は全年齢のものなので、R18 では登録の案内だけ
    if (isSensitive) {
      return position === SHELF_AT[0] && authContext.isNotLoggedIn ? (
        <HomeGuestJoinCard />
      ) : null
    }
    if (position === SHELF_AT[0]) {
      return (
        <>
          {authContext.isNotLoggedIn && <HomeGuestJoinCard />}
          <RecommendedFeedShelf
            type="FOLLOW_USER"
            title={tl`フォロー新着`}
            link="/follow-user-works"
          />
        </>
      )
    }
    if (position === SHELF_AT[1]) {
      return (
        <RecommendedFeedShelf
          type="FOLLOW_TAG"
          title={tl`お気に入りタグの新着`}
          link="/follow-tag-works"
        />
      )
    }
    return null
  }

  const { updateWorks } = props
  useEffect(() => {
    updateWorks?.(works)
  }, [works, updateWorks])

  const loadMore = useCallback(async () => {
    if (isLoadingMore || !hasNext) return
    setIsLoadingMore(true)
    try {
      const result = await client.query({
        query: recommendedFeedWorksQuery,
        variables: {
          offset: works.length,
          limit: RECOMMENDED_PER_PAGE,
          ratings:
            isUsingInitial || ratings.length === 0 ? guestRatings : ratings,
        },
        fetchPolicy: "network-only",
      })
      const next = result.data?.recommendedFeedWorks ?? []
      setExtraWorks((current) => [...current, ...next])
      if (next.length < RECOMMENDED_PER_PAGE) setHasNext(false)
    } catch {
      setHasNext(false)
    } finally {
      setIsLoadingMore(false)
    }
  }, [
    isLoadingMore,
    hasNext,
    client,
    works.length,
    isUsingInitial,
    ratings,
    guestRatings,
  ])

  const sentinelRef = useInfiniteScroll(() => void loadMore(), {
    hasNext: hasNext && works.length > 0,
    loading: isLoadingMore,
  })

  // R18 は最初の一覧をサーバーで取っていないので、届くまで読み込み中を出す
  const isWaitingSensitive =
    isSensitive && error === undefined && personalWorks === undefined
  if (works.length === 0 && (loading || isWaitingSensitive)) {
    return <HomeNewWorksSkeleton view="new" isPagination={false} />
  }

  if (works.length === 0) {
    return (
      <p className="py-10 text-center text-muted-foreground text-sm">
        {error
          ? tl`おすすめを読み込めませんでした。少し待ってから開き直してください`
          : tl`ここ数日の作品がまだありません`}
      </p>
    )
  }

  return (
    <div className="space-y-4">
      {authContext.isLoggedIn ? (
        <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
          <SparklesIcon className="size-3.5" />
          {tl`ここ3日の新しい作品から、フォローやいいねに合わせて選んでいます。いいね・フォロー・お気に入りタグを増やすほど、あなた向けになります`}
        </p>
      ) : (
        <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
          <SparklesIcon className="size-3.5" />
          {tl`ここ3日の新しい作品から、反応の多いものを選んでいます。`}
          <Link to="/login" className="underline">
            {tl`ログインすると、あなた向けのおすすめになります`}
          </Link>
        </p>
      )}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: 開いた作品を記録するだけ（操作は中のリンクとボタン） */}
      <div
        ref={listRef}
        className="space-y-6"
        onClickCapture={(event) => {
          const link = (event.target as HTMLElement).closest(
            "a[href*='/posts/']",
          )
          const workId = link
            ?.getAttribute("href")
            ?.match(/\/posts\/(\d+)/)?.[1]
          if (workId) feedEvents.record(workId, "CLICK")
        }}
      >
        {isSquare ? (
          // 正方形は 1 つの格子に棚を差し込む（区切りで最後の行が埋まらず穴が空かないよう、後ろの作品で詰める）
          <ResponsivePhotoWorksAlbum
            works={works}
            isShowProfile={true}
            onSelect={onSelect}
            priorityCount={8}
            renderItemOverlay={renderHideButton}
            renderAfterItem={(index) =>
              index + 1 < works.length ? renderShelf(index + 1) : null
            }
          />
        ) : (
          chunks.map((chunk, index) => (
            <Fragment key={chunk[0]?.id ?? index}>
              <ResponsivePhotoWorksAlbum
                works={chunk}
                isShowProfile={true}
                onSelect={onSelect}
                priorityCount={index === 0 ? 8 : 0}
                renderItemOverlay={renderHideButton}
              />
              {index < chunks.length - 1 && (
                <div className="space-y-4">{renderShelf(SHELF_AT[index])}</div>
              )}
            </Fragment>
          ))
        )}
      </div>
      <div ref={sentinelRef} className="h-10" />
      {isLoadingMore && (
        <div className="flex justify-center py-4">
          <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
        </div>
      )}
      {!hasNext && (
        <p className="py-6 text-center text-muted-foreground text-sm">
          <Trans>
            ここ3日のおすすめは以上です。もっと見るなら
            <Link
              to={isSensitive ? "/r?tab=new" : "/new-works"}
              className="mx-1 underline"
            >
              新着
            </Link>
            へ
          </Trans>
        </p>
      )}
    </div>
  )
}

export const recommendedFeedWorksQuery = graphql(
  `query RecommendedFeedWorks($offset: Int!, $limit: Int!, $ratings: [Rating!]) {
    recommendedFeedWorks(offset: $offset, limit: $limit, ratings: $ratings) {
      ...PhotoAlbumWork
    }
  }`,
  [PhotoAlbumWorkFragment],
)
