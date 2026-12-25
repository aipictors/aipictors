import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { Form, useLocation, useNavigation } from "@remix-run/react"
import {
  ArrowRightIcon,
  BotIcon,
  CalendarIcon,
  ClapperboardIcon,
  HashIcon,
  PauseIcon,
  PlayIcon,
  SearchIcon,
  ShuffleIcon,
  TimerIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import type { CollectionPage, WithContext } from "schema-dts"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import {
  appFilterChipClassName,
  appPillRowClassName,
  appPillTabClassName,
} from "~/components/app/app-pill-tab"
import { Button } from "~/components/ui/button"
import { ViewerRatingToggle } from "~/components/viewer-rating-toggle"
import {
  setVideoPreviewEnabled,
  useVideoPreviewEnabled,
} from "~/components/videos/video-preview-setting"
import { VideoSearchCard } from "~/components/videos/video-search-card"
import {
  parseVideoLength,
  parseVideoPeriod,
  parseVideoSort,
  parseVideoTool,
  pickRandomTags,
  toVideoLastPage,
  toVideoSearchQuery,
  toVideoWorksWhere,
  VIDEO_LENGTHS,
  VIDEO_PERIODS,
  VIDEO_SEARCH_PER_PAGE,
  VIDEO_SORTS,
  type VideoSearchState,
} from "~/components/videos/video-search-config"
import type { VideoSearchData } from "~/components/videos/video-search-loader.server"
import {
  filterVideoWorksByRatings,
  VideoSearchWorksQuery,
} from "~/components/videos/video-search-query"
import { WorksIndexPagination } from "~/components/works-index/works-index-pagination"
import { config as siteConfig } from "~/config"
import { useContentText } from "~/hooks/use-content-text"
import { useViewerHiddenUserIds } from "~/hooks/use-viewer-hidden-user-ids"
import { useViewerRatings } from "~/hooks/use-viewer-ratings"
import { Link } from "~/lib/app/locale-router"
import { getLocaleConfig } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import { filterWorksByHiddenUsers } from "~/utils/hidden-user-works"
import { getPathLocale, toLocalePathPrefix } from "~/utils/locale-path"
import { isSameRatings } from "~/utils/viewer-ratings"

type Props = {
  data: VideoSearchData
}

/**
 * 動画を探す（/videos・/r/videos）
 * キーワード（題名・タグ・説明）・タグ・動画をつくった AI・並び順・期間で探せる。
 * 条件はすべて URL に入るので、検索結果をそのまま共有でき、hydration の前でもリンクとフォームで動く
 */
export function VideoSearchPage(props: Props) {
  const t = useContentText()
  const { t: tl, i18n } = useLingui()
  const location = useLocation()
  const { data } = props
  const isPreviewEnabled = useVideoPreviewEnabled()
  const hiddenUserIds = useViewerHiddenUserIds()
  const inputRef = useRef<HTMLInputElement>(null)

  // 「/」で検索欄へ（入力中は奪わない）
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return
      }
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return
      }
      event.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  // サーバーの一覧は全年齢＋R-15（R18 は R18 だけ）。閲覧の設定や「R-15」ボタンで区分が変わるときだけ取り直す
  const viewerRatings = useViewerRatings()
  const serverRatings = data.isSensitive
    ? (["R18"] as const)
    : (["G", "R15"] as const)
  const listRatings = data.isSensitive
    ? viewerRatings.sensitiveRatings
    : viewerRatings.normalRatings
  const modelIds = data.tool ? (data.toolModelIds[data.tool] ?? null) : null
  const needsViewerList =
    viewerRatings.isReady &&
    !isSameRatings(listRatings, [...serverRatings]) &&
    !(data.tool !== null && modelIds === null)
  const { data: viewerResp, loading: isViewerListLoading } = useQuery(
    VideoSearchWorksQuery,
    {
      skip: !needsViewerList,
      errorPolicy: "all",
      variables: {
        offset: data.page * VIDEO_SEARCH_PER_PAGE,
        limit: VIDEO_SEARCH_PER_PAGE,
        where: toVideoWorksWhere({
          q: data.q,
          tag: data.tag,
          modelIds,
          sort: data.sort,
          period: data.period,
          length: data.length,
          ratings: listRatings,
        }),
      },
    },
  )
  const viewerWorks =
    needsViewerList && viewerResp
      ? filterVideoWorksByRatings(viewerResp.works, listRatings)
      : null
  const works = filterWorksByHiddenUsers(
    viewerWorks ??
      (needsViewerList
        ? filterVideoWorksByRatings(data.works, listRatings)
        : data.works),
    hiddenUserIds,
  )
  const count =
    needsViewerList && viewerResp ? viewerResp.worksCount : data.count
  const lastPage =
    needsViewerList && viewerResp ? toVideoLastPage(count) : data.lastPage

  const locale = getPathLocale(location.pathname)
  const localePrefix = toLocalePathPrefix(locale)
  const toPath = (path: string) =>
    `${localePrefix}${data.isSensitive ? "/r" : ""}${path}`
  const basePath = toPath("/videos")

  const state: VideoSearchState = {
    q: data.q,
    tag: data.tag,
    tool: data.tool,
    sort: data.sort,
    period: data.period,
    length: data.length,
    page: 0,
  }

  // 押した直後から、選んだ条件を光らせて一覧を薄くする（読み込みを待たずに反応が見えるように）
  const navigation = useNavigation()
  const pendingParams =
    navigation.state === "loading" &&
    navigation.location?.pathname === location.pathname
      ? new URLSearchParams(navigation.location.search)
      : null
  const isPending = pendingParams !== null
  const view = pendingParams
    ? {
        tag: (pendingParams.get("tag") ?? "").replace(/^[#＃]+/, ""),
        tool: parseVideoTool(pendingParams.get("tool")),
        sort: parseVideoSort(pendingParams.get("sort")),
        period: parseVideoPeriod(pendingParams.get("period")),
        length: parseVideoLength(pendingParams.get("length")),
      }
    : data

  // 入口のタグは、候補から毎回ランダムに選ぶ（サーバーの HTML は先頭のタグのまま、表示のあとで入れ替える）
  const TAG_COUNT = 12
  const [shownTags, setShownTags] = useState(() =>
    data.tags.slice(0, TAG_COUNT),
  )
  const shuffleTags = () =>
    setShownTags(
      pickRandomTags(data.tags, TAG_COUNT, {
        selected: data.tag === "" ? undefined : data.tag,
      }),
    )
  // biome-ignore lint/correctness/useExhaustiveDependencies: 候補が変わったときだけ選び直す
  useEffect(shuffleTags, [data.tags.join("\n")])
  /** 今の条件を変えた URL（条件を変えたら 1 ページ目に戻す） */
  const toHref = (next: Partial<VideoSearchState>) =>
    `${basePath}${toVideoSearchQuery({ ...state, exact: data.isExact, page: 0, ...next })}`

  const toolLabel = data.tools.find((tool) => tool.id === data.tool)?.label
  const hasFilter =
    data.q !== "" ||
    data.tag !== "" ||
    data.tool !== null ||
    data.period !== "all" ||
    data.length !== "all"
  const totalText = data.totalCount.toLocaleString()
  const countText = count.toLocaleString()

  const heading = (() => {
    const subject = [
      data.q !== "" ? tl`「${data.q}」` : null,
      data.tag !== "" ? `#${data.tag}` : null,
      toolLabel ?? null,
    ]
      .filter(Boolean)
      .join(" × ")
    return subject === "" ? tl`すべての動画` : tl`${subject} の動画`
  })()

  const collectionPage: WithContext<CollectionPage> = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: data.isSensitive ? "R18 の動画を探す" : "動画を探す",
    url: `${siteConfig.siteURL}${basePath}`,
    inLanguage: getLocaleConfig(locale).hreflang,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: data.count,
      itemListElement: data.works.map((work, index) => ({
        "@type": "ListItem",
        position: data.page * VIDEO_SEARCH_PER_PAGE + index + 1,
        name: t.workTitle(work.title, work.enTitle, work),
        url: `${siteConfig.siteURL}${toPath(`/posts/${work.id}`)}`,
      })),
    },
  }

  return (
    <div className="mx-auto w-full max-w-[1480px] space-y-5 px-3 pt-3 pb-16 md:px-6 md:pt-6 lg:px-8">
      <AppJsonLdScript jsonLd={[collectionPage]} />

      {/* 見出しと検索欄 */}
      <header className="relative overflow-hidden rounded-3xl bg-linear-to-br from-[#0b1220] via-[#1b1446] to-[#3a0f3d] px-4 py-5 text-white md:px-8 md:py-9">
        <div
          aria-hidden={true}
          className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-[#6D5DF6]/40 blur-3xl"
        />
        <div
          aria-hidden={true}
          className="pointer-events-none absolute -bottom-28 -left-10 size-72 rounded-full bg-[#FF5C8A]/30 blur-3xl"
        />
        <div className="relative space-y-3 md:space-y-4">
          <div className="space-y-1.5">
            <h1 className="flex items-center gap-2 font-black text-2xl tracking-tight md:text-3xl">
              <ClapperboardIcon className="size-7 text-[#FF8FB1] md:size-8" />
              {data.isSensitive ? tl`R18 の動画を探す` : tl`動画を探す`}
            </h1>
            <p className="hidden text-sm text-white/75 sm:block md:text-base">
              {tl`${totalText}本の AI 動画から、キーワード・タグ・つくった AI で探せます`}
            </p>
          </div>

          <Form
            method="get"
            action={basePath}
            role="search"
            className="flex w-full max-w-3xl items-center gap-2"
          >
            {data.tag !== "" && (
              <input type="hidden" name="tag" value={data.tag} />
            )}
            {data.tool !== null && (
              <input type="hidden" name="tool" value={data.tool} />
            )}
            {data.sort !== "popular" && (
              <input type="hidden" name="sort" value={data.sort} />
            )}
            {data.period !== "all" && (
              <input type="hidden" name="period" value={data.period} />
            )}
            {data.length !== "all" && (
              <input type="hidden" name="length" value={data.length} />
            )}
            <label className="relative flex min-w-0 flex-1 items-center">
              <span className="sr-only">{tl`動画をキーワードで探す`}</span>
              <SearchIcon
                aria-hidden={true}
                className="pointer-events-none absolute left-4 size-5 text-muted-foreground"
              />
              <input
                ref={inputRef}
                // 検索語が変わったら入力欄も合わせる
                key={data.q}
                type="search"
                name="q"
                defaultValue={data.q}
                maxLength={50}
                enterKeyHint="search"
                autoComplete="off"
                placeholder={tl`例: minimax、猫、ダンス`}
                className="h-11 w-full rounded-full border-0 bg-white pr-4 pl-12 md:h-12 text-base text-foreground shadow-lg outline-none ring-[#6D5DF6] placeholder:text-muted-foreground focus-visible:ring-4 dark:bg-zinc-900"
              />
            </label>
            <Button
              type="submit"
              className="h-11 shrink-0 rounded-full bg-[#FF5C8A] px-5 md:h-12 font-extrabold text-base text-white hover:bg-[#ff4579]"
            >
              {tl`検索`}
            </Button>
          </Form>

          {shownTags.length > 0 && (
            <nav
              aria-label={tl`動画に多いタグ`}
              className={cn("items-center", appPillRowClassName)}
            >
              {data.tags.length > TAG_COUNT && (
                <button
                  type="button"
                  onClick={shuffleTags}
                  aria-label={tl`ほかのタグを出す`}
                  title={tl`ほかのタグを出す`}
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/12 text-white transition-colors hover:bg-white/20 active:scale-95"
                >
                  <ShuffleIcon aria-hidden={true} className="size-4" />
                </button>
              )}
              {shownTags.map((tag) => (
                <Link
                  key={tag}
                  to={toHref({ tag: data.tag === tag ? "" : tag })}
                  aria-current={view.tag === tag ? "true" : undefined}
                  preventScrollReset={true}
                  prefetch="intent"
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center gap-0.5 rounded-full px-3.5 font-bold text-sm transition-colors active:scale-95",
                    view.tag === tag
                      ? "bg-white text-[#1b1446]"
                      : "bg-white/12 text-white hover:bg-white/20",
                  )}
                >
                  <HashIcon
                    aria-hidden={true}
                    className="size-3.5 opacity-70"
                  />
                  {tag}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </header>

      {/* 動画をつくった AI */}
      {data.tools.length > 0 && (
        <section aria-labelledby="video-tools" className="space-y-2">
          <h2
            id="video-tools"
            className="hidden items-center gap-1.5 font-bold text-muted-foreground text-xs sm:flex"
          >
            <BotIcon aria-hidden={true} className="size-4" />
            {tl`つくった AI で探す`}
          </h2>
          <nav aria-labelledby="video-tools" className={appPillRowClassName}>
            <Link
              to={toHref({ tool: null })}
              preventScrollReset={true}
              prefetch="intent"
              aria-current={view.tool === null ? "true" : undefined}
              className={appFilterChipClassName(view.tool === null)}
            >
              {tl`すべての AI`}
            </Link>
            {data.tools.map((tool) => (
              <Link
                key={tool.id}
                to={toHref({ tool: tool.id })}
                preventScrollReset={true}
                prefetch="intent"
                aria-current={view.tool === tool.id ? "true" : undefined}
                className={appFilterChipClassName(view.tool === tool.id)}
              >
                {tool.label}
              </Link>
            ))}
          </nav>
        </section>
      )}

      {/* 並び順・期間・長さ（スマホは 1 行で横にスクロール、PC は収まらなければ折り返す） */}
      <div
        className={cn(
          "items-center gap-y-2 md:flex-wrap md:overflow-visible",
          appPillRowClassName,
        )}
      >
        <nav aria-label={tl`並び順`} className="flex shrink-0 gap-2">
          {VIDEO_SORTS.map((item) => (
            <Link
              key={item.value}
              to={toHref({ sort: item.value })}
              preventScrollReset={true}
              prefetch="intent"
              aria-current={view.sort === item.value ? "page" : undefined}
              className={appPillTabClassName(view.sort === item.value)}
            >
              {i18n._(item.label)}
            </Link>
          ))}
        </nav>
        <span aria-hidden={true} className="mx-1 h-5 w-px shrink-0 bg-border" />
        <nav
          aria-label={tl`投稿した期間`}
          className="flex shrink-0 items-center gap-1"
        >
          <CalendarIcon
            aria-hidden={true}
            className="mr-1 size-4 shrink-0 text-muted-foreground"
          />
          {VIDEO_PERIODS.map((item) => (
            <Link
              key={item.value}
              to={toHref({ period: item.value })}
              preventScrollReset={true}
              prefetch="intent"
              aria-current={view.period === item.value ? "true" : undefined}
              className={cn(
                "inline-flex h-10 shrink-0 items-center rounded-full px-3 font-semibold text-xs transition-colors",
                view.period === item.value
                  ? "bg-[#0170C8] text-white"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {i18n._(item.label)}
            </Link>
          ))}
        </nav>
        <span
          aria-hidden={true}
          className="mx-1 h-5 w-px shrink-0 bg-border md:hidden"
        />
        <nav
          aria-label={tl`動画の長さ`}
          className="flex shrink-0 items-center gap-1"
        >
          <TimerIcon
            aria-hidden={true}
            className="mr-1 size-4 shrink-0 text-muted-foreground"
          />
          {VIDEO_LENGTHS.map((item) => (
            <Link
              key={item.value}
              to={toHref({ length: item.value })}
              preventScrollReset={true}
              prefetch="intent"
              aria-current={view.length === item.value ? "true" : undefined}
              className={cn(
                "inline-flex h-10 shrink-0 items-center rounded-full px-3 font-semibold text-xs transition-colors",
                view.length === item.value
                  ? "bg-[#7C3AED] text-white"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {i18n._(item.label)}
            </Link>
          ))}
        </nav>
      </div>

      {data.autoToolQuery !== null && toolLabel && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border bg-muted/40 px-4 py-3 text-sm">
          <span>
            {tl`「${data.autoToolQuery}」は ${toolLabel} でつくった動画に絞り込みました（題名に名前がない動画も出ます）`}
          </span>
          <Link
            to={`${basePath}${toVideoSearchQuery({ ...state, tool: null, q: data.autoToolQuery, exact: true })}`}
            className="font-bold text-[#0170C8] underline-offset-2 hover:underline dark:text-sky-400"
          >
            {tl`キーワードとして探す`}
          </Link>
        </p>
      )}

      {/* 結果 */}
      <section
        aria-labelledby="video-results"
        aria-busy={isPending || isViewerListLoading}
        className="relative space-y-3"
      >
        {isPending && (
          <div
            aria-hidden={true}
            className="absolute inset-x-0 -top-2 h-0.5 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full w-1/3 animate-[aip-indeterminate_1s_ease-in-out_infinite] rounded-full bg-[#FF5C8A]" />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2
            id="video-results"
            className="flex items-baseline gap-2 font-extrabold text-lg md:text-xl"
          >
            {heading}
            <span className="font-medium text-muted-foreground text-sm tabular-nums">
              {tl`${countText}本`}
            </span>
            {data.page > 0 && (
              <span className="font-medium text-muted-foreground text-sm">
                {tl`${data.page + 1}ページ目`}
              </span>
            )}
          </h2>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <ViewerRatingToggle
              mode={data.isSensitive ? "sensitive" : "normal"}
            />
            <button
              type="button"
              aria-pressed={isPreviewEnabled}
              onClick={() => setVideoPreviewEnabled(!isPreviewEnabled)}
              className={cn(
                appFilterChipClassName(isPreviewEnabled),
                "h-9 px-3 text-xs",
              )}
              title={tl`PC はマウスを乗せたとき、スマホは画面の真ん中に来たときに、音なしで少しだけ流します`}
            >
              {isPreviewEnabled ? (
                <PlayIcon aria-hidden={true} className="size-3.5" />
              ) : (
                <PauseIcon aria-hidden={true} className="size-3.5" />
              )}
              {tl`プレビュー再生`}
            </button>
          </div>
          {hasFilter && (
            <ul
              aria-label={tl`使っている条件`}
              className="flex w-full flex-wrap gap-1.5"
            >
              {data.q !== "" && (
                <FilterChip
                  label={tl`「${data.q}」`}
                  removeLabel={tl`キーワードを外す`}
                  to={toHref({ q: "" })}
                />
              )}
              {data.tag !== "" && (
                <FilterChip
                  label={`#${data.tag}`}
                  removeLabel={tl`タグを外す`}
                  to={toHref({ tag: "" })}
                />
              )}
              {toolLabel && (
                <FilterChip
                  label={toolLabel}
                  removeLabel={tl`AI の絞り込みを外す`}
                  to={toHref({ tool: null })}
                />
              )}
              {data.period !== "all" && (
                <FilterChip
                  label={i18n._(
                    VIDEO_PERIODS.find((item) => item.value === data.period)
                      ?.label ?? VIDEO_PERIODS[0].label,
                  )}
                  removeLabel={tl`期間を外す`}
                  to={toHref({ period: "all" })}
                />
              )}
              {data.length !== "all" && (
                <FilterChip
                  label={i18n._(
                    VIDEO_LENGTHS.find((item) => item.value === data.length)
                      ?.label ?? VIDEO_LENGTHS[0].label,
                  )}
                  removeLabel={tl`長さの絞り込みを外す`}
                  to={toHref({ length: "all" })}
                />
              )}
              <li>
                <Link
                  to={basePath}
                  className="inline-flex h-8 items-center px-2 font-semibold text-muted-foreground text-xs underline-offset-2 hover:text-foreground hover:underline"
                >
                  {tl`すべて外す`}
                </Link>
              </li>
            </ul>
          )}
        </div>

        {works.length === 0 && !isViewerListLoading ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-4 py-12 text-center">
            <ClapperboardIcon
              aria-hidden={true}
              className="size-10 text-muted-foreground"
            />
            <p className="font-bold">{tl`条件に合う動画が見つかりませんでした`}</p>
            <p className="text-muted-foreground text-sm">
              {tl`言葉を短くする・期間を広げる・AI の絞り込みを外すと見つかるかもしれません`}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {data.period !== "all" && (
                <Link
                  to={toHref({ period: "all" })}
                  className={appFilterChipClassName(false)}
                >
                  {tl`すべての期間で探す`}
                </Link>
              )}
              {hasFilter && (
                <Link to={basePath} className={appFilterChipClassName(false)}>
                  {tl`すべての動画を見る`}
                </Link>
              )}
              <Link
                to="/video-generation"
                className={appFilterChipClassName(true)}
              >
                {tl`動画をつくってみる`}
              </Link>
            </div>
          </div>
        ) : (
          <ul
            className={cn(
              "grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
              "transition-opacity duration-150",
              (isPending || isViewerListLoading) &&
                "pointer-events-none opacity-50",
            )}
          >
            {works.map((work, index) => (
              <li key={work.id} className="min-w-0">
                <VideoSearchCard
                  work={work}
                  to={toPath(`/posts/${work.id}`)}
                  userTo={toPath(`/users/${work.user?.id}`)}
                  isPriority={index < 2 && data.page === 0}
                  isPreviewEnabled={isPreviewEnabled}
                />
              </li>
            ))}
          </ul>
        )}

        <WorksIndexPagination
          page={data.page}
          lastPage={lastPage}
          toHref={(page) =>
            `${basePath}${toVideoSearchQuery({ ...state, exact: data.isExact, page })}`
          }
        />
      </section>

      <div className="flex flex-wrap gap-x-5 gap-y-2 border-t pt-4 text-sm">
        <Link
          to="/video-generation"
          className="flex items-center gap-1 font-medium hover:underline"
        >
          {tl`動画をつくる`}
          <ArrowRightIcon className="size-3.5" />
        </Link>
        <Link
          to={`${localePrefix}${data.isSensitive ? "/r" : ""}/search`}
          className="flex items-center gap-1 font-medium hover:underline"
        >
          {tl`イラスト・小説も探す`}
          <ArrowRightIcon className="size-3.5" />
        </Link>
      </div>
    </div>
  )
}

function FilterChip(props: { label: string; removeLabel: string; to: string }) {
  return (
    <li>
      <Link
        to={props.to}
        preventScrollReset={true}
        aria-label={`${props.label}: ${props.removeLabel}`}
        className="inline-flex h-8 items-center gap-1 rounded-full bg-muted pr-2 pl-3 font-semibold text-xs transition-colors hover:bg-muted/70"
      >
        {props.label}
        <XIcon aria-hidden={true} className="size-3.5" />
      </Link>
    </li>
  )
}
