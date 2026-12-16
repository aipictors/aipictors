import { useApolloClient, useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { useFetcher, useLocation } from "@remix-run/react"
import { graphql } from "gql.tada"
import {
  ChevronRightIcon,
  ExternalLinkIcon,
  HashIcon,
  HeartIcon,
  Loader2Icon,
  PanelsTopLeftIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  UsersIcon,
  XIcon,
} from "lucide-react"
import { useContext, useEffect, useMemo, useState } from "react"
import type { BreadcrumbList, CollectionPage, WithContext } from "schema-dts"
import { AdSlot } from "~/components/ads/ad-slot"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import {
  appPillRowClassName,
  appPillTabClassName,
} from "~/components/app/app-pill-tab"
import { TagFollowButton } from "~/components/button/tag-follow-button"
import { GridLayoutToggle } from "~/components/grid-layout-toggle"
import { LinkPagination } from "~/components/link-pagination"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { ResponsivePhotoWorksAlbum } from "~/components/responsive-photo-works-album"
import { Button } from "~/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import { WorkViewerDialog } from "~/components/work/lazy-work-viewer-dialog"
import { config } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { useContentText } from "~/hooks/use-content-text"
import { useWorkDialogUrl } from "~/hooks/use-work-dialog-url"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { isPlainLeftClick } from "~/lib/is-plain-left-click"
import { cn } from "~/lib/utils"
import type { loader } from "~/routes/($lang)._main.tags.$tag._index/route"
import {
  TAG_WEEKLY_LIMIT,
  tagPageWorksQuery,
  toTagWorksWhere,
} from "~/routes/($lang)._main.tags.$tag._index/tag-page-data"
import {
  isTagPageNarrowed,
  TAG_PAGE_DEFAULT_RATING,
  TAG_PAGE_MAX_PAGE,
  TAG_PAGE_SIZE,
  type TagPageOrderBy,
  type TagPagePeriod,
  type TagPageQuery,
  type TagPageRating,
  type TagPageStyle,
  type TagPageWorkType,
  toRatings,
  toTagPageSearch,
} from "~/routes/($lang)._main.tags.$tag._index/tag-page-query"
import {
  type TagWorkOpenMode,
  useTagWorkOpenMode,
} from "~/routes/($lang)._main.tags.$tag._index/use-tag-work-open-mode"
import { ALL_AGES_SWITCH_LINK_ATTRIBUTE } from "~/utils/content-mode"
import { getPathLocale, toLocalePathPrefix } from "~/utils/locale-path"
import {
  toResizedImageDensitySrcSet,
  toResizedImageUrl,
} from "~/utils/resized-image-url"
import { withIconUrlFallback } from "~/utils/with-icon-url-fallback"

type LoaderData = Awaited<ReturnType<typeof loader>>

type Props = LoaderData & {
  /** R18 のタグページ（/r/tags/:tag）。リンクを /r に揃え、年齢区分の絞り込みを出さない */
  isSensitive?: boolean
}

/** 並び順の行に出す並び順。ブックマーク・コメント順は「絞り込み」の中に置き、行には絵柄を並べる */
const MAIN_ORDERS: TagPageOrderBy[] = [
  "LIKES_COUNT",
  "DATE_CREATED",
  "VIEWS_COUNT",
]
const SUB_ORDERS: TagPageOrderBy[] = ["BOOKMARKS_COUNT", "COMMENTS_COUNT"]

const viewerFollowedTagsQuery = graphql(
  `query TagPageViewerFollowedTags($offset: Int!, $limit: Int!) {
    viewer {
      id
      followingTags(offset: $offset, limit: $limit) {
        id
        name
      }
    }
  }`,
)

/**
 * タグページ（/tags/:tag、/r/tags/:tag）
 * 並び順・絞り込み・ページは URL で持ち、サーバーで描画する（共有・検索エンジンのため）
 */
/**
 * 押すと移動するボタン。並び替え・絞り込みの組み合わせの URL を HTML のリンクに出さない
 * （robots.txt を守らない自動ブラウザがリンクをたどって組み合わせを開き、そのたびに DB を読んでいた）
 */
function NavButton(
  props: {
    to: string
    replace?: boolean
    children: React.ReactNode
  } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick">,
) {
  const { to, replace, children, ...rest } = props
  const navigate = useNavigate()
  return (
    <button
      type="button"
      {...rest}
      onClick={() => navigate(to, { replace, preventScrollReset: true })}
    >
      {children}
    </button>
  )
}

/**
 * 小さな切り替え（年齢・期間・種類）。押すと URL を変えるボタン（NavButton）を並べる
 */
function Segmented<T extends string>(props: {
  legend: string
  items: { value: T; label: string; to: string }[]
  active: T
}) {
  return (
    <fieldset className="relative inline-flex shrink-0 rounded-full border bg-muted/40 p-0.5">
      <legend className="sr-only">{props.legend}</legend>
      {props.items.map((item) => {
        const isActive = props.active === item.value
        return (
          <NavButton
            key={item.value}
            to={item.to}
            replace
            aria-pressed={isActive}
            className={cn(
              "flex h-8 items-center whitespace-nowrap rounded-full px-2.5 font-medium text-xs transition-colors sm:px-3",
              isActive
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </NavButton>
        )
      })}
    </fieldset>
  )
}

/**
 * 作品を押したときの開き方の切り替え（ダイアログ／作品ページ）。サムネイルの並べ方の切り替えと同じ見た目
 */
function WorkOpenModeToggle(props: {
  value: TagWorkOpenMode
  onChange: (value: TagWorkOpenMode) => void
  className?: string
}) {
  const { t: tl } = useLingui()
  const itemClass = (isActive: boolean) =>
    cn(
      "flex h-8 items-center gap-1 rounded-full px-2 font-medium text-xs transition-colors sm:gap-1.5 sm:px-2.5",
      isActive
        ? "bg-background text-foreground shadow-sm"
        : "text-muted-foreground hover:text-foreground",
    )
  return (
    <fieldset
      className={cn(
        "relative inline-flex rounded-full border bg-muted/40 p-0.5",
        props.className,
      )}
    >
      <legend className="sr-only">{tl`作品の開き方`}</legend>
      <button
        type="button"
        aria-pressed={props.value === "dialog"}
        title={tl`一覧の上に重ねて作品を開く（前後の作品へ送れる）`}
        onClick={() => props.onChange("dialog")}
        className={itemClass(props.value === "dialog")}
      >
        <PanelsTopLeftIcon className="size-3.5" />
        <span>
          {tl({ message: "ポップアップ", context: "Open in dialog" })}
        </span>
      </button>
      <button
        type="button"
        aria-pressed={props.value === "page"}
        title={tl`作品のページへ移動して開く`}
        onClick={() => props.onChange("page")}
        className={itemClass(props.value === "page")}
      >
        <ExternalLinkIcon className="size-3.5" />
        <span>{tl({ message: "ページ", context: "Open as page" })}</span>
      </button>
    </fieldset>
  )
}

/**
 * フォロー中のユーザーの作品（?following=1）。ログインしている人ごとに違うので、サーバーで描画せずブラウザで読む
 */
function useFollowingTagWorks(props: {
  where: ReturnType<typeof toTagWorksWhere>
  enabled: boolean
}) {
  const apolloClient = useApolloClient()
  const { data, loading, error, refetch } = useQuery(tagPageWorksQuery, {
    skip: !props.enabled,
    variables: { offset: 0, limit: TAG_PAGE_SIZE, where: props.where },
    fetchPolicy: "cache-and-network",
  })
  type Work = NonNullable<typeof data>["tagWorks"][number]
  const [extraWorks, setExtraWorks] = useState<Work[]>([])
  const [page, setPage] = useState(0)
  const [lastBatchSize, setLastBatchSize] = useState(0)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const whereKey = JSON.stringify(props.where)

  // 条件が変わったら続きのページをリセット
  useEffect(() => {
    setExtraWorks([])
    setPage(0)
  }, [whereKey])

  const firstWorks = data?.tagWorks ?? []
  useEffect(() => {
    if (page === 0) setLastBatchSize(firstWorks.length)
  }, [firstWorks.length, page])

  const loadMore = async () => {
    if (isLoadingMore) return
    setIsLoadingMore(true)
    try {
      const nextPage = page + 1
      const resp = await apolloClient.query({
        query: tagPageWorksQuery,
        variables: {
          offset: nextPage * TAG_PAGE_SIZE,
          limit: TAG_PAGE_SIZE,
          where: props.where,
        },
        fetchPolicy: "network-only",
      })
      const nextWorks = resp.data.tagWorks
      setExtraWorks((current) => {
        const ids = new Set([...firstWorks, ...current].map((work) => work.id))
        return [...current, ...nextWorks.filter((work) => !ids.has(work.id))]
      })
      setPage(nextPage)
      setLastBatchSize(nextWorks.length)
    } finally {
      setIsLoadingMore(false)
    }
  }

  return {
    works: [...firstWorks, ...extraWorks],
    isLoading: loading && firstWorks.length === 0,
    // 読めなかったとき（「見つかりません」と区別して、もう一度読むボタンを出す）
    isError: error !== undefined && firstWorks.length === 0,
    retry: () => refetch(),
    isLoadingMore,
    hasMore: lastBatchSize >= TAG_PAGE_SIZE && page < TAG_PAGE_MAX_PAGE,
    loadMore,
  }
}

/**
 * 年齢・絵柄・期間・種類・ユーザー・プロンプトの絞り込みをまとめて開くボタン。選んでいる数を出す
 */
function TagPageFilterButton(props: {
  activeCount: number
  label: string
  children: React.ReactNode
}) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 font-bold text-sm transition-colors",
            props.activeCount > 0
              ? "border-foreground text-foreground"
              : "bg-background text-foreground/75 hover:text-foreground",
          )}
        >
          <SlidersHorizontalIcon className="size-4" />
          <span className="max-sm:sr-only">{props.label}</span>
          {props.activeCount > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-foreground font-bold text-[11px] text-background tabular-nums">
              {props.activeCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        collisionPadding={8}
        className="w-[min(22rem,calc(100vw-1rem))] space-y-3 p-3"
        // 選んだら閉じて一覧を見せる
        onClickCapture={(event) => {
          if ((event.target as HTMLElement).closest("button[aria-pressed]")) {
            setIsOpen(false)
          }
        }}
      >
        {props.children}
      </PopoverContent>
    </Popover>
  )
}

function FilterGroup(props: {
  label: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("space-y-1.5", props.className)}>
      <p className="font-semibold text-muted-foreground text-xs">
        {props.label}
      </p>
      {props.children}
    </div>
  )
}

