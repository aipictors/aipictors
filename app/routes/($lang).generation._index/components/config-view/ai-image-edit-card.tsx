import { useLingui } from "@lingui/react/macro"
import { WandSparklesIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "~/components/ui/button"
import { GENERATION_COIN_COST } from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import { GeminiImageModificationDialog } from "~/routes/($lang).generation._index/components/submission-view/gemini-image-modification-dialog"
import { isImageEditInstruction } from "~/routes/($lang).generation._index/utils/ai-image-edit-suggestion"
import { trackGrowthEvent } from "~/utils/track-growth-event"

/**
 * 「画像から生成」の画像の下に出す、AI 画像修正への入口。
 * 「画像から生成」はモデルの絵柄で描き直すので顔や服も変わる。元の画像を残して言葉で直したい人が、
 * 違いに気づかないまま使って解約していた（AI 画像修正は生成したあとの画像からしか開けなかった）
 */
export function AiImageEditCard(props: {
  imageBase64: string
  promptText: string
  /** いまのモデルがイラスト向きか（写真を入れるとイラストになる） */
  isIllustrationModel: boolean
}) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="space-y-2 rounded-lg border bg-muted/40 p-3 text-sm">
      <p className="text-muted-foreground text-xs leading-5">
        {t`「画像から生成」は、選んだモデルの絵柄で描き直します。顔や服も変わることがあります。`}
        {props.isIllustrationModel &&
          t`いまのモデルはイラスト向きなので、写真を入れるとイラストになります。`}
      </p>
      <p className="font-medium">
        {t`元の画像を残して、服や背景だけ変えたいときは`}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-auto min-h-9 w-full gap-1.5 whitespace-normal py-1.5"
        onClick={() => {
          trackGrowthEvent("ai_image_edit_open", "i2i_panel")
          setIsOpen(true)
        }}
      >
        <WandSparklesIcon className="size-4 shrink-0" />
        {t`言葉で直す（AI画像修正・${GENERATION_COIN_COST.nanoBanana}コイン）`}
      </Button>
      {isOpen && (
        <GeminiImageModificationDialog
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          imageUrl={props.imageBase64}
          initialInstruction={
            isImageEditInstruction(props.promptText) ? props.promptText : ""
          }
        />
      )}
    </div>
  )
}
