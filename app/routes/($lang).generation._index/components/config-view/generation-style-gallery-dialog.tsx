import { useLingui } from "@lingui/react/macro"
import { PaletteIcon } from "lucide-react"
import { Link } from "~/lib/app/locale-router"
import { lazy, Suspense, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Button } from "~/components/ui/button"
import { useApplyStyle } from "~/routes/($lang).generation._index/hooks/use-apply-style"

const StyleGalleryView = lazy(() =>
  import("~/components/style-gallery/style-gallery-view").then((module) => ({
    default: module.StyleGalleryView,
  })),
)

/**
 * 生成画面の中でスタイル見本を開き、タップしたスタイルのモデルとプロンプトを入れる
 */
export function GenerationStyleGalleryButton() {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)
  const applyStyle = useApplyStyle()

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full gap-1.5 whitespace-nowrap"
        onClick={() => setIsOpen(true)}
      >
        <PaletteIcon className="size-4" />
        {t`スタイル見本から選ぶ`}
      </Button>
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
