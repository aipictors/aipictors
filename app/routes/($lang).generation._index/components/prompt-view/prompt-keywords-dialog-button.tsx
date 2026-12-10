import { useBoolean } from "usehooks-ts"
import { Dialog, DialogTrigger } from "~/components/ui/dialog"
import { PromptKeywordPicker } from "~/routes/($lang).generation._index/components/prompt-view/prompt-keyword-picker"

type Props = {
  type: "prompt" | "negative"
  /**
   * ダイアログを開くボタン
   */
  children: React.ReactNode
}

/**
 * キーワード一覧からプロンプトを選ぶダイアログ（ボタンは呼び出し側で渡す）
 */
export function PromptKeywordsDialogButton(props: Props) {
  const { value, setValue, setFalse } = useBoolean()

  return (
    <Dialog open={value} onOpenChange={setValue}>
      <DialogTrigger asChild>{props.children}</DialogTrigger>
      {value && <PromptKeywordPicker type={props.type} onClose={setFalse} />}
    </Dialog>
  )
}
