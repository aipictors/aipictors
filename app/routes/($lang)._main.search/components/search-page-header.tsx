import { useLingui } from "@lingui/react/macro"
import { ChevronRightIcon } from "lucide-react"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { TEXT_SEARCH_COUNT_LIMIT } from "~/lib/work-text-search-constants"
import type { SearchLoaderData } from "~/routes/($lang)._main.search/search-loader.server"
import type { SearchFilterChange } from "~/routes/($lang)._main.search/utils/search-filters"

/**
 * 検索の見出し、件数、関連タグ
 */
export function SearchPageHeader(props: {
  data: SearchLoaderData
  navigateToSearch: (tagName?: string | null, next?: SearchFilterChange) => void
  pagePrefix: string
}) {
  const { t: tl, i18n } = useLingui()
  const { data, navigateToSearch, pagePrefix } = props
  const searchQuery = data.searchQuery
  const isOverLimit = data.mode === "text" && data.isTextWorksCountAtLeast
  // 日本語は上限を超えたら「上限の数件以上」、英語はいつも件数そのもの
  const worksCountText =
    isOverLimit && i18n.locale === DEFAULT_LOCALE
      ? Math.min(data.worksCount, TEXT_SEARCH_COUNT_LIMIT).toLocaleString()
      : data.worksCount.toLocaleString()

  return (
    <div className="mb-4">
      <div>
        <h1 className="break-words font-black text-xl leading-tight md:text-2xl">
          {data.searchQuery
            ? `#${data.searchQuery}`
            : data.isSensitiveMode
              ? tl`R18 作品検索`
              : tl({ message: "作品検索", context: "Search" })}
        </h1>
        <p className="mt-1 text-muted-foreground text-sm">
          {data.searchQuery
            ? data.mode === "text"
              ? isOverLimit
                ? tl`タイトル・説明に「${searchQuery}」を含む作品 ${worksCountText}件以上`
                : tl`タイトル・説明に「${searchQuery}」を含む作品 ${worksCountText}件`
              : tl`タグ「${searchQuery}」の作品 ${worksCountText}件`
            : tl`キーワードを入力するか、人気のタグから選んでください`}
        </p>
        {data.searchQuery && (
          <Link
            to={`${pagePrefix}/tags/${encodeURIComponent(data.searchQuery)}`}
            className="mt-3 inline-flex h-10 items-center gap-1 rounded-full border px-4 font-semibold text-sm transition-colors hover:bg-muted"
          >
            {tl`#${data.searchQuery} のタグページを見る`}
            <ChevronRightIcon className="size-4" />
          </Link>
        )}
      </div>
      {data.relatedTags.length > 0 && (
        <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {data.relatedTags.map((tagName) => (
            <button
              key={tagName}
              type="button"
              onClick={() => navigateToSearch(tagName)}
              className="inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-full border bg-background px-4 text-muted-foreground text-sm transition-colors hover:border-foreground/40 hover:text-foreground"
            >
              #{tagName}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
