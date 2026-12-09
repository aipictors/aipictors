import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { SearchIcon, XIcon } from "lucide-react"
import { useContext, useState } from "react"
import {
  StyleCreatorCard,
  demoteMinorStyleCreators,
  toDisplayStyleCreators,
} from "~/components/style-creators/style-creator-card"
import {
  matchedStyleCreatorsQuery,
  StyleCreatorsShelf,
  styleCreatorsQuery,
} from "~/components/style-creators/style-creators-shelf"
import {
  findStyleName,
  STYLE_NAMES,
} from "~/components/style-creators/style-names"
import { ShelfTracker } from "~/components/shelf-tracker"
import { AuthContext } from "~/contexts/auth-context"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import type { StylesPageData } from "~/routes/($lang)._main.styles._index/utils/load-styles.server"
import {
  STYLES_MAX_PAGE,
  STYLES_PER_PAGE,
  type StylesFilters,
  toStylesPath,
} from "~/routes/($lang)._main.styles._index/utils/styles-page-config"
import { isSuggestableSensitiveTag } from "~/utils/sensitive-tag-filter"

/** テイストの選択肢に出す最低の作家数 */
const MIN_STYLE_CREATORS = 2

/** タグの候補を最初に出す数（残りは「もっと」で開く） */
const TAG_CHOICES_SHOWN = 12

/**
 * 絵柄・テイストでさがす: 自分の絵柄やこだわりを持って投稿している作家の一覧。
 * 前に集計した作家も残っていくので、最近は投稿していない作家もさかのぼって見られる。
 * 既定の並びは最近アクティブな作家が先（フォローやいいねに反応してもらいやすい）。
 * テイスト・タグ（二次創作・作品名も）・最近アクティブ・フォロー中かどうかで絞れる。
 * ログインしていれば、いいねの傾向に近い・まだフォローしていない作家を先頭に出す。
 * R18（/r/styles）は R18 の作品で集計した作家で、見本とタグは R18 トップと同じ基準で絞る
 */
