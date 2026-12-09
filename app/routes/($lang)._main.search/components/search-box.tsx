import { useQuery } from "@apollo/client/index"
import { Trans, useLingui } from "@lingui/react/macro"
import {
  ArrowUpLeftIcon,
  HashIcon,
  HistoryIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"
import { type FormEvent, useEffect, useId, useRef, useState } from "react"
import { useDebounceValue } from "usehooks-ts"
import { cn } from "~/lib/utils"
import {
  isListableTagName,
  SEARCH_TAGS_PAGE_SIZE,
  searchTagsQuery,
} from "~/routes/($lang)._main.search/components/search-tags-panel"
import { loadRecentSearches, saveRecentSearches } from "~/utils/recent-searches"
import { toResizedImageUrl } from "~/utils/resized-image-url"
import {
  isFeaturableSensitiveTag,
  isSuggestableSensitiveTag,
} from "~/utils/sensitive-tag-filter"

type Props = {
  value: string
  onValueChange: (value: string) => void
  /** 言葉を決めたとき（入力・候補・最近の検索・人気のタグ） */
  onSubmit: (text: string) => void
  popularTags: { name: string }[]
  isSensitiveMode: boolean
  /** 欄の右に並べるもの（全年齢 / R18 の切り替え） */
  trailing?: React.ReactNode
  /** ヘッダー用の低い欄（高さ 40px、「キャンセル」なし。外を押すか Esc で閉じる） */
  isCompact?: boolean
  /** 出したらすぐ入力できるようにする（スマホのヘッダーで検索を開いたとき） */
  autoFocus?: boolean
  placeholder?: string
}

/** 打つのを止めてから候補を取りに行くまで（打つたびに問い合わせない） */
const SUGGEST_DEBOUNCE_MS = 350

/**
 * アプリと同じ丸い検索欄。フォーカスすると、空のときは最近の検索と人気のタグ、
 * 打っている間は「〇〇で検索」と名前に言葉を含むタグの候補を出す。
 * 候補は「タグ」タブと同じ問い合わせ・同じ条件なので、タグタブを開いたときは取り直さない
 */
export function SearchBox(props: Props) {
  const { t: tl } = useLingui()
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const chipsRef = useRef<HTMLUListElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [recent, setRecent] = useState<string[]>([])
  // スペースで区切った言葉はチップにする（最後の言葉だけ入力欄で打つ）。すべての言葉を含む作品を探す（AND）
  const { chips, draft } = splitSearchChips(props.value)
  const setChipsAndDraft = (nextChips: string[], nextDraft: string) => {
    props.onValueChange(joinSearchChips(nextChips, nextDraft))
  }
  // 候補（タグ）は打っている最後の言葉で探す
  const text = draft.trim().replace(/^[#＃]+/, "")
  const fullText = [
    ...new Set([...chips, text].filter((word) => word !== "")),
  ].join(" ")
  const [debouncedText] = useDebounceValue(text, SUGGEST_DEBOUNCE_MS)

  // チップが増えたら、いちばん新しいチップが見えるように右端まで送る
  const chipsKey = chips.join(" ")
  useEffect(() => {
    const list = chipsRef.current
    if (list && chipsKey !== "") list.scrollLeft = list.scrollWidth
  }, [chipsKey])

  useEffect(() => {
    if (isOpen) setRecent(loadRecentSearches())
  }, [isOpen])

  // 外を押したら閉じる
  useEffect(() => {
    if (!isOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [isOpen])

  const { data, loading } = useQuery(searchTagsQuery, {
    skip: !isOpen || debouncedText === "",
    variables: {
      offset: 0,
      limit: SEARCH_TAGS_PAGE_SIZE,
      where: { search: debouncedText },
    },
  })

  const suggestions =
    text === "" || debouncedText !== text
      ? []
      : (data?.tags ?? [])
          .filter(
            (tag) =>
              isListableTagName(tag.name) &&
              (props.isSensitiveMode
                ? isFeaturableSensitiveTag(tag.name)
                : isSuggestableSensitiveTag(tag.name)),
          )
          // 完全一致・前方一致を先に、短い順（アプリと同じ）
          .map((tag) => ({
            tag,
            score: tag.name === text ? 0 : tag.name.startsWith(text) ? 1 : 2,
          }))
          .sort(
            (a, b) =>
              a.score - b.score || a.tag.name.length - b.tag.name.length,
          )
          .slice(0, 8)
          .map(({ tag }) => tag)

  const submit = (value: string) => {
    const normalized = value
      .trim()
      .replace(/^[#＃]+/, "")
      .replace(/[\s\u3000]+/g, " ")
    if (normalized === "") return
    setIsOpen(false)
    inputRef.current?.blur()
    props.onValueChange(normalized)
    props.onSubmit(normalized)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    submit(fullText)
  }

  /** 候補のタグを、打っている最後の言葉の代わりに入れて検索する */
  const submitWithTag = (tagName: string) =>
    submit([...chips, tagName].join(" "))

  const removeRecent = (value: string) => {
    const next = recent.filter((item) => item !== value)
    setRecent(next)
    saveRecentSearches(next)
  }

  const isSuggestLoading = loading || (text !== "" && debouncedText !== text)

  return (
    <div ref={rootRef} className="relative">
      <div className="flex items-center gap-2">
        <form
          onSubmit={handleSubmit}
          className={cn(
            "flex min-w-0 flex-1 items-center gap-2 rounded-full border-[1.5px] bg-muted pr-1 transition-colors",
            props.isCompact ? "h-10 pl-3.5" : "h-12 pl-4",
            // 候補が出ないとき（Tab で入ったときなど）も、入力中だと分かる枠を出す
            isOpen
              ? "border-[#0170C8]/60 bg-background"
              : "border-transparent focus-within:border-[#0170C8]/60 focus-within:bg-background",
          )}
        >
          <SearchIcon
            aria-hidden
            className={cn(
              "shrink-0",
              props.isCompact ? "size-4" : "size-5",
              isOpen
                ? "text-[#0170C8] dark:text-sky-400"
                : "text-muted-foreground",
            )}
          />
          {chips.length > 0 && (
            <ul
              ref={chipsRef}
              aria-label={tl`検索する言葉（すべて含む）`}
              className="flex max-w-[60%] shrink-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]"
            >
              {chips.map((chip, index) => (
                <li key={chip} className="shrink-0">
                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5 rounded-full bg-[#0170C8]/10 pr-0.5 pl-2.5 font-semibold text-[#0170C8] dark:text-sky-300",
                      props.isCompact ? "h-7 text-xs" : "h-8 text-sm",
                    )}
                  >
                    {chip}
                    <button
                      type="button"
                      aria-label={tl`「${chip}」を外す`}
                      onClick={() => {
                        setChipsAndDraft(
                          chips.filter((_, i) => i !== index),
                          draft,
                        )
                        inputRef.current?.focus()
                      }}
                      className="flex size-6 items-center justify-center rounded-full hover:bg-[#0170C8]/15"
                    >
                      <XIcon className="size-3.5" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={draft}
            onChange={(event) => {
              setChipsAndDraft(chips, event.target.value)
              setIsOpen(true)
            }}
            onFocus={() => setIsOpen(true)}
            // biome-ignore lint/a11y/noAutofocus: スマホのヘッダーで検索を開いたときだけ（押したらすぐ打てるように）
            autoFocus={props.autoFocus}
            onKeyDown={(event) => {
              // 空の欄で Backspace を押すと、最後のチップを入力欄に戻して直せる
              if (
                event.key === "Backspace" &&
                draft === "" &&
                chips.length > 0 &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault()
                setChipsAndDraft(chips.slice(0, -1), chips.at(-1) ?? "")
                return
              }
              if (event.key === "Escape") {
                setIsOpen(false)
                inputRef.current?.blur()
              }
            }}
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={listId}
            aria-label={tl`検索する言葉`}
            placeholder={
              chips.length > 0
                ? tl`言葉を足す`
                : (props.placeholder ?? tl`タグ・キーワード・ユーザーを検索`)
            }
            // 16px（iOS Safari がフォーカスで拡大しない大きさ）
            className={cn(
              "h-full min-w-16 flex-1 bg-transparent font-semibold text-base outline-hidden placeholder:font-normal placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden",
              props.isCompact && "md:text-sm",
            )}
          />
          {props.value !== "" && (
            <button
              type="button"
              aria-label={tl`入力を消す`}
              onClick={() => {
                props.onValueChange("")
                setIsOpen(true)
                inputRef.current?.focus()
              }}
              className={cn(
                "flex shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground",
                props.isCompact ? "size-8" : "size-10",
              )}
            >
              <XIcon className={props.isCompact ? "size-4" : "size-5"} />
            </button>
          )}
        </form>
        {isOpen && props.isCompact ? null : isOpen ? (
          <button
            type="button"
            onClick={() => {
              setIsOpen(false)
              inputRef.current?.blur()
            }}
            className="h-10 shrink-0 px-2 font-semibold text-[#0170C8] text-sm dark:text-sky-400"
          >
            {tl`キャンセル`}
          </button>
        ) : (
          props.trailing
        )}
      </div>

      {isOpen && (
        <div
          id={listId}
          className="absolute inset-x-0 top-full z-40 mt-2 max-h-[min(70vh,560px)] overflow-y-auto overscroll-contain rounded-2xl border bg-popover pb-2 text-popover-foreground shadow-xl"
        >
          <div
            className={cn(
              "h-0.5 w-full overflow-hidden",
              isSuggestLoading && "bg-[#0170C8]/20",
            )}
          >
            {isSuggestLoading && (
              <div className="h-full w-1/3 animate-[aip-indeterminate_1s_ease-in-out_infinite] bg-[#0170C8]" />
            )}
          </div>
          {fullText === "" ? (
            <>
              {recent.length > 0 && (
                <section className="pt-2">
                  <div className="flex items-center justify-between pr-2 pl-4">
                    <h2 className="font-bold text-sm">{tl`最近の検索`}</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setRecent([])
                        saveRecentSearches([])
                      }}
                      className="h-10 px-2 font-semibold text-[#0170C8] text-xs dark:text-sky-400"
                    >
                      {tl`すべて消す`}
                    </button>
                  </div>
                  <ul>
                    {recent.slice(0, 10).map((item) => (
                      <li key={item} className="flex items-center">
                        <button
                          type="button"
                          onClick={() => submit(item)}
                          className="flex h-11 min-w-0 flex-1 items-center gap-3 px-4 text-left text-[15px] hover:bg-muted"
                        >
                          <HistoryIcon className="size-4 shrink-0 text-muted-foreground" />
                          <span className="truncate">{item}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={tl`「${item}」を消す`}
                          onClick={() => removeRecent(item)}
                          className="flex size-11 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground"
                        >
                          <XIcon className="size-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {props.popularTags.length > 0 && (
                <section className="px-4 pt-3 pb-2">
                  <h2 className="mb-2.5 font-bold text-sm">{tl`人気のタグ`}</h2>
                  <div className="flex flex-wrap gap-2">
                    {props.popularTags.slice(0, 16).map((tag) => (
                      <button
                        key={tag.name}
                        type="button"
                        onClick={() => submit(tag.name)}
                        className="inline-flex h-10 items-center rounded-full border bg-background px-4 font-medium text-sm transition-colors hover:border-foreground/40"
                      >
                        <span className="mr-0.5 text-muted-foreground">#</span>
                        {tag.name}
                      </button>
                    ))}
                  </div>
                </section>
              )}
              {recent.length === 0 && props.popularTags.length === 0 && (
                <p className="px-4 py-8 text-center text-muted-foreground text-sm">
                  {tl`タグやキーワードで作品・ユーザーを探せます`}
                </p>
              )}
            </>
          ) : (
            <ul className="pt-1">
              <li>
                <button
                  type="button"
                  onClick={() => submit(fullText)}
                  className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left hover:bg-muted"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#0170C8]/10 text-[#0170C8] dark:text-sky-400">
                    <SearchIcon className="size-5" />
                  </span>
                  {fullText.includes(" ") ? (
                    <span className="min-w-0 text-[15px]">
                      <span className="flex flex-wrap items-center gap-1">
                        {fullText.split(" ").map((word, index) => (
                          <span
                            key={word}
                            className="inline-flex items-center gap-1"
                          >
                            {index > 0 && (
                              <span className="font-bold text-[11px] text-muted-foreground">
                                {tl`かつ`}
                              </span>
                            )}
                            <span className="rounded-full bg-[#0170C8]/10 px-2 py-0.5 font-extrabold text-[#0170C8] text-sm dark:text-sky-300">
                              {word}
                            </span>
                          </span>
                        ))}
                      </span>
                      <span className="mt-0.5 block text-muted-foreground text-xs">
                        {tl`すべての言葉を含む作品を検索`}
                      </span>
                    </span>
                  ) : (
                    <span className="min-w-0 truncate text-[15px]">
                      <Trans>
                        <span className="font-extrabold">「{fullText}」</span>{" "}
                        で検索
                      </Trans>
                    </span>
                  )}
                </button>
              </li>
              {chips.length === 0 && (
                <li className="px-4 pb-1 text-muted-foreground text-xs">
                  {tl`スペースで区切ると、すべての言葉を含む作品を探せます`}
                </li>
              )}
              {suggestions.map((tag) => {
                // 全年齢の検索では、最初の作品が全年齢のときだけ画像を出す（タグタブと同じ）
                const thumbnailUrl =
                  tag.firstWork &&
                  (props.isSensitiveMode || tag.firstWork.rating === "G")
                    ? tag.firstWork.smallThumbnailImageURL
                    : null
                return (
                  <li key={tag.id} className="flex items-center">
                    <button
                      type="button"
                      onClick={() => submitWithTag(tag.name)}
                      className="flex h-14 min-w-0 flex-1 items-center gap-3 px-4 text-left hover:bg-muted"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-linear-to-br from-[#0170C8] via-[#6D5DF6] to-[#FF5C8A] text-white">
                        {thumbnailUrl ? (
                          <img
                            src={toResizedImageUrl(thumbnailUrl, 120)}
                            alt=""
                            loading="lazy"
                            className="size-full object-cover"
                          />
                        ) : (
                          <HashIcon className="size-5" />
                        )}
                      </span>
                      <HighlightedName name={tag.name} query={text} />
                    </button>
                    <button
                      type="button"
                      aria-label={tl`「${tag.name}」を入力欄に入れる`}
                      onClick={() => {
                        // タグをチップにして、続けて言葉を足せるようにする
                        setChipsAndDraft([...chips, tag.name], "")
                        inputRef.current?.focus()
                      }}
                      className="flex size-12 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground"
                    >
                      <ArrowUpLeftIcon className="size-4" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

/** 打った言葉の部分を太字・色付きにする */
function HighlightedName(props: { name: string; query: string }) {
  const index = props.name.toLowerCase().indexOf(props.query.toLowerCase())
  if (index < 0) {
    return <span className="min-w-0 truncate text-[15px]">{props.name}</span>
  }
  return (
    <span className="min-w-0 truncate text-[15px]">
      {props.name.slice(0, index)}
      <span className="font-black text-[#0170C8] dark:text-sky-400">
        {props.name.slice(index, index + props.query.length)}
      </span>
      {props.name.slice(index + props.query.length)}
    </span>
  )
}

/**
 * 検索欄の値（スペース区切りの 1 つの文字列）→ チップ（決まった言葉）と打っている最後の言葉。
 * 最後がスペースなら全部チップで、打っている言葉は空
 */
export function splitSearchChips(value: string) {
  const words = value.split(/[\s\u3000]+/)
  const hasTrailingSpace = /[\s\u3000]$/.test(value)
  const draft = hasTrailingSpace ? "" : (words.pop() ?? "")
  // 同じ言葉は 1 つにする（キーと AND の条件が重ならないように）
  return { chips: [...new Set(words.filter((word) => word !== ""))], draft }
}

/** チップと打っている言葉 → 検索欄の値（チップがあれば後ろにスペースを付けてチップのまま残す） */
export function joinSearchChips(chips: string[], draft: string) {
  return chips.length > 0 ? `${chips.join(" ")} ${draft}` : draft
}
