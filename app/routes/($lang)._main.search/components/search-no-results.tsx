import { useLingui } from "@lingui/react/macro"
import { SearchIcon, WandSparklesIcon, XIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Link } from "~/lib/app/locale-router"
import type { SearchLoaderData } from "~/routes/($lang)._main.search/search-loader.server"
import {
  countActiveFilters,
  normalizeTagQuery,
  type SearchFilterChange,
} from "~/routes/($lang)._main.search/utils/search-filters"

/**
 * 作品が 0 件のときの案内。行き止まりにせず、その場で次の探し方を選べるようにする
 * （絞り込みの解除・もう一方の探し方・言葉の入れ直し・人気のタグ・その言葉で生成）
 */
export function SearchNoResults(props: {
  data: SearchLoaderData
  navigateToSearch: (tagName?: string | null, next?: SearchFilterChange) => void
  pagePrefix: string
}) {
  const { t } = useLingui()
  const { data, navigateToSearch, pagePrefix } = props
  const query = data.searchQuery ?? ""
  const [text, setText] = useState(query)
  const activeFilterCount = countActiveFilters(data)
  const otherMode =
    data.mode === "tag"
      ? (data.textWorksCount ?? 0) > 0
        ? { mode: "text" as const, count: data.textWorksCount ?? 0 }
        : null
      : data.tagWorksCount > 0
        ? { mode: "tag" as const, count: data.tagWorksCount }
        : null

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalized = normalizeTagQuery(text)
    if (normalized === null) return
    navigateToSearch(normalized)
  }

  return (
    <section
      aria-labelledby="search-no-results-title"
      className="rounded-2xl border bg-muted/20 px-4 py-8 md:px-8 md:py-10"
    >
      <h2
        id="search-no-results-title"
        className="text-center font-bold text-base md:text-lg"
      >
        {t`「${query}」の作品は見つかりませんでした`}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-center text-muted-foreground text-sm leading-relaxed">
        {t`言葉を短くする・ひらがなやカタカナに変える・別の言い方にすると見つかることがあります。`}
      </p>

      {(activeFilterCount > 0 || otherMode) && (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {activeFilterCount > 0 && (
            <Button
              type="button"
              variant="default"
              className="h-11 rounded-full px-5"
              onClick={() =>
                navigateToSearch(data.searchQuery, {
                  rating: data.isSensitiveMode ? "R18" : "G",
                  style: "all",
                  prompt: "all",
                  userId: null,
                  mode: null,
                })
              }
            >
              <XIcon className="size-4" />
              {t`絞り込みを解除して探す`}
            </Button>
          )}
          {otherMode && (
            <Button
              type="button"
              variant="secondary"
              className="h-11 rounded-full px-5"
              onClick={() =>
                navigateToSearch(data.searchQuery, { mode: otherMode.mode })
              }
            >
              {otherMode.mode === "text"
                ? t`タイトル・説明から探す（${otherMode.count.toLocaleString()}件）`
                : t`タグ「${query}」で探す（${otherMode.count.toLocaleString()}件）`}
            </Button>
          )}
        </div>
      )}

      {/* その場で言葉を入れ直せる（上の検索欄まで戻らなくてよい） */}
      <form
        role="search"
        onSubmit={onSubmit}
        className="mx-auto mt-5 flex max-w-md gap-2"
      >
        <Input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-label={t`別の言葉で検索`}
          placeholder={t`別の言葉で検索`}
          enterKeyHint="search"
          className="h-11 min-w-0 flex-1 rounded-full bg-background px-4"
        />
        <Button
          type="submit"
          className="h-11 shrink-0 rounded-full px-4"
          disabled={normalizeTagQuery(text) === null}
        >
          <SearchIcon className="size-4" />
          {t`検索`}
        </Button>
      </form>

      {data.popularTags.length > 0 && (
        <div className="mt-6">
          <h3 className="text-center font-semibold text-muted-foreground text-sm">
            {t`人気のタグから探す`}
          </h3>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {data.popularTags.slice(0, 12).map((tag) => (
              <li key={tag.name}>
                <Link
                  to={`${pagePrefix}/tags/${encodeURIComponent(tag.name)}`}
                  className="inline-flex h-11 items-center rounded-full border bg-background px-4 font-medium text-sm transition-colors hover:border-foreground/40"
                >
                  #{tag.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!data.isSensitiveMode && query && (
        <div className="mt-6 flex justify-center">
          <Button asChild variant="outline" className="h-11 rounded-full px-5">
            <Link to={`/generation?prompts=${encodeURIComponent(query)}`}>
              <WandSparklesIcon className="size-4" />
              {t`「${query}」で画像を生成する`}
            </Link>
          </Button>
        </div>
      )}
    </section>
  )
}