export function TagPageView(props: Props) {
  const t = useContentText()
  const { t: tl } = useLingui()
  const location = useLocation()
  const navigate = useNavigate()
  const authContext = useContext(AuthContext)
  const locale = getPathLocale(location.pathname)
  const basePath = location.pathname

  const { query } = props

  // 「もっと見る」で読み込んだ続きのページ
  const fetcher = useFetcher<LoaderData>()
  const [extraWorks, setExtraWorks] = useState<LoaderData["works"]>([])
  const [loadedPage, setLoadedPage] = useState(query.page)
  // 最後に読んだページの件数（期間・種類で絞った一覧は件数を数えないので、1 ページ分あれば続きがあるとみなす）
  const [lastBatchSize, setLastBatchSize] = useState(props.works.length)

  // URL（並び順・絞り込み・ページ）が変わったら追加分をリセット
  useEffect(() => {
    setExtraWorks([])
    setLoadedPage(query.page)
    setLastBatchSize(props.works.length)
  }, [props.works, query.page])

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) return
    const nextWorks = fetcher.data.works
    const page = fetcher.data.query.page
    setExtraWorks((current) => {
      const ids = new Set([
        ...props.works.map((work) => work.id),
        ...current.map((work) => work.id),
      ])
      return [...current, ...nextWorks.filter((work) => !ids.has(work.id))]
    })
    setLoadedPage(page)
    setLastBatchSize(nextWorks.length)
  }, [fetcher.state, fetcher.data])

  const following = useFollowingTagWorks({
    where: toTagWorksWhere({
      tagName: props.tag,
      orderBy: query.orderBy,
      sort: query.sort,
      ratings: props.isSensitive ? ["R18", "R18G"] : toRatings(query.rating),
      hasPrompt: query.hasPrompt,
      isSensitive: props.isSensitive === true,
      period: query.period,
      workType: query.workType,
      style: query.style,
      isFollowing: true,
    }),
    enabled: query.isFollowing && authContext.isLoggedIn,
  })
  // フォロー中で絞ったのにログインしていない（ログインを勧める）
  const isFollowingLoginRequired =
    query.isFollowing && authContext.isNotLoggedIn
  const isFollowingLoading =
    query.isFollowing && (authContext.isLoading || following.isLoading)

  const serverWorks = useMemo(
    () => [...props.works, ...extraWorks],
    [props.works, extraWorks],
  )
  const works = query.isFollowing ? following.works : serverWorks

  // 作品をダイアログで開く（URL に ?work= が付き、戻るで閉じる）か、作品ページへ移動するかは切り替えられる。
  // 選んでいない人の既定は R18 がダイアログ（一覧→作品ページ→一覧の行き来が多く、戻るたびに一覧を読み直していた。
  // /r/tags の quick back 約 50%）、全年齢は作品ページ。リンクは残すので、新しいタブ・直リンク・検索エンジンは作品ページへ行く
  const { openMode, setOpenMode } = useTagWorkOpenMode(
    props.isSensitive === true ? "dialog" : "page",
  )
  const isWorkDialogEnabled = openMode === "dialog"
  const workDialog = useWorkDialogUrl()
  // ダイアログで送る作品の並び。「今週の人気」の作品は一覧にないことがあるので、そのときは今週の人気の並びで開く
  // （一覧から探して見つからないと、一覧の 1 件目の別の作品が開いていた）
  const dialogWorks = useMemo(() => {
    const workId = workDialog.workId
    if (workId === null || works.some((work) => work.id === workId)) {
      return works
    }
    if (props.weeklyWorks.some((work) => work.id === workId)) {
      return props.weeklyWorks
    }
    return null
  }, [workDialog.workId, works, props.weeklyWorks])
  // どちらにもない作品（共有された ?work= の URL など）は作品ページを開く
  const isDialogListReady = !isFollowingLoading
  useEffect(() => {
    if (
      !isWorkDialogEnabled ||
      workDialog.workId === null ||
      dialogWorks !== null ||
      !isDialogListReady
    ) {
      return
    }
    navigate(`${props.isSensitive ? "/r" : ""}/posts/${workDialog.workId}`, {
      replace: true,
    })
  }, [isWorkDialogEnabled, workDialog.workId, dialogWorks, isDialogListReady])
  const onLinkClickWork = isWorkDialogEnabled
    ? workDialog.openDialog
    : undefined
  const onClickCoverLink = (
    event: React.MouseEvent<HTMLAnchorElement>,
    workId: string,
  ) => {
    if (!isWorkDialogEnabled || !isPlainLeftClick(event)) return
    event.preventDefault()
    workDialog.openDialog(workId)
  }

  const lastPage = Math.min(
    Math.max(Math.ceil(props.worksCount / TAG_PAGE_SIZE) - 1, 0),
    TAG_PAGE_MAX_PAGE,
  )
  const isNarrowed = isTagPageNarrowed(query)
  const hasMore = query.isFollowing
    ? following.hasMore
    : !props.isR18Fallback &&
      (isNarrowed
        ? lastBatchSize >= TAG_PAGE_SIZE && loadedPage < TAG_PAGE_MAX_PAGE
        : loadedPage < lastPage)

  const isLoadingMore = query.isFollowing
    ? following.isLoadingMore
    : fetcher.state !== "idle"

  const loadMore = () => {
    if (query.isFollowing) {
      following.loadMore()
      return
    }
    fetcher.load(
      `${basePath}${toTagPageSearch({ ...query, page: loadedPage + 1 })}`,
    )
  }

  const hrefWith = (patch: Partial<TagPageQuery>) =>
    `${basePath}${toTagPageSearch({ ...query, page: 0, ...patch })}`

  const { data: followedTagsData } = useQuery(viewerFollowedTagsQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
    variables: { offset: 0, limit: 128 },
  })
  const isFollowedTag =
    followedTagsData?.viewer?.followingTags.some(
      (followed) => followed.name === props.tag,
    ) ?? false

  // 上の枠のモザイク（人気の上位 5 作品: 大きな 1 枚と小さな 4 枚）

  const orderLabels: Record<TagPageOrderBy, string> = {
    LIKES_COUNT: tl`人気`,
    DATE_CREATED: tl({ message: "新着", context: "Newest" }),
    VIEWS_COUNT: tl({ message: "閲覧数", context: "Most viewed" }),
    BOOKMARKS_COUNT: tl`ブックマーク`,
    COMMENTS_COUNT: tl`コメント`,
  }

  // R18 では年齢区分で絞らない
  const isRatingFiltered = !props.isSensitive && query.rating !== "all"

  const ratingLabels: Record<TagPageRating, string> = {
    G: tl`全年齢`,
    R15: "R-15",
    all: tl`すべて`,
  }

  const periodItems: { value: TagPagePeriod | "all"; label: string }[] = [
    { value: "all", label: tl({ message: "全期間", context: "All time" }) },
    { value: "week", label: tl({ message: "今週", context: "This week" }) },
    { value: "month", label: tl({ message: "今月", context: "This month" }) },
  ]
  const styleItems: { value: TagPageStyle | "all"; label: string }[] = [
    { value: "all", label: tl`すべて` },
    { value: "ILLUSTRATION", label: tl`イラスト` },
    {
      value: "SEMI_REAL",
      label: tl({ message: "セミリアル", context: "SemiReal" }),
    },
    { value: "REAL", label: tl`リアル` },
  ]
  const workTypeItems: { value: TagPageWorkType | "all"; label: string }[] = [
    { value: "all", label: tl`すべて` },
    { value: "WORK", label: tl({ message: "画像", context: "Images" }) },
    { value: "VIDEO", label: tl({ message: "動画", context: "Videos" }) },
    { value: "NOVEL", label: tl({ message: "小説", context: "Novels" }) },
  ]

  // 選んでいる絞り込み（既定と違うもの）。下にチップで出し、押すとその絞り込みだけ外す
  const activeFilters: { key: string; label: string; clearTo: string }[] = [
    ...(!props.isSensitive && query.rating !== TAG_PAGE_DEFAULT_RATING
      ? [
          {
            key: "rating",
            label: ratingLabels[query.rating],
            clearTo: hrefWith({ rating: TAG_PAGE_DEFAULT_RATING }),
          },
        ]
      : []),
    ...(query.period
      ? [
          {
            key: "period",
            label:
              periodItems.find((item) => item.value === query.period)?.label ??
              "",
            clearTo: hrefWith({ period: null }),
          },
        ]
      : []),
    ...(query.workType
      ? [
          {
            key: "workType",
            label:
              workTypeItems.find((item) => item.value === query.workType)
                ?.label ?? "",
            clearTo: hrefWith({ workType: null }),
          },
        ]
      : []),
    ...(query.isFollowing
      ? [
          {
            key: "following",
            label: tl`フォロー中のユーザー`,
            clearTo: hrefWith({ isFollowing: false }),
          },
        ]
      : []),
    ...(query.hasPrompt
      ? [
          {
            key: "hasPrompt",
            label: tl`プロンプトあり`,
            clearTo: hrefWith({ hasPrompt: false }),
          },
        ]
      : []),
  ]

  const pagePrefix = props.isSensitive ? "/r" : ""
  const tagHref = (name: string) =>
    `${pagePrefix}/tags/${encodeURIComponent(name)}`
  // このタグと別のタグの両方が付いた作品（検索は空白で区切った語をすべて含む作品を探す）
  const comboSearchHref = (name: string) =>
    `${pagePrefix}/search?age_limit=&tag=${encodeURIComponent(`${props.tag} ${name}`)}`
  const homeUrl = `${config.siteURL}${toLocalePathPrefix(locale)}`
  const tagsUrl = `${homeUrl}${pagePrefix}/tags`
  const pageUrl = `${homeUrl}${pagePrefix}/tags/${encodeURIComponent(props.tag)}`
  // 英語の画面のタグ名（英語名がなければ元の名前）
  const tagLabel = (locale !== DEFAULT_LOCALE && props.enTagName) || props.tag
  // 関連タグも英語の画面では英語名にする。全年齢は英語名のないタグを出さない（R18 は訳さないので元の名前）
  const relatedTags = props.relatedTags.flatMap((related) => {
    const label =
      t.tag(related.name, related.enName) ??
      (props.isSensitive ? related.name : null)
    return label === null ? [] : [{ ...related, label }]
  })

  const jsonLd: WithContext<CollectionPage> = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: props.isSensitive
      ? tl`${tagLabel}のR18 AIイラスト`
      : tl`${tagLabel}のAIイラスト・画像`,
    url: pageUrl,
    inLanguage: locale,
    ...(props.isSensitive && { isFamilyFriendly: false }),
    about: { "@type": "Thing", name: tagLabel },
    ...(relatedTags.length > 0 && {
      keywords: [tagLabel, ...relatedTags.slice(0, 8).map((tag) => tag.label)],
    }),
    isPartOf: { "@type": "WebSite", name: "Aipictors", url: homeUrl },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: props.worksCount,
      itemListElement: props.works.map((work, index) => ({
        "@type": "ListItem",
        position: query.page * TAG_PAGE_SIZE + index + 1,
        url: `${homeUrl}${pagePrefix}/posts/${work.id}`,
        name:
          locale !== DEFAULT_LOCALE && work.enTitle ? work.enTitle : work.title,
        image: work.largeThumbnailImageURL || work.smallThumbnailImageURL,
      })),
    },
  }

  const breadcrumb: WithContext<BreadcrumbList> = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Aipictors", item: homeUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: tl`タグ`,
        item: tagsUrl,
      },
      { "@type": "ListItem", position: 3, name: tagLabel, item: pageUrl },
    ],
  }

  const topWork = props.works[0]
  const relatedNames = relatedTags.slice(0, 5).map((tag) => tag.label)

  // このタグについての説明（日本語は文と文の間に空白を入れない）
  const isDefaultLocale = locale === DEFAULT_LOCALE
  const worksCount = props.worksCount.toLocaleString()
  const topWorkTitle = topWork
    ? t.workTitle(topWork.title, topWork.enTitle, topWork)
    : ""
  const topWorkUserName = topWork?.user?.name
  const relatedList = isDefaultLocale
    ? relatedNames.map((name) => `「${name}」`).join("")
    : relatedNames.map((name) => `"${name}"`).join(", ")
  // 今週の新着（TAG_WEEKLY_LIMIT 件まで数える）
  const weeklyCountText =
    props.weeklyCount >= TAG_WEEKLY_LIMIT
      ? tl`${TAG_WEEKLY_LIMIT}件以上`
      : tl`${props.weeklyCount}件`
  const modelNames = props.models.slice(0, 3).map((model) => model.name)
  const modelList = isDefaultLocale
    ? modelNames.map((name) => `「${name}」`).join("")
    : modelNames.map((name) => `"${name}"`).join(", ")
  const weeklyTop = props.weeklyWorks[0]
  const weeklyTopTitle = weeklyTop
    ? t.workTitle(weeklyTop.title, weeklyTop.enTitle, weeklyTop)
    : ""
  const aboutText = [
    tl`Aipictors には「${tagLabel}」タグが付いたAIイラスト・AI画像が${worksCount}件投稿されています。`,
    props.weeklyCount > 0
      ? tl`この1週間に投稿された作品は${weeklyCountText}です。`
      : null,
    topWork
      ? topWorkUserName != null
        ? tl`いま人気の作品は「${topWorkTitle}」（${topWorkUserName}）などです。`
        : tl`いま人気の作品は「${topWorkTitle}」などです。`
      : null,
    weeklyTop && weeklyTop.id !== topWork?.id
      ? tl`今週いちばん人気の作品は「${weeklyTopTitle}」です。`
      : null,
    relatedNames.length > 0
      ? tl`一緒に付けられることが多いタグは${relatedList}です。`
      : null,
    modelNames.length > 0
      ? tl`プロンプトを公開している作品では${modelList}がよく使われています。`
      : tl`プロンプトが公開されている作品では、使われたモデルや生成の設定も確認できます。`,
  ]
    .filter((sentence) => sentence !== null)
    .join(isDefaultLocale ? "" : " ")

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 pb-10">
      {!props.isR18Fallback && props.works.length > 0 && (
        <AppJsonLdScript jsonLd={[jsonLd, breadcrumb]} />
      )}

      {/* パンくず */}
      <nav
        data-breadcrumb
        aria-label={tl`パンくずリスト`}
        className="flex items-center gap-1 overflow-x-auto whitespace-nowrap text-muted-foreground text-xs"
      >
        <Link to={pagePrefix || "/"} className="hover:text-foreground">
          {tl`ホーム`}
        </Link>
        <ChevronRightIcon className="size-3 shrink-0" />
        <Link to={`${pagePrefix}/tags`} className="hover:text-foreground">
          {tl`タグ`}
        </Link>
        <ChevronRightIcon className="size-3 shrink-0" />
        <span className="truncate text-foreground">{tagLabel}</span>
      </nav>

      {/* 見出し（タグ名・数字・お気に入り登録）
          以前は上の作品のモザイクとぼかした背景の大きな枠で、関連タグ・今週の人気・2 段の絞り込みと重なって
          作品一覧が PC で 760px 下、スマホでは最初の画面に 1 枚も入らなかった。細い 1 段にまとめる */}
      <header className="flex flex-col gap-3">
        <div className="-mb-1 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="flex min-w-0 items-baseline gap-1.5 break-words font-bold text-xl leading-tight tracking-tight sm:text-2xl md:text-3xl">
              <HashIcon
                aria-hidden
                className="size-5 shrink-0 self-center text-muted-foreground md:size-6"
              />
              <span className="min-w-0 [word-break:auto-phrase]">
                {props.enTagName ?? props.tag}
                {props.enTagName && (
                  <span className="ml-2 font-normal text-base text-muted-foreground">
                    {props.tag}
                  </span>
                )}
              </span>
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <TagFollowButton
              className="w-auto shrink-0 whitespace-nowrap px-4 max-sm:h-9 max-sm:px-3 max-sm:text-xs"
              tag={props.tag}
              isFollow={isFollowedTag}
            />
          </div>
        </div>
        {/* 数字（作品数・今週の新着・よく使われるモデル）。スマホでタイトルの横に入れるとボタンに押されて 3 行に折れていたので、横いっぱいの行にする */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {/* 全年齢と R18 のこのタグのページの切り替え。ヘッダーの切り替えだけだと、タグページでどちらを見ているか分かりにくかった */}
          <nav
            aria-label={tl`年齢区分の切り替え`}
            className="order-1 inline-flex shrink-0 rounded-full border bg-muted/40 p-0.5"
          >
            <Link
              to={`/tags/${encodeURIComponent(props.tag)}`}
              aria-current={props.isSensitive ? undefined : "page"}
              // R18 で見ている間はリンクが /r に置き換わる（ContentModeGuard）。押したら全年齢に戻す印
              {...{ [ALL_AGES_SWITCH_LINK_ATTRIBUTE]: "" }}
              className={cn(
                "flex h-8 items-center rounded-full px-3.5 font-bold text-xs transition-colors",
                props.isSensitive
                  ? "text-muted-foreground hover:text-foreground"
                  : "bg-background text-foreground shadow-sm",
              )}
            >
              {tl`全年齢`}
              {props.allAgesWorksCount != null && (
                <span className="ml-1 font-medium tabular-nums opacity-70">
                  ({props.allAgesWorksCount.toLocaleString()})
                </span>
              )}
            </Link>
            <Link
              to={`/r/tags/${encodeURIComponent(props.tag)}`}
              aria-current={props.isSensitive ? "page" : undefined}
              rel="nofollow"
              className={cn(
                "flex h-8 items-center rounded-full px-3.5 font-bold text-xs transition-colors",
                props.isSensitive
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              R18
              {props.r18WorksCount != null && (
                <span className="ml-1 font-medium tabular-nums opacity-70">
                  ({props.r18WorksCount.toLocaleString()})
                </span>
              )}
            </Link>
          </nav>
          {/* 切り替えの横に並べる（スマホで切り替えだけの行ができて一覧が下がっていた） */}
          <dl className="order-3 flex min-w-0 basis-full flex-wrap items-baseline gap-x-4 gap-y-1 text-muted-foreground text-sm sm:order-2 sm:flex-1 sm:basis-auto [&>div]:whitespace-nowrap">
            <div className="flex items-baseline gap-1">
              <dt className="sr-only">{tl`作品数`}</dt>
              <dd>
                <span className="font-bold text-base text-foreground tabular-nums">
                  {worksCount}
                </span>{" "}
                {props.isSensitive
                  ? tl({ message: "件のR18作品", context: "R18 works count" })
                  : tl({ message: "件の作品", context: "works count" })}
              </dd>
            </div>
            {props.weeklyCount > 0 && (
              <div className="flex items-baseline gap-1">
                <dt>
                  {tl({ message: "今週の新着", context: "New this week" })}
                </dt>
                <dd className="font-bold text-base text-foreground tabular-nums">
                  {props.weeklyCount >= TAG_WEEKLY_LIMIT
                    ? `${TAG_WEEKLY_LIMIT}+`
                    : props.weeklyCount}
                </dd>
              </div>
            )}
            {props.models[0] && (
              <div className="flex min-w-0 items-baseline gap-1">
                <dt className="shrink-0">
                  {tl({ message: "人気のモデル", context: "Popular model" })}
                </dt>
                <dd className="min-w-0 truncate font-medium text-foreground">
                  {props.models[0].name}
                </dd>
              </div>
            )}
          </dl>
          {/* 呪文まとめ（タグ名の横に置くとタグ名が折れていたので、数字の行の最後に。スマホは切り替えと同じ行の右、数字は次の行） */}
          {props.promptHubPath && (
            <Link
              to={props.promptHubPath}
              className="order-2 ml-auto inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 font-medium text-xs transition-colors hover:bg-muted sm:order-3"
            >
              <SparklesIcon className="size-3.5 text-violet-500" />
              {tl({ message: "呪文まとめ", context: "Prompts" })}
            </Link>
          )}
        </div>
        {/* 関連タグ（見出しは読み上げだけ。1 行で横にスクロール） */}
        {relatedTags.length > 0 && (
          <section aria-labelledby="related-tags-heading">
            <h2 id="related-tags-heading" className="sr-only">
              {tl`関連タグ`}
            </h2>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [mask-image:linear-gradient(to_right,black_calc(100%-32px),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {relatedTags.map((related) => (
                // 左はそのタグのページ（リンク）、右の「+」はこのタグと両方が付いた作品の検索（組み合わせなのでボタン）
                <div
                  key={related.name}
                  className="inline-flex h-9 shrink-0 items-stretch overflow-hidden rounded-full border bg-background text-muted-foreground text-sm"
                >
                  <Link
                    to={tagHref(related.name)}
                    className="inline-flex items-center gap-1 whitespace-nowrap pr-2 pl-3 font-medium transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <span className="text-muted-foreground/70">#</span>
                    {related.label}
                  </Link>
                  <NavButton
                    to={comboSearchHref(related.name)}
                    aria-label={tl`「${tagLabel}」と「${related.label}」の両方が付いた作品を探す`}
                    title={tl`「${tagLabel}」と「${related.label}」の両方が付いた作品を探す`}
                    className="inline-flex w-8 items-center justify-center border-l transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <PlusIcon className="size-3.5" />
                  </NavButton>
                </div>
              ))}
            </div>
          </section>
        )}
      </header>

      {/* 並び順と絞り込み（1 行）。年齢・期間・種類・プロンプトは「絞り込み」の中にまとめ、
          選んでいるときだけ外せるチップを下に出す */}
      <div className="flex flex-col gap-2 border-b pb-3">
        <div className="flex items-center gap-2">
          <TagPageFilterButton
            activeCount={activeFilters.length}
            label={tl`絞り込み`}
          >
            {!props.isSensitive && (
              <FilterGroup label={tl`年齢区分`}>
                <Segmented
                  legend={tl`年齢区分`}
                  active={query.rating}
                  items={(Object.keys(ratingLabels) as TagPageRating[]).map(
                    (rating) => ({
                      value: rating,
                      label: ratingLabels[rating],
                      to: hrefWith({ rating }),
                    }),
                  )}
                />
              </FilterGroup>
            )}
            <FilterGroup label={tl`ほかの並び順`}>
              <Segmented
                legend={tl`ほかの並び順`}
                active={query.orderBy}
                items={SUB_ORDERS.map((orderBy) => ({
                  value: orderBy,
                  label: orderLabels[orderBy],
                  to: hrefWith({ orderBy, sort: "DESC" }),
                }))}
              />
            </FilterGroup>
            <FilterGroup label={tl`期間`}>
              <Segmented
                legend={tl`期間`}
                active={query.period ?? "all"}
                items={periodItems.map((item) => ({
                  ...item,
                  to: hrefWith({
                    period: item.value === "all" ? null : item.value,
                  }),
                }))}
              />
            </FilterGroup>
            <FilterGroup label={tl`作品の種類`}>
              <Segmented
                legend={tl`作品の種類`}
                active={query.workType ?? "all"}
                items={workTypeItems.map((item) => ({
                  ...item,
                  to: hrefWith({
                    workType: item.value === "all" ? null : item.value,
                  }),
                }))}
              />
            </FilterGroup>
            <FilterGroup label={tl`ユーザー・プロンプト`}>
              <div className="flex flex-wrap gap-1.5">
                <NavButton
                  to={hrefWith({ isFollowing: !query.isFollowing })}
                  replace
                  aria-pressed={query.isFollowing}
                  className={cn(
                    "inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full border px-3 font-medium text-xs transition-colors",
                    query.isFollowing
                      ? "border-foreground bg-foreground text-background"
                      : "bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground",
                  )}
                >
                  <UsersIcon className="size-3.5" />
                  {tl`フォロー中のユーザー`}
                </NavButton>
                <NavButton
                  to={hrefWith({ hasPrompt: !query.hasPrompt })}
                  replace
                  aria-pressed={query.hasPrompt}
                  className={cn(
                    "inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full border px-3 font-medium text-xs transition-colors",
                    query.hasPrompt
                      ? "border-foreground bg-foreground text-background"
                      : "bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground",
                  )}
                >
                  <SparklesIcon className="size-3.5" />
                  {tl`プロンプトあり`}
                </NavButton>
              </div>
            </FilterGroup>
            <FilterGroup label={tl`サムネイルの並べ方`} className="sm:hidden">
              <GridLayoutToggle className="[&_button]:h-8" />
            </FilterGroup>
            <FilterGroup label={tl`作品の開き方`} className="sm:hidden">
              <WorkOpenModeToggle value={openMode} onChange={setOpenMode} />
            </FilterGroup>
          </TagPageFilterButton>
          <div
            role="tablist"
            aria-label={tl`並び順`}
            className={cn(appPillRowClassName, "min-w-0 flex-1")}
          >
            {MAIN_ORDERS.map((orderBy) => {
              const isActive = query.orderBy === orderBy
              return (
                <NavButton
                  key={orderBy}
                  role="tab"
                  aria-selected={isActive}
                  to={hrefWith({ orderBy, sort: "DESC" })}
                  replace
                  className={appPillTabClassName(isActive)}
                >
                  {orderLabels[orderBy]}
                </NavButton>
              )
            })}
            {/* ブックマーク・コメント順は「絞り込み」の中（選んでいる間はここにも出す） */}
            {SUB_ORDERS.includes(query.orderBy) && (
              <NavButton
                role="tab"
                aria-selected
                to={hrefWith({ orderBy: query.orderBy, sort: "DESC" })}
                replace
                className={appPillTabClassName(true)}
              >
                {orderLabels[query.orderBy]}
              </NavButton>
            )}
            {/* 絵柄（並び順の横で 1 回で切り替える） */}
            <span
              aria-hidden
              className="mx-1 h-5 w-px shrink-0 self-center bg-border"
            />
            {styleItems.map((item) => {
              const isActive = (query.style ?? "all") === item.value
              return (
                <NavButton
                  key={item.value}
                  aria-pressed={isActive}
                  title={tl`絵柄で絞り込む`}
                  to={hrefWith({
                    style: item.value === "all" ? null : item.value,
                  })}
                  replace
                  className={appPillTabClassName(isActive)}
                >
                  {item.label}
                </NavButton>
              )
            })}
          </div>
          <WorkOpenModeToggle
            value={openMode}
            onChange={setOpenMode}
            className="hidden shrink-0 sm:inline-flex"
          />
          <GridLayoutToggle className="hidden shrink-0 sm:inline-flex [&_button]:h-8" />
        </div>
        {activeFilters.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeFilters.map((filter) => (
              <NavButton
                key={filter.key}
                to={filter.clearTo}
                replace
                aria-label={tl`「${filter.label}」の絞り込みを外す`}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-muted px-3 font-medium text-xs hover:bg-muted/70"
              >
                {filter.label}
                <XIcon className="size-3.5 text-muted-foreground" />
              </NavButton>
            ))}
            <NavButton
              to={hrefWith({
                rating: props.isSensitive
                  ? query.rating
                  : TAG_PAGE_DEFAULT_RATING,
                period: null,
                workType: null,
                style: null,
                isFollowing: false,
                hasPrompt: false,
              })}
              replace
              className="inline-flex h-8 items-center rounded-full px-2 font-medium text-muted-foreground text-xs hover:text-foreground"
            >
              {tl`すべて外す`}
            </NavButton>
          </div>
        )}
      </div>

      {props.isR18Fallback && (
        <p className="rounded-xl border border-orange-500/30 bg-orange-500/5 px-4 py-3 text-orange-700 text-sm dark:text-orange-300">
          {tl`全年齢の作品が見つからないため、R18作品を表示しています。`}{" "}
          <Link
            to={`/r/tags/${encodeURIComponent(props.tag)}`}
            className="font-medium underline"
          >
            {tl`R18のタグページへ`}
          </Link>
        </p>
      )}

      {/* 作品一覧 */}
      <h2 className="sr-only">
        {props.isSensitive
          ? tl`「${tagLabel}」のR18 AIイラスト一覧`
          : tl`「${tagLabel}」のAIイラスト一覧`}
      </h2>
      {isFollowingLoginRequired ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-16 text-center">
          <UsersIcon className="size-8 text-muted-foreground" />
          <p className="font-semibold">
            {tl`ログインすると、フォロー中のユーザーの作品だけを見られます`}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <LoginDialogButton label={tl`ログイン`} />
            <Button asChild variant="outline" className="rounded-full">
              <Link to={hrefWith({ isFollowing: false })} replace>
                {tl`すべてのユーザーの作品を見る`}
              </Link>
            </Button>
          </div>
        </div>
      ) : isFollowingLoading ? (
        <div className="flex justify-center py-16">
          <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : query.isFollowing && following.isError ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-16 text-center">
          <p className="font-semibold">
            {tl({
              message: "作品を読み込めませんでした",
              context: "Following tag works",
            })}
          </p>
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={() => following.retry()}
          >
            {tl`もう一度読み込む`}
          </Button>
        </div>
      ) : works.length > 0 ? (
        <ResponsivePhotoWorksAlbum
          works={works}
          isShowProfile={true}
          priorityCount={4}
          onLinkClick={onLinkClickWork}
        />
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-16 text-center">
          <p className="font-semibold">
            {tl({
              message: "作品が見つかりませんでした",
              context: "No works found",
            })}
          </p>
          <p className="text-muted-foreground text-sm">
            {query.isFollowing
              ? tl`フォロー中のユーザーは、このタグの作品をまだ投稿していません`
              : query.hasPrompt || isRatingFiltered || isNarrowed
                ? tl`絞り込みを外すと見つかるかもしれません`
                : tl`このタグの作品はまだ投稿されていません`}
          </p>
          {(query.hasPrompt || isRatingFiltered || isNarrowed) && (
            <Button asChild variant="outline" className="rounded-full">
              <Link
                to={
                  props.isSensitive
                    ? basePath
                    : hrefWith({
                        rating: "all",
                        hasPrompt: false,
                        period: null,
                        workType: null,
                        style: null,
                        isFollowing: false,
                      })
                }
                replace
              >
                {tl`絞り込みを外す`}
              </Link>
            </Button>
          )}
          {/* R18 に作品がないタグは、全年齢のこのタグへ戻れるように */}
          {props.isSensitive &&
            !(query.hasPrompt || isRatingFiltered || isNarrowed) && (
              <Button asChild variant="outline" className="rounded-full">
                <Link
                  to={`/tags/${encodeURIComponent(props.tag)}`}
                  {...{ [ALL_AGES_SWITCH_LINK_ATTRIBUTE]: "" }}
                >
                  {tl`全年齢の作品を見る`}
                </Link>
              </Button>
            )}
        </div>
      )}

      {/* Google 広告は全年齢の作品だけが並ぶときに出す */}
      <AdSlot
        slot={config.googleAdsense.slots.list}
        enabled={
          !props.isSensitive &&
          !props.isR18Fallback &&
          works.length > 0 &&
          works.every((work) => work.rating === "G")
        }
        minHeight={280}
      />

      {/* もっと見る・ページ送り */}
      {works.length > 0 && (
        <div className="flex flex-col items-center gap-4 pt-2">
          {hasMore && (
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="h-12 w-full max-w-sm rounded-full font-semibold"
              onClick={loadMore}
              disabled={isLoadingMore}
            >
              {isLoadingMore ? (
                <Loader2Icon className="mr-2 size-4 animate-spin" />
              ) : null}
              {tl`もっと見る`}
            </Button>
          )}
          {!props.isR18Fallback && !isNarrowed && (
            <LinkPagination
              currentPage={query.page}
              totalCount={props.worksCount}
              perPage={TAG_PAGE_SIZE}
              maxPage={TAG_PAGE_MAX_PAGE}
              toHref={(page) => hrefWith({ page })}
              labels={{
                prev: tl`前へ`,
                next: tl`次へ`,
                nav: tl`ページ送り`,
              }}
            />
          )}
        </div>
      )}

      {/* 今週の人気（この 1 週間に投稿された作品のいいね順）。3 件以上あるときだけ。
          一覧より上に置くと一覧が画面の下へ押し出されていたので、一覧の後に置く */}
      {props.weeklyWorks.length >= 3 && (
        <section aria-labelledby="tag-weekly-heading" className="space-y-2">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 id="tag-weekly-heading" className="font-bold text-base">
                {tl({ message: "今週の人気", context: "Popular this week" })}
              </h2>
              <p className="hidden text-muted-foreground text-xs sm:block">
                {tl`この1週間に投稿された作品のいいね順`}
              </p>
            </div>
            <NavButton
              to={hrefWith({
                period: "week",
                orderBy: "LIKES_COUNT",
                sort: "DESC",
              })}
              className="inline-flex h-8 shrink-0 items-center gap-0.5 rounded-full px-2 font-medium text-muted-foreground text-xs hover:bg-muted hover:text-foreground"
            >
              {tl`もっと見る`}
              <ChevronRightIcon className="size-3.5" />
            </NavButton>
          </div>
          <ol className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1 [mask-image:linear-gradient(to_right,black_calc(100%-32px),transparent)] [scrollbar-width:none] sm:gap-3 [&::-webkit-scrollbar]:hidden">
            {props.weeklyWorks.map((work, index) => {
              const title = t.workTitle(work.title, work.enTitle, work)
              return (
                <li key={work.id} className="w-24 shrink-0 sm:w-36">
                  <Link
                    to={`${pagePrefix}/posts/${work.id}`}
                    onClick={(event) => onClickCoverLink(event, work.id)}
                    className="group block space-y-1.5"
                  >
                    <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
                      <img
                        src={toResizedImageUrl(
                          work.smallThumbnailImageURL,
                          240,
                        )}
                        srcSet={toResizedImageDensitySrcSet(
                          work.smallThumbnailImageURL,
                          240,
                        )}
                        alt={title}
                        width={work.smallThumbnailImageWidth}
                        height={work.smallThumbnailImageHeight}
                        loading="lazy"
                        decoding="async"
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                      />
                      <span className="absolute top-1.5 left-1.5 flex size-6 items-center justify-center rounded-full bg-background/90 font-bold text-[11px] text-foreground tabular-nums shadow-sm">
                        {index + 1}
                      </span>
                    </div>
                    <p className="truncate font-medium text-xs">{title}</p>
                    <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <span className="min-w-0 truncate">
                        {work.user?.name}
                      </span>
                      <HeartIcon className="ml-auto size-3 shrink-0" />
                      <span className="tabular-nums">{work.likesCount}</span>
                    </p>
                  </Link>
                </li>
              )
            })}
          </ol>
        </section>
      )}

      {/* このタグについて（作品の傾向をまとめた説明） */}
      {!props.isR18Fallback && props.works.length > 0 && (
        <section
          aria-labelledby="tag-about-heading"
          className="mt-4 grid gap-6 rounded-2xl border bg-muted/30 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,320px)] md:p-7"
        >
          <div className="space-y-3">
            <h2 id="tag-about-heading" className="font-bold text-lg">
              {props.isSensitive
                ? tl`「${tagLabel}」のR18 AIイラストについて`
                : tl`「${tagLabel}」のAIイラストについて`}
            </h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {aboutText}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-full"
              >
                <Link to={`${pagePrefix}/tags`}>{tl`タグ一覧`}</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-full"
              >
                <Link
                  to={`${pagePrefix}/search?age_limit=&tag=${encodeURIComponent(props.tag)}`}
                >
                  {tl`このタグで詳しく検索`}
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-full"
              >
                <Link to="/generation">{tl`AIで画像を生成する`}</Link>
              </Button>
            </div>
          </div>
          {(props.creators.length > 0 || props.models.length > 0) && (
            <div className="space-y-5">
              {props.models.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-semibold text-sm">
                    {tl`このタグでよく使われるモデル`}
                  </h3>
                  <ul className="flex flex-wrap gap-1.5">
                    {props.models.map((model) => (
                      <li key={model.name} className="min-w-0 max-w-full">
                        <Link
                          to={`${pagePrefix}/models/${encodeURIComponent(model.name)}`}
                          className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border bg-background px-3 text-xs hover:border-foreground/40"
                        >
                          <span className="truncate font-medium">
                            {model.name}
                          </span>
                          <span className="shrink-0 text-muted-foreground tabular-nums">
                            {model.count}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {props.creators.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-sm">
                    {tl`このタグの作品が多いユーザー`}
                  </h3>
                  <ul className="grid grid-cols-2 gap-2">
                    {props.creators.map((creator) => (
                      <li key={creator.id}>
                        <Link
                          to={`${pagePrefix}/users/${creator.id}`}
                          className="flex min-w-0 items-center gap-2 rounded-lg p-1.5 hover:bg-muted"
                        >
                          <img
                            src={toResizedImageUrl(
                              withIconUrlFallback(creator.iconUrl),
                              96,
                            )}
                            alt=""
                            loading="lazy"
                            className="size-7 shrink-0 rounded-full object-cover"
                          />
                          <span className="truncate text-sm">
                            {creator.name}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}
      {isWorkDialogEnabled &&
        workDialog.isOpen &&
        workDialog.workId &&
        dialogWorks !== null && (
          <WorkViewerDialog
            works={dialogWorks}
            startWorkId={workDialog.workId}
            onWorkChange={workDialog.replaceWork}
            onClose={workDialog.closeDialog}
            hasNextPage={false}
            isLoadingMore={false}
          />
        )}
    </div>
  )
}
