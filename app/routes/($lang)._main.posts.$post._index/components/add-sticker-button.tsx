import { Button } from "~/components/ui/button"
import { PlusIcon } from "lucide-react"
import { lazy, Suspense, useState } from "react"

/**
 * スタンプを作る画面（画像の切り抜き・アニメーション画像の変換など 約 100KB）は、「＋」を押したときに読む
 */
const AddStickerDialog = lazy(() =>
  import(
    "~/routes/($lang)._main.posts.$post._index/components/add-sticker-dialog"
  ).then((module) => ({ default: module.AddStickerDialog })),
)

type Props = {
  onAddedSicker?: () => void
}

/**
 * スタンプ追加ボタン。
 * 作成画面の JS は押したときに読む。スタンプの一覧を開いた時点で読むと、古いチャンクが無いときなどの
 * 読み込み失敗でページごと読み込み直されて、作品ダイアログが閉じてしまっていた
 */
export function AddStickerButton(props: Props) {
  const [isRequested, setIsRequested] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <div className="border-2 border-transparent p-1">
        <Button
          type="button"
          className="size-24"
          size={"icon"}
          variant={"secondary"}
          onClick={() => {
            setIsRequested(true)
            setIsOpen(true)
          }}
        >
          <PlusIcon />
        </Button>
      </div>
      {isRequested && (
        <Suspense fallback={null}>
          <AddStickerDialog
            open={isOpen}
            onOpenChange={setIsOpen}
            onAddedSicker={props.onAddedSicker}
          />
        </Suspense>
      )}
    </>
  )
}
