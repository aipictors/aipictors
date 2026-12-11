import { useR18Allowed } from "~/hooks/use-r18-allowed"
import { useLingui } from "@lingui/react/macro"
import { BookTextIcon, RotateCcwIcon } from "lucide-react"
import { useBoolean } from "usehooks-ts"
import { Button } from "~/components/ui/button"
import { Dialog, DialogTrigger } from "~/components/ui/dialog"
import { GenerationViewCard } from "~/routes/($lang).generation._index/components/generation-view-card"
import { PromptKeywordPicker } from "~/routes/($lang).generation._index/components/prompt-view/prompt-keyword-picker"
import { PromptTagTextarea } from "~/routes/($lang).generation._index/components/prompt-view/prompt-tag-textarea"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { getDefaultNegativePrompt } from "~/routes/($lang).generation._index/utils/get-default-negative-prompt"

export function GenerationNegativePromptView() {
  const context = useGenerationContext()
  const isR18Allowed = useR18Allowed()

  const { value, setTrue, setFalse } = useBoolean()

  const { t } = useLingui()

  const resetAction = (
    <Button
      size={"icon"}
      variant={"ghost"}
      title={t`ネガティブを初期値に戻す`}
      onClick={() => {
        context.updateNegativePrompt(
          getDefaultNegativePrompt(
            context.config.modelType,
            isR18Allowed,
          ),
        )
      }}
    >
      <RotateCcwIcon className="h-4 w-4" />
    </Button>
  )

  return (
    <Dialog
      open={value}
      onOpenChange={(isOpen) => {
        if (isOpen) return
        setFalse()
      }}
    >
      <GenerationViewCard
        title={t({
          message: "ネガティブプロンプト",
          context: "Negative Prompts",
        })}
        tooltip={t`生成したくないイラストを英単語で書いてください。初期値は高品質なイラストの生成に役立つ値が入力されています。`}
        action={
          <>
            {resetAction}
            <DialogTrigger asChild>
              <Button
                aria-label={t`ネガティブプロンプトの一覧`}
                size={"icon"}
                variant={"ghost"}
                onClick={setTrue}
              >
                <BookTextIcon />
              </Button>
            </DialogTrigger>
          </>
        }
      >
        <div className="relative flex h-full flex-col gap-y-2 pb-2 md:px-4 md:pb-4">
          <div className="h-full [&>div]:h-full">
            <PromptTagTextarea
              className="h-full min-h-32 resize-none font-mono md:min-h-16"
              placeholder={t`EasyNegativeなど`}
              value={context.config.negativePromptText}
              onValueChange={context.updateNegativePrompt}
              maxLength={20000}
            />
          </div>

          {/* モバイルは下部に大きめ導線も出す */}
          <DialogTrigger asChild>
            <Button
              onClick={setTrue}
              variant={"secondary"}
              size={"sm"}
              className="sticky bottom-0 w-full md:hidden"
            >
              {t`キーワードから選ぶ`}
            </Button>
          </DialogTrigger>

          {value && <PromptKeywordPicker type="negative" onClose={setFalse} />}
        </div>
      </GenerationViewCard>
    </Dialog>
  )
}
