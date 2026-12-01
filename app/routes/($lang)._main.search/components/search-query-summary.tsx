import { useLingui } from "@lingui/react/macro"
import { PencilIcon, SearchIcon, XIcon } from "lucide-react"
import { type FormEvent, useEffect, useState } from "react"

type Props = {
  /** 今の検索語 */
  query: string
  /** 言葉を変えて探し直す（絞り込み・並べ替えはそのまま） */
  onSubmit: (text: string) => void
  /** 言葉を外して探すの入口に戻る */
  onClear: () => void
  /** 絞り込みを使っている数（0 なら出さない） */
  activeFilterCount: number
  /** 右に並べるもの（全年齢 / R18 の切り替え） */
  trailing?: React.ReactNode
}

/**
 * 検索語があるときのページ内の小さい表示（検索語＋絞り込み）。
 * 検索欄はヘッダーの 1 つだけにして（タグの候補・最近の検索もそこで出す）、ここは今の言葉と絞り込みを見せる。
 * 「言葉を変える」を押したときだけ、絞り込み・並べ替えを残したまま言葉を変えられる欄にする
 */
export function SearchQuerySummary(props: Props) {
  const { t } = useLingui()
  const [isEditing, setIsEditing] = useState(false)
  const [text, setText] = useState(props.query)
  const words = [
    ...new Set(props.query.split(/[\s\u3000]+/).filter((w) => w !== "")),
  ]

  useEffect(() => {
    setText(props.query)
    setIsEditing(false)
  }, [props.query])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalized = text.trim().replace(/^[#＃]+/, "")
    if (normalized === "") {
      props.onClear()
      return
    }
    if (normalized === props.query) {
      setIsEditing(false)
      return
    }
    props.onSubmit(normalized)
  }

  const cancel = () => {
    setText(props.query)
    setIsEditing(false)
  }

  return (
    <div className="flex items-center gap-2">
      {isEditing ? (
        <form
          onSubmit={handleSubmit}
          className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-[#0170C8]/60 bg-background pr-1 pl-3.5 md:max-w-md"
        >
          <SearchIcon
            aria-hidden
            className="size-4 shrink-0 text-[#0170C8] dark:text-sky-400"
          />
          <input
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            // biome-ignore lint/a11y/noAutofocus: 「言葉を変える」を押したときだけ出す欄なので、すぐ打てるようにする
            autoFocus
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") cancel()
            }}
            aria-label={t`絞り込みを残したまま探し直す`}
            // 16px（iOS Safari がフォーカスで拡大しない大きさ）
            className="h-full min-w-0 flex-1 bg-transparent font-semibold text-base outline-hidden md:text-sm [&::-webkit-search-cancel-button]:hidden"
          />
          <button
            type="button"
            onClick={cancel}
            className="h-8 shrink-0 px-2 font-semibold text-[#0170C8] text-xs dark:text-sky-400"
          >
            {t`やめる`}
          </button>
        </form>
      ) : (
        <div className="flex h-10 min-w-0 items-center gap-1.5 rounded-full border bg-background pr-1 pl-3.5 text-sm">
          <SearchIcon
            aria-hidden
            className="size-4 shrink-0 text-muted-foreground"
          />
          {words.length > 1 ? (
            // 複数の言葉はすべて含む作品（AND）。言葉ごとにチップにして、1 つずつ外せるようにする
            <ul
              aria-label={t`すべて含む言葉`}
              className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]"
            >
              {words.map((word, index) => (
                <li key={word} className="flex shrink-0 items-center gap-1">
                  {index > 0 && (
                    <span className="font-bold text-[11px] text-muted-foreground">
                      {t`かつ`}
                    </span>
                  )}
                  <span className="inline-flex h-7 items-center gap-0.5 rounded-full bg-[#0170C8]/10 pr-0.5 pl-2.5 font-semibold text-[#0170C8] text-xs dark:text-sky-300">
                    {word}
                    <button
                      type="button"
                      aria-label={t`「${word}」を外して探す`}
                      onClick={() =>
                        props.onSubmit(
                          words.filter((w) => w !== word).join(" "),
                        )
                      }
                      className="flex size-6 items-center justify-center rounded-full hover:bg-[#0170C8]/15"
                    >
                      <XIcon className="size-3.5" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <span className="min-w-0 truncate font-semibold">
              {props.query}
            </span>
          )}
          {props.activeFilterCount > 0 && (
            <span className="shrink-0 rounded-full bg-[#0170C8]/10 px-2 py-0.5 font-semibold text-[#0170C8] text-xs dark:text-sky-400">
              {t`絞り込み ${props.activeFilterCount}`}
            </span>
          )}
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            aria-label={t`絞り込みを残したまま言葉を変える`}
            className="flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-muted-foreground text-xs hover:bg-muted hover:text-foreground"
          >
            <PencilIcon className="size-3.5" />
            <span className="hidden sm:inline">{t`言葉を変える`}</span>
          </button>
          <button
            type="button"
            aria-label={t`検索語を外す`}
            onClick={props.onClear}
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <XIcon className="size-4" />
          </button>
        </div>
      )}
      {props.trailing}
    </div>
  )
}
