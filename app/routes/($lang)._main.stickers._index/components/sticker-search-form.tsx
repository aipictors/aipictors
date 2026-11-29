import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { SearchIcon } from "lucide-react"
import { useState } from "react"

type Props = {
  text?: string
}

/** 検索する語（日本語のまま）と、表示する文 */
const QUICK_SEARCH_TERMS = [
  { query: "ありがとう", label: msg`ありがとう` },
  { query: "嬉しい", label: msg`嬉しい` },
  { query: "すごい", label: msg`すごい` },
  { query: "かわいい", label: msg`かわいい` },
  { query: "いいね", label: msg({ message: `いいね`, context: "Nice" }) },
  { query: "お疲れ様", label: msg`お疲れ様` },
]

/**
 * 検索フォーム
 */
export function StickerSearchForm(props: Props) {
  const { t: tl, i18n } = useLingui()
  const [searchTerm, setSearchTerm] = useState(props.text || "")

  const navigate = useNavigate()

  return (
    <section className="flex w-full flex-col gap-2.5">
      <form
        role="search"
        className="flex w-full gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (searchTerm.trim()) {
            navigate(
              `/stickers/search/${encodeURIComponent(searchTerm.trim())}`,
            )
          }
        }}
      >
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3.5 size-4 text-muted-foreground" />
          <Input
            type="search"
            aria-label={tl`スタンプを検索`}
            value={searchTerm}
            onChange={(event) => {
              setSearchTerm(event.target.value)
            }}
            placeholder={tl`スタンプを検索`}
            className="h-10 rounded-full pl-10"
          />
        </div>
        <Button type="submit" className="h-10 shrink-0 rounded-full px-5">
          {tl`検索`}
        </Button>
      </form>
      <div className="-mx-2 flex gap-1.5 overflow-x-auto px-2 pb-1 [scrollbar-width:none]">
        {QUICK_SEARCH_TERMS.map((term) => (
          <Link
            key={term.query}
            to={`/stickers/search/${encodeURIComponent(term.query)}`}
            className="shrink-0 rounded-full bg-muted px-3 py-1.5 text-xs transition-colors hover:bg-muted/70"
          >
            {i18n._(term.label)}
          </Link>
        ))}
      </div>
    </section>
  )
}
