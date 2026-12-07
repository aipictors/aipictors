import { useQuery } from "@apollo/client/index"
import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { Form, useLocation } from "@remix-run/react"
import { ArrowRightIcon, SearchIcon } from "lucide-react"
import type { BreadcrumbList, CollectionPage, WithContext } from "schema-dts"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { ViewerRatingToggle } from "~/components/viewer-rating-toggle"
import { PictorChanHint } from "~/components/works-index/pictor-chan-hint"
import { ReadingRecommendShelves } from "~/components/works-index/reading-recommend-shelves"
import { ReadingWorkCard } from "~/components/works-index/reading-work-card"
import {
  READING_CONFIGS,
  READING_EMPTY_HINTS,
  type ReadingSort,
} from "~/components/works-index/reading-works-config"
import type { ReadingWorksData } from "~/components/works-index/reading-works-loader.server"
import {
  ReadingWorksQuery,
  toReadingWorks,
  toReadingWorksVariables,
  toServerReadingRatings,
} from "~/components/works-index/reading-works-query"
import { WorksIndexPagination } from "~/components/works-index/works-index-pagination"
import {
  toLastPage,
  toWorksIndexSearch,
  WORKS_INDEX_PER_PAGE,
} from "~/components/works-index/works-index-params"
import { WorksIndexSortTabs } from "~/components/works-index/works-index-sort-tabs"
import { config as siteConfig } from "~/config"
import { useContentText } from "~/hooks/use-content-text"
import { useViewerRatings } from "~/hooks/use-viewer-ratings"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE, getLocaleConfig } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import { getPathLocale, toLocalePathPrefix } from "~/utils/locale-path"
import { isSameRatings } from "~/utils/viewer-ratings"

type Props = {
  data: ReadingWorksData
}

const SORT_LABELS: Record<ReadingSort, MessageDescriptor> = {
  new: msg({ message: "新着順", context: "Latest" }),
  popular: msg({ message: "人気順", context: "Most liked" }),
}

/**
 * 読みもの（小説・コラム）の一覧
 * 検索・並び替え・ページ送りはすべて URL で表すので、hydration の前でも動き、サーバーで HTML を描ける
 */
