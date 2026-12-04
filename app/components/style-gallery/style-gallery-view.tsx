import { useLingui } from "@lingui/react/macro"
import { SearchIcon } from "lucide-react"
import { useMemo, useState } from "react"
import { Input } from "~/components/ui/input"
import { Link } from "~/lib/app/locale-router"
import { STYLE_GALLERY_IMAGES } from "~/lib/style-presets/style-gallery-images"
import {
  STYLE_CATEGORIES,
  STYLE_GALLERY_MODELS,
  STYLE_PRESETS,
  type StyleCategory,
  type StyleGalleryModel,
  type StylePreset,
  styleImageUrl,
} from "~/lib/style-presets/style-presets"
import { useStyleText } from "~/components/style-gallery/use-style-text"
import { cn } from "~/lib/utils"

type Props = {
  /** 独立ページ: タイルは個別ページへのリンク / 生成画面: タイルを押すとスタイルを反映 */
  mode: "page" | "picker"
  defaultModelId?: StyleGalleryModel["id"]
  onPick?: (style: StylePreset, model: StyleGalleryModel) => void
}

/** 見本画像のあるモデルだけ */
export const availableGalleryModels = () =>
  STYLE_GALLERY_MODELS.filter(
    (model) => (STYLE_GALLERY_IMAGES[model.id]?.length ?? 0) > 0,
  )

/**
 * スタイル見本のタイル一覧（モデル切替・系統の絞り込み・検索・並び替え）
 */
export function StyleGalleryView(props: Props) {
  const { t, i18n } = useLingui()
  const text = useStyleText()
  const models = availableGalleryModels()
  const [modelId, setModelId] = useState<StyleGalleryModel["id"]>(
    models.find((model) => model.id === props.defaultModelId)?.id ??
      models[0]?.id ??
      "illust",
  )
  const [category, setCategory] = useState<StyleCategory | "all">("all")
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<"library" | "kana">("library")

  const model = STYLE_GALLERY_MODELS.find((item) => item.id === modelId)
  const available = new Set(STYLE_GALLERY_IMAGES[modelId] ?? [])

  const items = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    const filtered = STYLE_PRESETS.filter((style) => {
      if (!available.has(style.slug)) return false
      if (category !== "all" && style.category !== category) return false
      if (keyword === "") return true
      return [style.ja, style.en, style.descJa, style.descEn, style.tags]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    })
    if (sort === "kana") {
      const locale = i18n.locale.startsWith("ja") ? "ja" : "en"
      return [...filtered].sort((a, b) =>
        (locale === "ja" ? a.ja : a.en).localeCompare(
          locale === "ja" ? b.ja : b.en,
          locale,
        ),
      )
    }
    return filtered
  }, [query, category, sort, modelId, i18n.locale])

  if (!model) return null

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div
          className="flex gap-1 rounded-lg border bg-muted/40 p-1"
          role="tablist"
        >
          {models.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === modelId}
              onClick={() => setModelId(item.id)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                item.id === modelId
                  ? "bg-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {text.isJa ? item.ja : item.en}
            </button>
          ))}
        </div>
        <div className="relative min-w-40 flex-1 sm:max-w-xs">
          <SearchIcon className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t`スタイルを検索`}
            aria-label={t`スタイルを検索`}
            className="pl-8"
          />
        </div>
        <select
          value={sort}
          onChange={(event) =>
            setSort(event.target.value as "library" | "kana")
          }
          aria-label={t`並び順`}
          className="h-9 rounded-md border bg-background px-2 text-sm"
        >
          <option value="library">{t`おすすめ順`}</option>
          <option value="kana">{t`名前順`}</option>
        </select>
        <span className="ml-auto text-muted-foreground text-sm">
          {t`${items.length} 件`}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {[
          { id: "all" as const, label: t`すべて` },
          ...STYLE_CATEGORIES.map((item) => ({
            id: item.id,
            label: text.isJa ? item.ja : item.en,
          })),
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCategory(item.id)}
            aria-pressed={category === item.id}
            className={cn(
              "rounded-full border px-3 py-1 text-xs transition-colors",
              category === item.id
                ? "border-foreground bg-foreground text-background"
                : "hover:bg-muted",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <ul
        className={cn(
          "grid gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
          // ダイアログ（picker）はスマホでも 3 列にして、一度に多く見比べられるようにする
          props.mode === "picker"
            ? "grid-cols-3 gap-2 sm:gap-3"
            : "grid-cols-2",
        )}
      >
        {items.map((style, index) => {
          const body = (
            <>
              <span className="block aspect-[2/3] overflow-hidden rounded-lg bg-muted">
                <img
                  src={styleImageUrl(model.id, style.slug)}
                  alt={t`${text.name(style)}スタイルの見本`}
                  width={512}
                  height={748}
                  loading={index < 8 ? "eager" : "lazy"}
                  decoding="async"
                  className="size-full object-cover transition-transform group-hover:scale-[1.03]"
                  draggable={false}
                />
              </span>
              <span className="mt-1.5 block truncate font-medium text-sm">
                {text.name(style)}
              </span>
              <span className="block truncate text-muted-foreground text-xs">
                {text.subName(style)}
              </span>
            </>
          )
          return (
            <li key={style.slug}>
              {props.mode === "page" ? (
                <Link
                  to={`/style-gallery/${style.slug}?model=${model.id}`}
                  className="group block"
                >
                  {body}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => props.onPick?.(style, model)}
                  className="group block w-full text-left"
                >
                  {body}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {items.length === 0 && (
        <p className="py-8 text-center text-muted-foreground text-sm">
          {t`見つかりませんでした`}
        </p>
      )}
    </div>
  )
}
