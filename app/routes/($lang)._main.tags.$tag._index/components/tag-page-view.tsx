import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { useFetcher, useLocation } from "@remix-run/react"
import { graphql } from "gql.tada"
import {
  ChevronRightIcon,
  HashIcon,
  HeartIcon,
  Loader2Icon,
  PlusIcon,
  SparklesIcon,
} from "lucide-react"
import { useContext, useEffect, useMemo, useState } from "react"
import type { BreadcrumbList, CollectionPage, WithContext } from "schema-dts"
import { AdSlot } from "~/components/ads/ad-slot"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import {
  appFilterChipClassName,
  appPillRowClassName,
  appPillTabClassName,
} from "~/components/app/app-pill-tab"
import { TagFollowButton } from "~/components/button/tag-follow-button"
import { GridLayoutToggle } from "~/components/grid-layout-toggle"
import { LinkPagination } from "~/components/link-pagination"
import { ResponsivePhotoWorksAlbum } from "~/components/responsive-photo-works-album"
import { Button } from "~/components/ui/button"
import { WorkViewerDialog } from "~/components/work/lazy-work-viewer-dialog"
import { config } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { useContentText } from "~/hooks/use-content-text"
import { useWorkDialogUrl } from "~/hooks/use-work-dialog-url"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { isPlainLeftClick } from "~/lib/is-plain-left-click"
import { cn } from "~/lib/utils"
import { TagActionOther } from "~/routes/($lang)._main.tags._index/components/tag-action-other"
import type { loader } from "~/routes/($lang)._main.tags.$tag._index/route"
import { TAG_WEEKLY_LIMIT } from "~/routes/($lang)._main.tags.$tag._index/tag-page-data"
import {
  isTagPageNarrowed,
  TAG_PAGE_MAX_PAGE,
  TAG_PAGE_SIZE,
  type TagPageOrderBy,
  type TagPagePeriod,
  type TagPageQuery,
  type TagPageRating,
  type TagPageWorkType,
  toTagPageSearch,
} from "~/routes/($lang)._main.tags.$tag._index/tag-page-query"
import { getPathLocale, toLocalePathPrefix } from "~/utils/locale-path"
import { toResizedImageUrl } from "~/utils/resized-image-url"
import { withIconUrlFallback } from "~/utils/with-icon-url-fallback"

type LoaderData = Awaited<ReturnType<typeof loader>>

type Props = LoaderData & {
  /** R18 のタグページ（/r/tags/:tag）。リンクを /r に揃え、年齢区分の絞り込みを出さない */
  isSensitive?: boolean
}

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

function Chip(props: {
  to: string
  isActive?: boolean
  children: React.ReactNode
  className?: string
  replace?: boolean
  /** リンクではなくボタンにする（クローラーにたどらせない並び替え・絞り込み） */
  asButton?: boolean
}) {
  const className = cn(
    appFilterChipClassName(props.isActive ?? false),
    props.className,
  )
  if (props.asButton) {
    return (
      <NavButton
        to={props.to}
        replace={props.replace}
        aria-pressed={props.isActive ?? false}
        className={className}
      >
        {props.children}
      </NavButton>
    )
  }
  return (
    <Link
      to={props.to}
      preventScrollReset
      replace={props.replace}
      aria-current={props.isActive ? "true" : undefined}
      className={className}
    >
      {props.children}
    </Link>
  )
}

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

