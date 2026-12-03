import { useLingui } from "@lingui/react/macro"
import { StampIcon } from "lucide-react"
import { cn } from "~/lib/utils"

type Props = {
  /** 入力欄（AutoResizeTextarea）。枠と背景はこの部品が持つので、入力欄側は枠なし・透明にする */
  children: React.ReactNode
  onStampClick: () => void
  onStampPointerEnter?: () => void
  disabled?: boolean
  className?: string
}

/**
 * コメントの入力欄の枠。入力欄の中の右にスタンプボタンを置く（送信ボタンは枠の外の右に呼び出し側で置く）
 */
export function CommentFieldWithStamp(props: Props) {
  const { t } = useLingui()

  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 items-end rounded-2xl border border-border/70 bg-background transition-[border-color,box-shadow]",
        "focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10",
        props.disabled && "bg-muted/40",
        props.className,
      )}
    >
      <div className="min-w-0 flex-1">{props.children}</div>
      <button
        type="button"
        disabled={props.disabled}
        aria-label={t`スタンプを選ぶ`}
        title={t`スタンプ`}
        onClick={props.onStampClick}
        onPointerEnter={props.onStampPointerEnter}
        className="mr-1.5 mb-[5px] inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
      >
        <StampIcon className="size-5" />
      </button>
    </div>
  )
}

/** CommentFieldWithStamp の中に入れる入力欄の最小の高さ（枠込みで 44px = 送信ボタン h-11 とそろう） */
export const commentFieldTextareaMinHeight = "42px"

/** CommentFieldWithStamp の中に入れる入力欄のクラス（枠なし・透明） */
export const commentFieldTextareaClassName =
  "w-full resize-none rounded-none border-0 bg-transparent px-4 py-2.5 text-sm shadow-none placeholder:overflow-hidden placeholder:text-ellipsis placeholder:whitespace-nowrap focus-visible:ring-0 focus-visible:ring-offset-0"
