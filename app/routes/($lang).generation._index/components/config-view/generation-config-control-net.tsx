import { ChevronDownIcon } from "lucide-react"
import { useState } from "react"
import { CropImageField } from "~/components/crop-image-field"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { useTranslation } from "~/hooks/use-translation"
import { cn } from "~/lib/utils"
import {
  ControlNetMethodDetail,
  ControlNetMethodGrid,
  ControlNetMethodThumbnail,
} from "~/routes/($lang).generation._index/components/config-view/controlnet-method-picker"
import { GenerationConfigControlNetDialogContents } from "~/routes/($lang).generation._index/components/config-view/generation-config-control-net-dialog-contents"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { parseGenerationSize } from "~/routes/($lang).generation._index/types/generation-size"
import {
  type ControlNetMethod,
  controlNetModuleWithoutPreprocess,
  findControlNetDisplay,
  listControlNetMethods,
} from "~/routes/($lang).generation._index/utils/controlnet-methods"
import { getBase64FromImageUrl } from "~/utils/get-base64-from-image-url"

/**
 * 画像が変わったことが分かる短いキー（全部は比べない）
 */
const toImageKey = (image: string | null) => {
  if (!image) return "empty"
  // PNG の末尾はどの画像も同じなので、真ん中あたりを使う
  const middle = Math.floor(image.length / 2)
  return `image-${image.length}-${image.slice(middle, middle + 24)}`
}

/**
 * ControlNet設定
 */
export function GenerationConfigControlNet() {
  const context = useGenerationContext()

  const t = useTranslation()

  const size = parseGenerationSize(context.config.sizeType)

  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const [module, setModule] = useState("")

  const [model, setModel] = useState("")

  const [weight, setWeight] = useState(1)

  const [isGuideOpen, setIsGuideOpen] = useState(false)

  const [guideMethod, setGuideMethod] = useState<ControlNetMethod | null>(null)

  const methods = listControlNetMethods(context.config.modelType)

  const display = findControlNetDisplay(
    context.config.controlNetModule,
    context.config.controlNetModel,
  )

  const hasImage =
    context.config.controlNetImageBase64 !== null &&
    context.config.controlNetImageBase64 !== ""

  const openDialog = () => {
    const current = context.config.controlNetModule
    const isPicked =
      current !== null && methods.some((method) => method.module === current)
    setModule(isPicked ? current : "")
    setModel(isPicked ? (context.config.controlNetModel ?? "") : "")
    setWeight(context.config.controlNetWeight ?? 1)
    setIsDialogOpen(true)
  }

  /**
   * クロップ完了
   * @param croppedImage クロップした画像
   */
  const onCrop = async (croppedImage: string) => {
    const base64 = await getBase64FromImageUrl(croppedImage)
    context.changeControlNetImageBase64(base64)
    // 3D で作った画像から差し替えたときは、手法を選び直してもらう
    if (context.config.controlNetModule === controlNetModuleWithoutPreprocess) {
      context.changeControlNetModuleAndModelAndWeight(null, null, null)
    }
    openDialog()
  }

  /**
   * 画像削除
   */
  const onDeleteImage = () => {
    context.changeControlNetModuleAndModelAndImage(null, null, null, null, null)
  }

  /**
   * 決定
   */
  const onSubmitControlNet = () => {
    if (model === "" && module === "") {
      return
    }
    context.changeControlNetModuleAndModelAndWeight(model, module, weight)
  }

  return (
    <div className="flex flex-col gap-y-2">
      <div className="flex items-center justify-between gap-x-2">
        <span className="text-nowrap font-bold text-sm">
          {t(
            "ControlNet（輪郭/ポーズなどで誘導）",
            "ControlNet (guided by edges/pose)",
          )}
        </span>
        <button
          type="button"
          aria-expanded={isGuideOpen}
          onClick={() => setIsGuideOpen((value) => !value)}
          className="flex shrink-0 items-center gap-0.5 text-muted-foreground text-xs hover:text-foreground"
        >
          {t("見本", "Examples")}
          <ChevronDownIcon
            className={cn(
              "size-3 transition-transform",
              isGuideOpen && "rotate-180",
            )}
          />
        </button>
      </div>

      {isGuideOpen && (
        <div className="flex flex-col gap-2 rounded-md border bg-muted/30 p-2">
          <ControlNetMethodGrid
            methods={methods}
            selectedModule={guideMethod?.module ?? ""}
            onSelect={setGuideMethod}
            isCompact
          />
          {guideMethod !== null ? (
            <ControlNetMethodDetail method={guideMethod} />
          ) : (
            <p className="text-muted-foreground text-xs">
              {t(
                "サムネを押すと「参考画像 → 抽出 → 生成結果」の見本が出ます。画像を入れたあとで手法を選びます。",
                "Tap a thumbnail to see reference → extracted → result. Pick a method after adding an image.",
              )}
            </p>
          )}
        </div>
      )}

      {/* 保存から戻した画像（IndexedDB から後で読み込む）や 3D で作り直した画像も見えるように、画像が変わったら作り直して初期表示に渡す */}
      <CropImageField
        key={toImageKey(context.config.controlNetImageBase64)}
        defaultCroppedImage={context.config.controlNetImageBase64 ?? ""}
        isHidePreviewImage={!hasImage}
        cropWidth={size.width}
        cropHeight={size.height}
        onDeleteImage={onDeleteImage}
        onCrop={onCrop}
      />

      {hasImage && display !== null && (
        <div className="flex items-center gap-2 rounded-md border p-1.5">
          {display.method !== null && (
            <ControlNetMethodThumbnail
              method={display.method}
              className="size-10 shrink-0 rounded bg-black"
            />
          )}
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-bold text-sm">
              {t(display.label, display.labelEn)}
            </span>
            {context.config.controlNetWeight !== null && (
              <span className="text-muted-foreground text-xs">
                {t("強さ", "Weight")} {context.config.controlNetWeight}
              </span>
            )}
          </div>
          {!display.is3d && (
            <Button size="sm" variant="ghost" onClick={openDialog}>
              {t("変更", "Change")}
            </Button>
          )}
        </div>
      )}

      {hasImage && display === null && (
        <Button
          onClick={openDialog}
          size={"sm"}
          className="w-full"
          variant={"secondary"}
        >
          {t("ControlNetの手法を選ぶ", "Choose ControlNet method")}
        </Button>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {t("ControlNetの手法を選ぶ", "Choose ControlNet method")}
            </DialogTitle>
            <DialogDescription>
              {t(
                "参考画像のどこをまねるかを選びます。",
                "Choose what to copy from the reference image.",
              )}
            </DialogDescription>
          </DialogHeader>
          <GenerationConfigControlNetDialogContents
            module={module}
            weight={weight}
            modelType={context.config.modelType}
            setModule={setModule}
            setModel={setModel}
            setWeight={setWeight}
          />
          <DialogFooter>
            <Button
              variant={"secondary"}
              onClick={() => setIsDialogOpen(false)}
            >
              {t("キャンセル", "Cancel")}
            </Button>
            <Button
              onClick={() => {
                onSubmitControlNet()
                setIsDialogOpen(false)
              }}
              disabled={module === ""}
              className="mb-4 md:mb-0"
            >
              {t("決定", "Apply")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
