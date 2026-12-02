import { useLingui } from "@lingui/react/macro"
import { ChevronRightIcon, PaletteIcon } from "lucide-react"
import { Link } from "~/lib/app/locale-router"
import { lazy, Suspense, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { STYLE_GALLERY_IMAGES } from "~/lib/style-presets/style-gallery-images"
import {
  STYLE_GALLERY_MODELS,
  STYLE_PRESET_MAP,
  styleImageUrl,
} from "~/lib/style-presets/style-presets"
import { useStyleText } from "~/components/style-gallery/use-style-text"
import { useApplyStyle } from "~/routes/($lang).generation._index/hooks/use-apply-style"

const StyleGalleryView = lazy(() =>
  import("~/components/style-gallery/style-gallery-view").then((module) => ({
    default: module.StyleGalleryView,
  })),
)

const STRIP_MODEL_ID = "illust"

/** 違いが分かりやすい代表的なスタイル（見本画像のあるものだけ並ぶ） */
const STRIP_SLUGS = [
  "chibi",
  "watercolor",
  "thick-paint-anime",
  "retro-80s-anime",
  "gekiga",
  "cyberpunk",
  "magical-girl",
  "oil-painting",
  "pixel-art",
  "ukiyo-e",
  "pop-art",
  "3dcg",
]

/**
 * 生成画面の中でスタイル見本を開き、タップしたスタイルのモデルとプロンプトを入れる
 */
export function GenerationStyleStrip() {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)
  const applyStyle = useApplyStyle()
  const styleText = useStyleText()
  const model = STYLE_GALLERY_MODELS.find((item) => item.id === STRIP_MODEL_ID)
  const available = new Set(STYLE_GALLERY_IMAGES[STRIP_MODEL_ID] ?? [])
  const styles = STRIP_SLUGS.filter((slug) => available.has(slug))
    .map((slug) => STYLE_PRESET_MAP[slug])
    .filter((style) => style !== undefined)

  return (
    <>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-muted-foreground text-xs">
            {t`スタイル見本から選ぶ`}
          </span>
          <button
            type="button"
            className="flex items-center gap-0.5 text-muted-foreground text-xs hover:text-foreground"
            onClick={() => setIsOpen(true)}
          >
            {t`もっと見る`}
            <ChevronRightIcon className="size-3.5" />
          </button>
        </div>
        <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1">
          {model &&
            styles.map((style) => (
              <button
                key={style.slug}
                type="button"
                onClick={() => applyStyle(style, model)}
                title={styleText.desc(style)}
                className="w-[68px] shrink-0 snap-start space-y-1 text-center"
              >
                <img
                  src={styleImageUrl(model.id, style.slug)}
                  alt=""
                  loading="lazy"
                  draggable={false}
                  className="aspect-square w-full rounded-lg border bg-muted object-cover transition-colors hover:border-foreground/50"
                />
                <span className="block truncate text-[11px] leading-4">
                  {styleText.name(style)}
                </span>
              </button>
            ))}
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="w-[68px] shrink-0 snap-start space-y-1 text-center text-muted-foreground hover:text-foreground"
          >
            <span className="flex aspect-square w-full items-center justify-center rounded-lg border border-dashed">
              <PaletteIcon className="size-5" />
            </span>
            <span className="block text-[11px] leading-4">{t`もっと見る`}</span>
          </button>
        </div>
      </div>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-h-[90vh] max-w-5xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t`スタイル見本`}</DialogTitle>
            <DialogDescription>
              {t`選んだスタイルのモデルとプロンプトを入れます。今のプロンプトは消えません。`}{" "}
              <Link
                to="/style-gallery"
                className="underline"
                target="_blank"
                rel="noreferrer"
              >
                {t`ギャラリーのページを開く`}
              </Link>
            </DialogDescription>
          </DialogHeader>
          {isOpen && (
            <Suspense fallback={null}>
              <StyleGalleryView
                mode="picker"
                onPick={(style, model) => {
                  applyStyle(style, model)
                  setIsOpen(false)
                }}
              />
            </Suspense>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