export function ReadingWorksPage(props: Props) {
  const t = useContentText()
  const { t: tl, i18n } = useLingui()
  const location = useLocation()
  const { data } = props
  const reading = READING_CONFIGS[data.kind]

  // サーバーの一覧は全年齢＋R-15（R18 は R18 だけ）。一覧の上の「R-15」「R18G」ボタンや
  // 閲覧の設定で区分が変わるときだけ、画面でその区分の一覧を取り直す
  const viewerRatings = useViewerRatings()
  const serverRatings = toServerReadingRatings(data.isSensitive)
  const listRatings = data.isSensitive
    ? viewerRatings.sensitiveRatings
    : viewerRatings.normalRatings
  const needsViewerList =
    viewerRatings.isReady && !isSameRatings(listRatings, serverRatings)
  const { data: viewerResp, loading: isViewerListLoading } = useQuery(
    ReadingWorksQuery,
    {
      skip: !needsViewerList,
      errorPolicy: "all",
      variables: toReadingWorksVariables({
        kind: data.kind,
        page: data.page,
        sort: data.sort,
        q: data.q,
        tag: data.tag,
        ratings: listRatings,
      }),
    },
  )
  const viewerWorks =
    needsViewerList && viewerResp
      ? toReadingWorks(viewerResp.works, listRatings)
      : null
  // 取り直している間は、サーバーの一覧から出さない区分だけ外して出す
  const works =
    viewerWorks ??
    (needsViewerList
      ? data.works.filter((work) =>
          (listRatings as string[]).includes(work.rating ?? ""),
        )
      : data.works)
  const count =
    needsViewerList && viewerResp ? viewerResp.worksCount : data.count
  const lastPage =
    needsViewerList && viewerResp ? toLastPage(count) : data.lastPage

  const locale = getPathLocale(location.pathname)
  const localePrefix = toLocalePathPrefix(locale)
  /** 一覧・作品・作者のページ。R18 の一覧では /r のページへつなぐ（全年齢へ移らない） */
  const toPath = (path: string) =>
    `${localePrefix}${data.isSensitive ? "/r" : ""}${path}`
  const text = (value: MessageDescriptor) => i18n._(value)
  const h1 = data.isSensitive ? reading.sensitive.h1 : reading.h1
  const lead = data.isSensitive ? reading.sensitive.lead : reading.lead
  const description = data.isSensitive
    ? reading.sensitive.description
    : reading.description

  const query = data.q
  const name = text(reading.name)
  const countText =
    i18n.locale === DEFAULT_LOCALE ? count.toLocaleString() : String(count)

  const sortParam = data.sort === reading.defaultSort ? null : data.sort
  const toHref = (page: number) =>
    `${toPath(reading.path)}${toWorksIndexSearch({ q: data.q, tag: data.tag, sort: sortParam, page })}`

  // 既定の並びを左に置く
  const sorts: ReadingSort[] =
    reading.defaultSort === "new" ? ["new", "popular"] : ["popular", "new"]

  const homeUrl = `${siteConfig.siteURL}${localePrefix}`
  /** R18 の一覧のトップ（全年齢は /posts、R18 は /r） */
  const worksPath = data.isSensitive ? "/r" : "/posts"
  const pageUrl = `${siteConfig.siteURL}${toPath(reading.path)}`

  const collectionPage: WithContext<CollectionPage> = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: text(h1),
    description: text(description),
    url: pageUrl,
    inLanguage: getLocaleConfig(locale).hreflang,
    isPartOf: { "@type": "WebSite", name: "Aipictors", url: `${homeUrl}/` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: data.count,
      itemListElement: data.works.map((work, index) => ({
        "@type": "ListItem",
        position: data.page * WORKS_INDEX_PER_PAGE + index + 1,
        name: t.workTitle(work.title, work.enTitle, work),
        url: `${siteConfig.siteURL}${toPath(`/posts/${work.id}`)}`,
      })),
    },
  }

  const breadcrumb: WithContext<BreadcrumbList> = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Aipictors",
        item: `${homeUrl}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: data.isSensitive ? tl`R18 の作品` : tl`すべての作品`,
        item: `${homeUrl}${worksPath}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: text(reading.name),
        item: pageUrl,
      },
    ],
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 pb-16 md:space-y-5">
      <AppJsonLdScript jsonLd={[collectionPage, breadcrumb]} />

      <header className="space-y-2">
        <h1 className="font-black text-xl md:text-2xl">
          {text(h1)}
          {data.page > 0 && (
            <span className="ml-2 font-medium text-muted-foreground text-sm">
              {tl`${data.page + 1}ページ目`}
            </span>
          )}
        </h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          {text(lead)}
        </p>
        {data.q === "" && data.tag === "" && data.page === 0 && (
          <PictorChanHint lines={reading.hints} seed={data.seed} />
        )}
      </header>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Form
          method="get"
          action={toPath(reading.path)}
          className="flex w-full items-center gap-1.5 sm:max-w-sm"
        >
          {sortParam !== null && (
            <input type="hidden" name="sort" value={sortParam} />
          )}
          {data.tag !== "" && (
            <input type="hidden" name="tag" value={data.tag} />
          )}
          <Input
            // 検索語が変わったら入力欄も合わせる
            key={data.q}
            type="search"
            name="q"
            defaultValue={data.q}
            maxLength={50}
            enterKeyHint="search"
            aria-label={text(reading.searchPlaceholder)}
            placeholder={text(reading.searchPlaceholder)}
            className="h-9 rounded-full text-base md:text-sm"
          />
          <Button
            type="submit"
            size="icon"
            variant="secondary"
            aria-label={tl`検索`}
            className="size-9 shrink-0 rounded-full"
          >
            <SearchIcon className="size-4" />
          </Button>
        </Form>
        <div className="flex items-center justify-end gap-2.5">
          {/* 作品の一覧と同じ、R-15（R18 の一覧では R18G）をその場で出す・隠すボタン */}
          <ViewerRatingToggle
            mode={data.isSensitive ? "sensitive" : "normal"}
            divider="end"
          />
          <WorksIndexSortTabs
            label={tl`並び順`}
            current={data.sort}
            items={sorts.map((value) => ({
              value,
              label: SORT_LABELS[value],
              href: `${toPath(reading.path)}${toWorksIndexSearch({
                q: data.q,
                tag: data.tag,
                sort: value === reading.defaultSort ? null : value,
              })}`,
            }))}
          />
        </div>
      </div>

      {/* 1 ページ目で検索・タグの絞り込みをしていないときだけ、おすすめの棚を出す */}
      {data.q === "" && data.tag === "" && data.page === 0 && (
        <ReadingRecommendShelves
          kind={data.kind}
          isSensitive={data.isSensitive}
          ratings={listRatings}
          toPath={toPath}
        />
      )}

      <h2 className="flex flex-wrap items-baseline gap-x-2 font-bold text-base md:text-lg">
        {data.tag !== ""
          ? data.q === ""
            ? tl`#${data.tag} の${name}`
            : tl`#${data.tag} の「${query}」の${name}`
          : data.q === ""
            ? text(reading.allTitle)
            : tl`「${query}」の${name}`}
        <span className="font-normal text-muted-foreground text-xs">
          {tl`${countText}作品`}
        </span>
        {data.q !== "" && (
          <Link
            to={`${toPath(reading.path)}${toWorksIndexSearch({ tag: data.tag, sort: sortParam })}`}
            className="font-normal text-muted-foreground text-xs underline underline-offset-2"
          >
            {tl`検索をやめる`}
          </Link>
        )}
        {data.tag !== "" && (
          <Link
            to={`${toPath(reading.path)}${toWorksIndexSearch({ q: data.q, sort: sortParam })}`}
            className="font-normal text-muted-foreground text-xs underline underline-offset-2"
          >
            {tl`タグの絞り込みをやめる`}
          </Link>
        )}
      </h2>

      {works.length === 0 && !isViewerListLoading ? (
        <div className="flex justify-center rounded-xl border border-dashed px-4 py-10">
          <PictorChanHint lines={READING_EMPTY_HINTS} />
        </div>
      ) : (
        <ul
          className={cn(
            "grid grid-cols-1 gap-2.5 lg:grid-cols-2 lg:gap-3",
            isViewerListLoading && "opacity-60 transition-opacity",
          )}
        >
          {works.map((work, index) => (
            <li key={work.id} className="min-w-0">
              <ReadingWorkCard
                work={work}
                to={toPath(`/posts/${work.id}`)}
                userTo={toPath(`/users/${work.user?.id}`)}
                isPriority={index === 0 && data.page === 0}
              />
            </li>
          ))}
        </ul>
      )}

      <WorksIndexPagination
        page={data.page}
        lastPage={lastPage}
        toHref={toHref}
      />

      <div className="flex flex-wrap gap-x-5 gap-y-2 border-t pt-4 text-sm">
        <Link
          to={toPath(reading.otherLink.path)}
          className="flex items-center gap-1 font-medium hover:underline"
        >
          {text(reading.otherLink.label)}
          <ArrowRightIcon className="size-3.5" />
        </Link>
        <Link
          to={`${localePrefix}${worksPath}`}
          className="flex items-center gap-1 font-medium hover:underline"
        >
          {data.isSensitive ? tl`R18 の作品を見る` : tl`すべての作品を見る`}
          <ArrowRightIcon className="size-3.5" />
        </Link>
      </div>
    </div>
  )
}