export function StylesPage(props: { data: StylesPageData }) {
  const { t, i18n } = useLingui()
  const data = props.data
  const filters = data.filters
  const isSensitive = data.isSensitive
  const basePath = isSensitive ? "/r/styles" : "/styles"
  const authContext = useContext(AuthContext)
  const isLoggedIn = authContext.isLoggedIn
  const follow = isLoggedIn ? filters.follow : null

  // サーバーの描画は未ログイン扱いなので、ログインしている人はフォロー中かどうかを取り直す（フォローの絞り込みもここで）
  const viewerList = useQuery(styleCreatorsQuery, {
    skip: !isLoggedIn,
    variables: {
      style: filters.style,
      tag: filters.tag,
      activeOnly: filters.activeOnly,
      follow,
      sort: filters.sort,
      offset: (data.page - 1) * STYLES_PER_PAGE,
      limit: STYLES_PER_PAGE + 1,
      isSensitive,
    },
    fetchPolicy: "cache-and-network",
    ssr: false,
  })
  const isFiltered =
    filters.style !== null ||
    filters.tag !== null ||
    filters.activeOnly ||
    filters.follow !== null ||
    filters.sort !== "recommended"
  const matched = useQuery(matchedStyleCreatorsQuery, {
    skip: !isLoggedIn || data.page !== 1 || isFiltered,
    variables: { limit: 12, isSensitive },
    fetchPolicy: "cache-first",
    ssr: false,
  })

  const allCreators = viewerList.data?.styleCreators ?? data.creators
  const isListLoading =
    follow !== null && viewerList.data === undefined && viewerList.loading
  const hasNextPage =
    allCreators.length > STYLES_PER_PAGE && data.page < STYLES_MAX_PAGE
  const creators = demoteMinorStyleCreators(
    toDisplayStyleCreators(allCreators.slice(0, STYLES_PER_PAGE), isSensitive),
    isSensitive,
  )
  const styleName = filters.style ? findStyleName(filters.style) : null
  const counts = new Map(data.styles.map((s) => [s.id, s.creatorCount]))
  const styleChoices = STYLE_NAMES.filter(
    (s) => (counts.get(s.id) ?? 0) >= MIN_STYLE_CREATORS,
  )
  const tagChoices = isSensitive
    ? data.tags.filter((tag) => isSuggestableSensitiveTag(tag.name))
    : data.tags
  const [isTagsOpen, setIsTagsOpen] = useState(false)
  const [isDescriptionOpen, setIsDescriptionOpen] = useState(false)
  const shownTags = isTagsOpen
    ? tagChoices
    : tagChoices.slice(0, TAG_CHOICES_SHOWN)
  const toLink = (change: Partial<StylesFilters>, page = 1) =>
    toStylesPath(basePath, { ...filters, ...change }, page)

  const title = filters.tag
    ? isSensitive
      ? t`#${filters.tag} の作家（R18）`
      : t`#${filters.tag} の作家`
    : styleName
      ? isSensitive
        ? t`${i18n._(styleName)}の作家（R18）`
        : t`${i18n._(styleName)}の作家`
      : isSensitive
        ? t`絵柄・テイストでさがす（R18）`
        : t`絵柄・テイストでさがす`

  return (
    <div className="space-y-3 pb-10 sm:space-y-6">
      <header className="space-y-1 sm:space-y-2">
        <h1 className="font-bold text-lg sm:text-2xl">{title}</h1>
        <p
          className={cn(
            "text-muted-foreground text-xs sm:text-sm",
            // スマホでは 2 行に畳んで、作品を最初の画面に出す
            !isDescriptionOpen && "line-clamp-2 sm:line-clamp-none",
          )}
          onClick={() => setIsDescriptionOpen(true)}
        >
          {t`自分の絵柄やこだわりを持って投稿している作家を集めています。絵柄のまとまり・よく付けるタグ・作品へのいいねから選び、最近アクティブな作家ほど上に出ます。前に投稿していた作家もさかのぼって見られます。`}
        </p>
        <p className="text-xs sm:text-sm">
          <Link to="/style-gallery" className="inline-flex min-h-6 items-center text-primary underline">
            {t`AIイラストのスタイル見本ギャラリー（同じ構図でスタイルを比べる）`}
          </Link>
        </p>
      </header>

      <div className="space-y-2 sm:space-y-3">
        <nav aria-label={t`テイスト`} className="-mx-4 px-4 sm:mx-0 sm:px-0">
          <ul className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden flex gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible">
            <li className="shrink-0">
              <FilterChip
                to={toLink({ style: null })}
                isActive={filters.style === null}
              >
                {t`すべてのテイスト`}
              </FilterChip>
            </li>
            {styleChoices.map((s) => (
              <li key={s.id} className="shrink-0">
                <FilterChip
                  to={toLink({ style: s.id })}
                  isActive={filters.style === s.id}
                >
                  {i18n._(s.name)}
                  <span className="ml-1 text-muted-foreground text-xs tabular-nums">
                    {counts.get(s.id)}
                  </span>
                </FilterChip>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={t`タグ`} className="space-y-2">
          <div className="flex items-center gap-2 sm:flex-wrap">
            <TagSearchForm
              key={filters.tag ?? ""}
              basePath={basePath}
              filters={filters}
            />
            {filters.tag && (
              <Link
                to={toLink({ tag: null })}
                className="flex items-center gap-1 rounded-full border border-primary bg-primary px-3 py-1 font-medium text-primary-foreground text-sm"
              >
                #{filters.tag}
                <XIcon className="size-3.5" aria-label={t`タグの絞り込みを外す`} />
              </Link>
            )}
          </div>
          {tagChoices.length > 0 && (
            <ul className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {shownTags.map((tag) => (
                <li key={tag.name} className="shrink-0">
                  <Link
                    to={toLink({
                      tag: filters.tag === tag.name ? null : tag.name,
                    })}
                    aria-current={filters.tag === tag.name ? "page" : undefined}
                    className={cn(
                      "block rounded-full px-2.5 py-1 text-xs transition-colors",
                      filters.tag === tag.name
                        ? "bg-primary text-primary-foreground"
                        : tag.isFanWork
                          ? "bg-primary/10 text-primary hover:bg-primary/20"
                          : "bg-muted text-muted-foreground hover:text-foreground",
                    )}
                  >
                    #{tag.name}
                    <span className="ml-1 tabular-nums opacity-70">
                      {tag.creatorCount}
                    </span>
                  </Link>
                </li>
              ))}
              {tagChoices.length > TAG_CHOICES_SHOWN && (
                <li className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsTagsOpen((open) => !open)}
                    className="rounded-full px-2.5 py-1 text-muted-foreground text-xs underline-offset-2 hover:underline"
                  >
                    {isTagsOpen ? t`閉じる` : t`もっと見る`}
                  </button>
                </li>
              )}
            </ul>
          )}
        </nav>

        <div className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-4 flex items-center gap-x-4 gap-y-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          <Segment label={t`活動`}>
            <SegmentItem
              to={toLink({ activeOnly: false })}
              isActive={!filters.activeOnly}
            >
              {t`すべての作家`}
            </SegmentItem>
            <SegmentItem
              to={toLink({ activeOnly: true })}
              isActive={filters.activeOnly}
            >
              {t`最近アクティブ`}
            </SegmentItem>
          </Segment>
          {isLoggedIn && (
            <Segment label={t`フォロー`}>
              <SegmentItem
                to={toLink({ follow: null })}
                isActive={follow === null}
              >
                {t`すべて`}
              </SegmentItem>
              <SegmentItem
                to={toLink({ follow: "following" })}
                isActive={follow === "following"}
              >
                {t`フォロー中`}
              </SegmentItem>
              <SegmentItem
                to={toLink({ follow: "notFollowing" })}
                isActive={follow === "notFollowing"}
              >
                {t`未フォロー`}
              </SegmentItem>
            </Segment>
          )}
          <Segment label={t`並び`}>
            <SegmentItem
              to={toLink({ sort: "recommended" })}
              isActive={filters.sort === "recommended"}
            >
              {t`おすすめ`}
            </SegmentItem>
            <SegmentItem
              to={toLink({ sort: "recent" })}
              isActive={filters.sort === "recent"}
            >
              {t`最近投稿した順`}
            </SegmentItem>
          </Segment>
        </div>
      </div>

      <ShelfTracker name={isSensitive ? "r18_styles_matched" : "styles_matched"}>
      <StyleCreatorsShelf
        title={t`あなたの好みに近い作家`}
        description={t`いいねした作品の絵柄・よく描くものから、まだフォローしていない作家を選びました`}
        creators={matched.data?.matchedStyleCreators ?? []}
        isSensitive={isSensitive}
      />
      </ShelfTracker>

      <ShelfTracker name={isSensitive ? "r18_styles_list" : "styles_list"}>
      <section className="space-y-3">
        {matched.data?.matchedStyleCreators.length ? (
          <h2 className="font-bold text-lg">{t`作家`}</h2>
        ) : null}
        {isListLoading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: 中身のない仮の枠
                key={i}
                className="h-[358px] animate-pulse rounded-xl border bg-muted/50"
              />
            ))}
          </div>
        ) : creators.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground text-sm">
            {isFiltered
              ? t`この条件に合う作家はまだいません`
              : t`このテイストの作家はまだいません`}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {creators.map((creator) => (
              <StyleCreatorCard
                key={creator.user.id}
                creator={creator}
                isSensitive={isSensitive}
              />
            ))}
          </div>
        )}
      </section>
      </ShelfTracker>

      {(data.page > 1 || hasNextPage) && (
        <nav className="flex justify-center gap-3" aria-label={t`ページ`}>
          {data.page > 1 && (
            <Link
              to={toLink({}, data.page - 1)}
              className="rounded-full border px-4 py-2 text-sm hover:bg-muted"
            >
              {t`前へ`}
            </Link>
          )}
          {hasNextPage && (
            <Link
              to={toLink({}, data.page + 1)}
              className="rounded-full border px-4 py-2 text-sm hover:bg-muted"
            >
              {t`もっと見る`}
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}

/** タグを入れて絞る（Enter で移る） */
function TagSearchForm(props: { basePath: string; filters: StylesFilters }) {
  const { t } = useLingui()
  const navigate = useNavigate()
  const [value, setValue] = useState(props.filters.tag ?? "")
  return (
    <form
      role="search"
      className="relative min-w-0 flex-1 sm:flex-none"
      onSubmit={(event) => {
        event.preventDefault()
        const tag = value.trim().replace(/^#/, "").slice(0, 50)
        navigate(
          toStylesPath(props.basePath, {
            ...props.filters,
            tag: tag.length > 0 ? tag : null,
          }),
        )
      }}
    >
      <SearchIcon className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 size-3.5 text-muted-foreground" />
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={t`タグで絞る（例: ホラー・作品名）`}
        aria-label={t`タグで絞る`}
        enterKeyHint="search"
        maxLength={50}
        className="h-8 w-full sm:w-72 max-w-full rounded-full border bg-background pr-3 pl-8 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    </form>
  )
}

function FilterChip(props: {
  to: string
  isActive: boolean
  children: React.ReactNode
}) {
  return (
    <Link
      to={props.to}
      aria-current={props.isActive ? "page" : undefined}
      className={cn(
        "block rounded-full border px-3.5 py-1.5 font-medium text-sm transition-colors",
        props.isActive
          ? "border-primary bg-primary text-primary-foreground"
          : "hover:bg-muted",
      )}
    >
      {props.children}
    </Link>
  )
}

function Segment(props: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <span className="text-muted-foreground text-xs">{props.label}</span>
      <div
        role="group"
        aria-label={props.label}
        className="flex rounded-full border p-0.5"
      >
        {props.children}
      </div>
    </div>
  )
}

function SegmentItem(props: {
  to: string
  isActive: boolean
  children: React.ReactNode
}) {
  return (
    <Link
      to={props.to}
      aria-current={props.isActive ? "page" : undefined}
      preventScrollReset
      className={cn(
        "rounded-full px-3 py-1 text-xs transition-colors",
        props.isActive
          ? "bg-primary font-medium text-primary-foreground"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {props.children}
    </Link>
  )
}
