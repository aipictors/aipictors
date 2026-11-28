import { Rotate3dIcon } from "lucide-react"
import { lazy, Suspense, useState } from "react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { useTranslation } from "~/hooks/use-translation"
import { cn } from "~/lib/utils"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { parseGenerationSize } from "~/routes/($lang).generation._index/types/generation-size"
import {
  controlNetModuleWithoutPreprocess,
  findControlNet3dModelName,
} from "~/routes/($lang).generation._index/utils/controlnet-methods"
import { replaceCameraAngleTags } from "~/routes/($lang).generation._index/utils/scene-3d-prompt"
import type { Scene3dState } from "~/routes/($lang).generation._index/utils/scene-3d-state"

const Scene3dEditor = lazy(
  () =>
    import(
      "~/routes/($lang).generation._index/components/scene-3d/scene-3d-editor"
    ),
)

/** 閉じても、同じページにいるあいだは続きから作れるように */
let savedState: Scene3dState | null = null

type Props = {
  isControlNetAvailable: boolean
  /** ポーズ・奥行きの画像を ControlNet に入れる前（画像から生成を外し、ControlNet の欄を開く） */
  onBeforeApplyControlNet: () => void
  className?: string
}

/**
 * 「3D で構図」ボタン。人形を置いてカメラのアングルを決め、ポーズ・奥行きの画像か、アングルの言葉を生成に使う
 */
export function Scene3dButton(props: Props) {
  const t = useTranslation()

  const context = useGenerationContext()

  const [isOpen, setIsOpen] = useState(false)

  const size = parseGenerationSize(context.config.sizeType)

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={cn(
          "flex items-center gap-1 text-muted-foreground text-xs hover:text-foreground",
          props.className,
        )}
      >
        <Rotate3dIcon className="size-3.5" />
        {t("3Dで構図", "3D composer")}
      </button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-h-[96vh] max-w-4xl overflow-y-auto p-4 sm:p-5">
          <DialogHeader>
            <DialogTitle>
              {t("3Dでアングル・配置を決める", "Set angle and layout in 3D")}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {t(
                "人形を置いてポーズを付け、カメラを回して構図を決めます。",
                "Place and pose figures, then orbit the camera to frame the shot.",
              )}
            </DialogDescription>
          </DialogHeader>
          {isOpen && (
            <Suspense
              fallback={
                <div className="h-64 animate-pulse rounded-lg bg-muted" />
              }
            >
              <Scene3dEditor
                initialState={savedState}
                width={size.width}
                height={size.height}
                isControlNetAvailable={props.isControlNetAvailable}
                onCancel={() => setIsOpen(false)}
                onApply={(result) => {
                  savedState = result.state
                  if (
                    result.imageDataUrl !== null &&
                    result.output !== "angle"
                  ) {
                    props.onBeforeApplyControlNet()
                    context.changeControlNetModuleAndModelAndImage(
                      findControlNet3dModelName(
                        result.output,
                        context.config.modelType,
                      ),
                      controlNetModuleWithoutPreprocess,
                      result.imageDataUrl,
                      null,
                      result.weight,
                    )
                  }
                  if (result.angleTags !== null) {
                    context.updatePrompt(
                      replaceCameraAngleTags(
                        context.config.promptText,
                        result.angleTags,
                      ),
                    )
                  }
                  setIsOpen(false)
                  toast(
                    result.output === "angle"
                      ? t(
                          "アングルの言葉をプロンプトに足しました",
                          "Added angle words to the prompt",
                        )
                      : t(
                          "3D の構図を ControlNet に設定しました",
                          "Set the 3D layout as ControlNet",
                        ),
                  )
                }}
              />
            </Suspense>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