export function TagPageView(props: Props) {
  const t = useContentText()
  const { t: tl } = useLingui()
  const location = useLocation()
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

  const works = useMemo(
    () => [...props.works, ...extraWorks],
    [props.works, extraWorks],
  )

  // R18 のタグページ（/r/tags/:tag）だけ、作品を R18 検索と同じダイアログで開く（URL に ?work= が付き、戻るで閉じる）。
  // 一覧→作品ページ→一覧の行き来が多く、戻るたびに一覧を読み直していた（/r/tags の quick back 約 50%）。
  // 全年齢のタグページは R18 の結果を見てから広げる。リンクは残すので、新しいタブ・直リンク・検索エンジンは作品ページへ行く
  const isWorkDialogEnabled = props.isSensitive === true
  const workDialog = useWorkDialogUrl()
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
  const hasMore =
    !props.isR18Fallback &&
    (isNarrowed
      ? lastBatchSize >= TAG_PAGE_SIZE && loadedPage < TAG_PAGE_MAX_PAGE
      : loadedPage < lastPage)

  const loadMore = () => {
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
  const coverWorks = props.works.slice(0, 5)
  const isMosaic = coverWorks.length === 5
  const cover = coverWorks[0]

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
  const workTypeItems: { value: TagPageWorkType | "all"; label: string }[] = [
    { value: "all", label: tl`すべて` },
    { value: "WORK", label: tl({ message: "画像", context: "Images" }) },
    { value: "VIDEO", label: tl({ message: "動画", context: "Videos" }) },
    { value: "NOVEL", label: tl({ message: "小説", context: "Novels" }) },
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

      {/* ヘッダー */}
      <header className="relative overflow-hidden rounded-2xl border bg-card">
        {cover && (
          <img
            // 強くぼかした背景なので、48px の縮小版で十分（元の画像だと、ただの飾りが一番大きい画像＝LCP として
            // 一覧の画像より先に読まれていた。情報量の少ない画像はブラウザが LCP の対象から外す）
            src={toResizedImageUrl(cover.smallThumbnailImageURL, 48)}
            alt=""
            aria-hidden
            decoding="async"
            // スマホでは出さない（今週の人気の帯で一覧が画面の下に移り、この飾りが LCP になっていた）
            className="pointer-events-none absolute inset-0 hidden size-full scale-110 object-cover opacity-25 blur-2xl md:block"
          />
        )}
        <div className="relative flex flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center md:gap-6 md:p-6">
          {coverWorks.length > 0 && (
            // 人気の上位作品のモザイク（PC だけ）。1 枚は一覧の画像より小さくして、一覧の画像を LCP のままにする
            <div
              className={cn(
                "hidden shrink-0 gap-1.5 md:grid",
                isMosaic
                  ? "grid-cols-[auto_auto_auto] grid-rows-2"
                  : "grid-flow-col",
              )}
            >
              {coverWorks.map((work, index) => (
                <Link
                  key={work.id}
                  to={`${pagePrefix}/posts/${work.id}`}
                  onClick={(event) => onClickCoverLink(event, work.id)}
                  className={cn(
                    "block overflow-hidden rounded-xl bg-muted ring-1 ring-black/5 transition-opacity hover:opacity-90 dark:ring-white/10",
                    isMosaic
                      ? index === 0
                        ? "row-span-2 h-[164px] w-28 lg:w-32"
                        : "size-20"
                      : "size-24",
                  )}
                >
                  <img
                    // PC だけで見える小さな表紙（160px 以下）。スマホで優先して読むと一覧の画像（LCP）が遅れるので優先しない
                    src={toResizedImageUrl(work.smallThumbnailImageURL, 240)}
                    alt={t.workTitle(work.title, work.enTitle, work)}
                    width={work.smallThumbnailImageWidth}
                    height={work.smallThumbnailImageHeight}
                    decoding="async"
                    className="size-full object-cover"
                  />
                </Link>
              ))}
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-2">
            <p className="flex items-center gap-1 font-medium text-muted-foreground text-xs">
              <HashIcon className="size-3.5" />
              {tl({ message: "タグ", context: "Tag" })}
            </p>
            <h1 className="break-words font-bold text-2xl leading-tight tracking-tight md:text-3xl">
              {props.enTagName ?? props.tag}
              {props.enTagName && (
                <span className="ml-2 font-normal text-lg text-muted-foreground">
                  {props.tag}
                </span>
              )}
            </h1>
            {/* 数字（作品数・今週の新着・よく使われるモデル）。取れたものだけ出す */}
            <dl className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-muted-foreground text-sm">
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
          </div>
          {/* スマホは横いっぱい（お気に入り登録を広く）、PC は右にまとめる */}
          <div className="flex w-full shrink-0 items-center gap-2 md:w-auto">
            {props.promptHubPath && (
              // 380px 未満はアイコンだけ（並びのお気に入り登録の文字が 2 行に折れていた）
              <Button
                asChild
                variant="outline"
                className="shrink-0 rounded-full max-[379px]:w-10 max-[379px]:px-0"
              >
                <Link
                  to={props.promptHubPath}
                  aria-label={tl({ message: "呪文まとめ", context: "Prompts" })}
                >
                  <SparklesIcon className="size-4 min-[380px]:mr-1" />
                  <span className="max-[379px]:sr-only">
                    {tl({ message: "呪文まとめ", context: "Prompts" })}
                  </span>
                </Link>
              </Button>
            )}
            <TagFollowButton
              className="min-w-0 flex-1 md:w-40 md:flex-none"
              tag={props.tag}
              isFollow={isFollowedTag}
            />
            <TagActionOther tag={props.tag} />
          </div>
        </div>
      </header>

      {/* 関連タグ */}
      {relatedTags.length > 0 && (
        <section aria-labelledby="related-tags-heading" className="space-y-2">
          <h2
            id="related-tags-heading"
            className="font-semibold text-muted-foreground text-xs"
          >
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

      {/* 今週の人気（この 1 週間に投稿された作品のいいね順）。3 件以上あるときだけ */}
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
                        // スマホでは帯が一覧より上で最初に見える画像（LCP）になるので、先頭の数枚は遅らせずに読む
                        src={toResizedImageUrl(
                          work.smallThumbnailImageURL,
                          240,
                        )}
                        alt={title}
                        width={work.smallThumbnailImageWidth}
                        height={work.smallThumbnailImageHeight}
                        loading={index < 4 ? "eager" : "lazy"}
                        fetchPriority={index < 2 ? "high" : undefined}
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

      {/* 並び順・絞り込み
          並び順は丸いタブ（トップ・検索と同じ）、絞り込みは小さな切り替え（年齢・プロンプト・並べ方）にして見分けやすくする。
          以前は全部が同じ大きさの黒いボタンで 1 列に並び、選んでいるもの（人気と全年齢）が 2 つ黒く並んで分かりにくく、
          PC でも右の「元の比率」が切れていた。スマホは絞り込みを 1 行に収める */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label={tl`並び順`}
          className={cn(appPillRowClassName, "min-w-0")}
        >
          {(Object.keys(orderLabels) as TagPageOrderBy[]).map((orderBy) => {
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
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:gap-2">
          {!props.isSensitive && (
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
          )}
          <NavButton
            to={hrefWith({ hasPrompt: !query.hasPrompt })}
            replace
            aria-pressed={query.hasPrompt}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 font-medium text-xs transition-colors sm:px-3",
              query.hasPrompt
                ? "border-foreground bg-foreground text-background"
                : "bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground",
            )}
          >
            <SparklesIcon className="size-3.5" />
            {tl`プロンプトあり`}
          </NavButton>
          <GridLayoutToggle className="ml-auto shrink-0 [&_button]:h-8" />
        </div>
      </div>
      {/* 期間・種類（件数を数えないので、絞ると番号のページ送りの代わりに「もっと見る」になる） */}
      <div className="-mt-2 flex flex-wrap items-center gap-1.5 border-b pb-3 sm:gap-2">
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
      {works.length > 0 ? (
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
            {query.hasPrompt || isRatingFiltered || isNarrowed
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
                      })
                }
                replace
              >
                {tl`絞り込みを外す`}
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
              disabled={fetcher.state !== "idle"}
            >
              {fetcher.state !== "idle" ? (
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
      {isWorkDialogEnabled && workDialog.isOpen && workDialog.workId && (
        <WorkViewerDialog
          works={works}
          startWorkId={workDialog.workId}
          onClose={workDialog.closeDialog}
          hasNextPage={false}
          isLoadingMore={false}
        />
      )}
    </div>
  )
}
