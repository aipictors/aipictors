import { useLingui } from "@lingui/react/macro"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog"
import { GENERATION_COIN_COST } from "~/routes/($lang)._main.plus._index/utils/plan-specs"

/**
 * 「画像から生成」に「服を変えて、顔はそのまま」のような指示を書いて送ろうとしたときに、
 * その指示が通る AI 画像修正を案内する
 */
export function AiImageEditSuggestionDialog(props: {
  open: boolean
  onEdit: () => void
  onProceed: () => void
  onClose: () => void
}) {
  const { t } = useLingui()

  return (
    <AlertDialog
      open={props.open}
      onOpenChange={(open) => !open && props.onClose()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t`この指示には「AI画像修正」が向いています`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t`「画像から生成」は選んだモデルの絵柄で描き直すので、顔や服も変わり、言葉の指示どおりにならないことがあります。元の画像を残して直すなら、AI画像修正を使ってください（どちらも${GENERATION_COIN_COST.nanoBanana}コイン）。`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel onClick={props.onProceed}>
            {t`このまま生成`}
          </AlertDialogCancel>
          <AlertDialogAction onClick={props.onEdit}>
            {t`AI画像修正で直す`}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
