import { useLingui } from "@lingui/react/macro"
import {
  CheckIcon,
  HistoryIcon,
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "~/components/ui/button"
import {
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "~/components/ui/dialog"
import { useLocale } from "~/hooks/use-locale"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { translatePromptKeywordLabel } from "~/lib/prompt-keyword-labels"
import { cn } from "~/lib/utils"
import { usePromptKeywordSelection } from "~/routes/($lang).generation._index/hooks/use-prompt-keyword-selection"
import { useRecentPromptKeywords } from "~/routes/($lang).generation._index/hooks/use-recent-prompt-keywords"
import {
  NEGATIVE_KEYWORD_CATEGORIES,
  NEGATIVE_KEYWORD_PRESETS,
  PROMPT_KEYWORD_CATEGORIES,
  PROMPT_KEYWORD_PRESETS,
  type PromptKeyword,
} from "~/routes/($lang).generation._index/utils/prompt-keyword-catalog"
import {
  hasPromptTags,
  matchesKeywordQuery,
  matchesPromptKeyword,
  normalizePromptPart,
  promptPartSet,
  splitKeywordTags,
} from "~/routes/($lang).generation._index/utils/prompt-keyword-text"

type Props = {
  type: "prompt" | "negative"
  onClose(): void
}

/** サーバーのキーワードのうち、日替わりや LoRA のように中身が変わるのでそのまま出すカテゴリ */
const SERVER_CATEGORY_NAMES = {
  prompt: ["お題", "二次創作"],
  negative: ["汎用", "手の崩れ予防"],
} as const

/** 選択中の色（サイトの主ボタンと同じ青） */
const SELECTED_CLASS =
  "border-[#0077d9] bg-[#0077d9] text-white dark:border-[#0b74c9] dark:bg-[#0b74c9]"

const PRESETS_TAB = "presets"
const RECENT_TAB = "recent"

type PickerItem = {
  key: string
  label: string
  sub?: string
  selected: boolean
  onToggle(): void
}

type PickerSection = {
  id: string
  label: string
  note?: string
  items: PickerItem[]
}

/**
 * 「キーワードから選ぶ」の中身。押すとすぐプロンプトに入り、もう一度押すと外れる
 */
export function PromptKeywordPicker(props: Props) {
  const { t, i18n } = useLingui()
  const locale = useLocale()
  const isJapanese = locale === DEFAULT_LOCALE
  const isNegative = props.type === "negative"
  const selection = usePromptKeywordSelection(props.type)
  const recent = useRecentPromptKeywords(props.type)
  const searchRef = useRef<HTMLInputElement>(null)
  const trayRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState("")
  const [activeTab, setActiveTab] = useState(PRESETS_TAB)

  // タブや検索語を変えたら、前のスクロール位置のままにせず一覧の先頭から見せる
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 })
  }, [activeTab, query])

  const categories = isNegative
    ? NEGATIVE_KEYWORD_CATEGORIES
    : PROMPT_KEYWORD_CATEGORIES
  const presets = isNegative ? NEGATIVE_KEYWORD_PRESETS : PROMPT_KEYWORD_PRESETS

  const parts = useMemo(() => promptPartSet(selection.text), [selection.text])

  /** タグ（比べやすい形） → キーワード */
  const keywordByTag = useMemo(() => {
    const map = new Map<string, PromptKeyword>()
    for (const category of categories) {
      for (const keyword of category.keywords) {
        const key = normalizePromptPart(keyword[0])
        if (!map.has(key)) map.set(key, keyword)
      }
    }
    return map
  }, [categories])

  const labelOf = (keyword: PromptKeyword) =>
    isJapanese ? keyword[1] : keyword[0]

  const toKeywordItem = (keyword: PromptKeyword): PickerItem => {
    const tags = splitKeywordTags(keyword[0])
    const selected = hasPromptTags(parts, tags)
    return {
      key: keyword[0],
      label: labelOf(keyword),
      sub: isJapanese ? keyword[0] : undefined,
      selected,
      onToggle: () => {
        if (!selected) recent.push(keyword[0])
        selection.toggleTags(tags)
      },
    }
  }

  const serverNames: readonly string[] = SERVER_CATEGORY_NAMES[props.type]
  const serverCategories = selection.categories.filter((category) =>
    serverNames.includes(category.name),
  )

  const serverSections: PickerSection[] = (() => {
    const toItems = (category: (typeof serverCategories)[number]) =>
      category.prompts.map(
        (prompt): PickerItem => ({
          key: `server-${prompt.id}`,
          label: translatePromptKeywordLabel(
            i18n,
            locale,
            prompt.name,
            prompt.words,
          ),
          selected: selection.selectedIds.includes(prompt.id),
          onToggle: () => selection.onSelect(prompt.id),
        }),
      )
    if (isNegative) {
      const items = serverCategories.flatMap(toItems)
      if (items.length === 0) return []
      return [
        {
          id: "server-embeddings",
          label: t`ネガティブ埋め込み`,
          note: t`対応するモデルでだけ効きます（EasyNegative は SD1.5、negativeXL_D は SDXL など）`,
          items,
        },
      ]
    }
    return serverCategories.map((category) => ({
      id: `server-${category.id}`,
      label: translatePromptKeywordLabel(i18n, locale, category.name),
      note:
        category.name === "お題"
          ? t`毎日のお題のキーワードです`
          : t`キャラクターによっては対応するモデルや LoRA が要ります`,
      items: toItems(category),
    }))
  })()

  const catalogSections: PickerSection[] = categories.map((category) => ({
    id: category.id,
    label: i18n._(category.label),
    items: category.keywords.map(toKeywordItem),
  }))

  const recentItems = recent.recent
    .map((tag) => keywordByTag.get(normalizePromptPart(tag)))
    .filter((keyword): keyword is PromptKeyword => keyword !== undefined)
    .map(toKeywordItem)

  /** いまプロンプトに入っているキーワード（入っている順） */
  const trayItems: PickerItem[] = (() => {
    const items: PickerItem[] = []
    const seen = new Set<string>()
    for (const raw of selection.text.split(/[,\n]/)) {
      const key = normalizePromptPart(raw)
      const keyword = keywordByTag.get(key)
      if (keyword === undefined || seen.has(key)) continue
      seen.add(key)
      items.push({
        key: `tray-${key}`,
        label: isJapanese ? keyword[1] : keyword[0],
        selected: true,
        onToggle: () => selection.removeTags([raw.trim()]),
      })
    }
    for (const section of serverSections) {
      for (const item of section.items) {
        if (item.selected) items.push({ ...item, key: `tray-${item.key}` })
      }
    }
    return items
  })()

  const trayCount = trayItems.length

  // 足したキーワードはトレイの後ろに並ぶので、スマホの横スクロールでも見えるよう端まで送る
  const previousTrayCount = useRef(trayCount)
  useEffect(() => {
    if (trayCount > previousTrayCount.current) {
      const tray = trayRef.current
      tray?.scrollTo({ left: tray.scrollWidth, top: tray.scrollHeight })
    }
    previousTrayCount.current = trayCount
  }, [trayCount])

  const trimmedQuery = query.trim()
  const isSearching = trimmedQuery.length !== 0

  const searchSections: PickerSection[] = isSearching
    ? [
        ...serverSections.map((section) => ({
          ...section,
          note: undefined,
          items: section.items.filter((item) =>
            matchesKeywordQuery([item.label], trimmedQuery),
          ),
        })),
        ...categories.map((category) => ({
          id: category.id,
          label: i18n._(category.label),
          items: category.keywords
            .filter((keyword) => matchesPromptKeyword(keyword, trimmedQuery))
            .map(toKeywordItem),
        })),
      ].filter((section) => section.items.length !== 0)
    : []

  const matchedPresets = presets.filter((preset) =>
    isSearching
      ? matchesKeywordQuery(
          [
            i18n._(preset.label),
            ...preset.tags,
            ...preset.tags.flatMap((tag) => {
              const keyword = keywordByTag.get(normalizePromptPart(tag))
              return keyword ? [keyword[1], keyword[2]] : []
            }),
          ],
          trimmedQuery,
        )
      : true,
  )

  /** 検索して見つからない英語は、そのままタグとして入れられる */
  const rawTag =
    isSearching &&
    /^[\x20-\x7e]{1,60}$/.test(trimmedQuery) &&
    !keywordByTag.has(normalizePromptPart(trimmedQuery))
      ? trimmedQuery
      : null

  const tabs: { id: string; label: string; count: number }[] = [
    { id: PRESETS_TAB, label: t`おすすめセット`, count: 0 },
    ...(recentItems.length !== 0
      ? [{ id: RECENT_TAB, label: t`最近使った`, count: 0 }]
      : []),
    ...[...serverSections, ...catalogSections].map((section) => ({
      id: section.id,
      label: section.label,
      count: section.items.filter((item) => item.selected).length,
    })),
  ]

  const currentTab = tabs.some((tab) => tab.id === activeTab)
    ? activeTab
    : PRESETS_TAB

  const activeSection = [...serverSections, ...catalogSections].find(
    (section) => section.id === currentTab,
  )

  const renderPresets = (list: typeof presets) => (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((preset) => {
        const tags = preset.tags.flatMap(splitKeywordTags)
        const missing = tags.filter(
          (tag) => !parts.has(normalizePromptPart(tag)),
        ).length
        const isAll = missing === 0
        const total = tags.length
        const tagLabels = tags.map((tag) => {
          const keyword = keywordByTag.get(normalizePromptPart(tag))
          return keyword ? labelOf(keyword) : tag
        })
        return (
          <button
            type="button"
            key={preset.id}
            aria-pressed={isAll}
            onClick={() => selection.toggleTags(tags)}
            className={cn(
              "flex min-h-16 w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors",
              isAll
                ? "border-[#0077d9] bg-[#0077d9]/10 dark:border-[#0b74c9]"
                : "bg-background hover:bg-accent",
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full",
                isAll ? SELECTED_CLASS : "bg-muted text-muted-foreground",
              )}
            >
              {isAll ? (
                <CheckIcon className="size-3.5" />
              ) : (
                <PlusIcon className="size-3.5" />
              )}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-medium text-sm">
                  {i18n._(preset.label)}
                </span>
                <span className="shrink-0 text-muted-foreground text-xs">
                  {isAll
                    ? t`入っています`
                    : missing === total
                      ? t`${total}個を入れる`
                      : t`あと${missing}個`}
                </span>
              </span>
              <span className="line-clamp-2 text-muted-foreground text-xs">
                {tagLabels.join(isJapanese ? "・" : ", ")}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )

  const renderItems = (items: PickerItem[]) => (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => (
        <button
          type="button"
          key={item.key}
          aria-pressed={item.selected}
          onClick={item.onToggle}
          className={cn(
            "flex min-h-10 w-full min-w-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left transition-colors",
            item.selected ? SELECTED_CLASS : "bg-background hover:bg-accent",
          )}
        >
          {item.selected ? (
            <CheckIcon className="size-3.5 shrink-0" />
          ) : (
            <PlusIcon className="size-3.5 shrink-0 text-muted-foreground" />
          )}
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="line-clamp-2 break-words text-sm">
              {item.label}
            </span>
            {item.sub !== undefined && (
              <span
                className={cn(
                  "truncate text-[11px]",
                  item.selected ? "text-white/80" : "text-muted-foreground",
                )}
              >
                {item.sub}
              </span>
            )}
          </span>
        </button>
      ))}
    </div>
  )

  const renderSectionHeading = (label: string, note?: string) => (
    <div className="mb-2 flex flex-col gap-0.5">
      <h3 className="font-medium text-sm">{label}</h3>
      {note !== undefined && (
        <p className="text-muted-foreground text-xs">{note}</p>
      )}
    </div>
  )

  const renderBody = () => {
    if (isSearching) {
      if (searchSections.length === 0 && matchedPresets.length === 0) {
        return (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-muted-foreground text-sm">
              {t`「${trimmedQuery}」に合うキーワードはありません`}
            </p>
            {rawTag !== null && (
              <Button
                variant="secondary"
                onClick={() => {
                  selection.addTags([rawTag])
                  recent.push(rawTag)
                  setQuery("")
                }}
              >
                <PlusIcon className="size-4" />
                {t`「${rawTag}」をそのまま入れる`}
              </Button>
            )}
          </div>
        )
      }
      return (
        <div className="flex flex-col gap-5">
          {matchedPresets.length !== 0 && (
            <section>
              {renderSectionHeading(t`おすすめセット`)}
              {renderPresets(matchedPresets)}
            </section>
          )}
          {searchSections.map((section) => (
            <section key={section.id}>
              {renderSectionHeading(section.label)}
              {renderItems(section.items)}
            </section>
          ))}
          {rawTag !== null && (
            <div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  selection.addTags([rawTag])
                  recent.push(rawTag)
                  setQuery("")
                }}
              >
                <PlusIcon className="size-4" />
                {t`「${rawTag}」をそのまま入れる`}
              </Button>
            </div>
          )}
        </div>
      )
    }
    if (currentTab === PRESETS_TAB) {
      return (
        <section>
          {renderSectionHeading(
            t`おすすめセット`,
            t`よく一緒に使うキーワードをまとめて入れます。もう一度押すと外れます`,
          )}
          {renderPresets(presets)}
        </section>
      )
    }
    if (currentTab === RECENT_TAB) {
      return (
        <section>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="font-medium text-sm">{t`最近使った`}</h3>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-muted-foreground text-xs"
              onClick={() => {
                recent.clear()
                setActiveTab(PRESETS_TAB)
              }}
            >
              {t`履歴を消す`}
            </Button>
          </div>
          {renderItems(recentItems)}
        </section>
      )
    }
    if (activeSection === undefined) return null
    return (
      <section>
        {renderSectionHeading(activeSection.label, activeSection.note)}
        {activeSection.items.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t`いまはありません`}</p>
        ) : (
          renderItems(activeSection.items)
        )}
      </section>
    )
  }

  const tabIcon = (id: string) => {
    if (id === PRESETS_TAB) return <SparklesIcon className="size-3.5" />
    if (id === RECENT_TAB) return <HistoryIcon className="size-3.5" />
    return null
  }

  return (
    <DialogContent
      onOpenAutoFocus={(event) => {
        // スマホで開いたときにキーボードが出ないよう、PC だけ検索欄にフォーカスする
        event.preventDefault()
        if (window.matchMedia("(min-width: 768px)").matches) {
          searchRef.current?.focus()
        }
      }}
      className={cn(
        "flex flex-col gap-0 overflow-hidden p-0",
        "max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:h-[88dvh] max-sm:max-h-[88dvh] max-sm:w-full max-sm:max-w-none max-sm:translate-x-0 max-sm:rounded-t-2xl max-sm:border-x-0 max-sm:border-b-0",
        "max-sm:data-[state=closed]:zoom-out-100 max-sm:data-[state=closed]:slide-out-to-left-0 max-sm:data-[state=closed]:slide-out-to-top-[0%] max-sm:data-[state=open]:zoom-in-100 max-sm:data-[state=open]:slide-in-from-left-0 max-sm:data-[state=open]:slide-in-from-top-[10%]",
        "sm:h-[min(760px,calc(100dvh-4rem))] sm:max-w-3xl lg:max-w-5xl",
      )}
    >
      <div className="flex flex-col gap-3 border-b px-4 pt-4 pb-3 sm:px-5">
        <div className="pr-10">
          <DialogTitle className="text-base">
            {isNegative
              ? t`ネガティブのキーワードから選ぶ`
              : t({ message: "キーワードから選ぶ", context: "Pick keywords" })}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {t`押すと入り、もう一度押すと外れます`}
          </DialogDescription>
        </div>
        <div className="relative">
          <SearchIcon className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-muted-foreground" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t`日本語・英語で探す`}
            aria-label={t`キーワードを探す`}
            enterKeyHint="search"
            className="flex h-10 w-full rounded-md border border-input bg-background pr-10 pl-9 text-base placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:text-sm [&::-webkit-search-cancel-button]:hidden"
          />
          {query.length !== 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery("")
                searchRef.current?.focus()
              }}
              aria-label={t`検索をクリア`}
              className="-translate-y-1/2 absolute top-1/2 right-1 flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent"
            >
              <XIcon className="size-4" />
            </button>
          )}
        </div>
      </div>

      <div className="border-b px-4 py-2 sm:px-5">
        {trayItems.length === 0 ? (
          <p className="py-1.5 text-muted-foreground text-xs">
            {t`選んだキーワードはここに並び、× で外せます`}
          </p>
        ) : (
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-muted-foreground text-xs">
              {t`選択中 ${trayCount}`}
            </span>
            <div
              ref={trayRef}
              className="-my-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-1 sm:max-h-[4.75rem] sm:flex-wrap sm:overflow-y-auto"
            >
              {trayItems.map(({ key, label, onToggle }) => (
                <span
                  key={key}
                  className="inline-flex h-8 max-w-[14rem] shrink-0 items-center gap-0.5 rounded-full bg-secondary pr-0.5 pl-3 text-secondary-foreground text-xs"
                >
                  <span className="truncate">{label}</span>
                  <button
                    type="button"
                    onClick={onToggle}
                    aria-label={t`「${label}」を外す`}
                    className="flex size-7 shrink-0 items-center justify-center rounded-full hover:bg-background/70"
                  >
                    <XIcon className="size-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {!isSearching && (
          <nav
            aria-label={t`カテゴリ`}
            className="flex shrink-0 gap-1.5 overflow-x-auto border-b px-4 py-2 md:w-48 md:flex-col md:gap-0.5 md:overflow-y-auto md:border-r md:border-b-0 md:px-2 md:py-3"
          >
            {tabs.map((tab) => (
              <button
                type="button"
                key={tab.id}
                aria-current={tab.id === currentTab ? "true" : undefined}
                onClick={(event) => {
                  setActiveTab(tab.id)
                  event.currentTarget.scrollIntoView({
                    block: "nearest",
                    inline: "nearest",
                    behavior: "smooth",
                  })
                }}
                className={cn(
                  "flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-sm transition-colors md:w-full md:rounded-md md:border-0",
                  tab.id === currentTab
                    ? "border-primary bg-primary text-primary-foreground md:bg-accent md:font-medium md:text-accent-foreground"
                    : "bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                {tabIcon(tab.id)}
                <span className="md:flex-1 md:truncate md:text-left">
                  {tab.label}
                </span>
                {tab.count !== 0 && (
                  <span
                    className={cn(
                      "min-w-5 rounded-full px-1.5 text-center text-[11px] leading-5",
                      tab.id === currentTab
                        ? "bg-primary-foreground/20 md:bg-[#0077d9] md:text-white"
                        : "bg-[#0077d9]/15 text-[#0068c0] dark:text-[#5fb1f5]",
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        )}
        <div
          ref={bodyRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5"
        >
          {renderBody()}
        </div>
      </div>

      <div className="border-t px-4 py-3 sm:px-5">
        <Button className="h-11 w-full" onClick={props.onClose}>
          {t`完了`}
        </Button>
      </div>
    </DialogContent>
  )
}
