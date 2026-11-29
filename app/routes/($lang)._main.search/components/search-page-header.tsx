import { useLingui } from "@lingui/react/macro"
import { ChevronRightIcon } from "lucide-react"
import { useTranslation } from "~/hooks/use-translation"
import { Link } from "~/lib/app/locale-router"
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
  const t = useTranslation()
  const { t: tl } = useLingui()
  const { data, navigateToSearch, pagePrefix } = props

  return (
    <div className="mb-4">
      <div>
        <h1 className="break-words font-black text-xl leading-tight md:text-2xl">
          {data.searchQuery
            ? `#${data.searchQuery}`
            : data.isSensitiveMode
              ? tl`R18 作品検索`
              : tl({ message: `作品検索`, context: "Search" })}
        </h1>
        <p className="mt-1 text-muted-foreground text-sm">
          {data.searchQuery
            ? t(
                data.mode === "text"
                  ? `タイトル・説明に「${data.searchQuery}」を含む作品 ${
                      data.worksCount >= TEXT_SEARCH_COUNT_LIMIT
                        ? `${TEXT_SEARCH_COUNT_LIMIT.toLocaleString()}件以上`
                        : `${data.worksCount.toLocaleString()}件`
                    }`
                  : `タグ「${data.searchQuery}」の作品 ${data.worksCount.toLocaleString()}件`,
                `${data.worksCount.toLocaleString()} works`,
              )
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
