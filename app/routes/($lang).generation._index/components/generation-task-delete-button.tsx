import { Loader2Icon } from "lucide-react"
import { useContentText } from "~/hooks/use-content-text"
import { cn } from "~/lib/utils"
import { GenerationTaskDeleteConfirmDialog } from "~/routes/($lang).generation._index/components/generation-task-delete-confirm-dialog"

type Props = {
  onDelete(): void
  isDeletedLoading: boolean
}

/**
 * 画像生成の削除ボタン
 */
export function GenerationTaskDeleteButton(props: Props) {
  const _t = useContentText()

  return (
    <button
      disabled={props.isDeletedLoading}
      type={"button"}
      onClick={() => {}}
      className={cn(
        "absolute top-2 right-2 rounded-full opacity-80 transition-all hover:opacity-40",
      )}
    >
      <div className="flex rounded-lg bg-white px-1 py-1">
        {props.isDeletedLoading ? (
          <Loader2Icon color="black" className={"animate-spin"} />
        ) : (
          <GenerationTaskDeleteConfirmDialog onDelete={props.onDelete} />
        )}
      </div>
    </button>
  )
}
