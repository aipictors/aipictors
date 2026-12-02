import { useLingui } from "@lingui/react/macro"
import { ArrowLeftIcon, CameraIcon, CheckIcon, UploadIcon } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog"
import { PhotoPlacementEditor } from "~/routes/($lang).generation._index/components/photo-composite/photo-placement-editor"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useGenerationFaceFix } from "~/routes/($lang).generation._index/hooks/use-generation-face-fix"
import {
  findPhotoCompositeMaterial,
  type PhotoCompositeMaterial,
  type PhotoCompositePreset,
  photoCompositeMaterials,
  photoCompositeModelNames,
  photoCompositeNegativePrompt,
  toPhotoCompositePhotoUrl,
  toPhotoCompositePrompt,
  toPhotoCompositeSampleUrl,
} from "~/routes/($lang).generation._index/utils/photo-composite-catalog"
import {
  clearPhotoComposite,
  defaultPhotoPlacement,
  fitPhotoToGenerationSize,
  type PhotoCompositeSizeType,
  type PhotoPlacement,
  photoCompositeDenoise,
  photoCompositeFill,
  setPhotoComposite,
  usePhotoComposite,
} from "~/routes/($lang).generation._index/utils/photo-composite"

type Props = {
  children: React.ReactNode
}

/** 自分の写真を使うときの、キャラの下地のプロンプト */
const ownPhotoPrompt =
  "masterpiece, best quality, 1girl, solo, anime style, cel shading, full body, shadow on the floor, standing"

/**
 * 写真に合成（実写の写真にイラストのキャラを置く）。
 * 素材とシチュエーションを選ぶと、写真・立ち位置・プロンプト・モデルが全部入る。自分の写真も使える
 */
export function PhotoCompositeDialog(props: Props) {
  const { t, i18n } = useLingui()
  const context = useGenerationContext()
  const composite = usePhotoComposite()
  const [, setFaceFix] = useGenerationFaceFix()
  const fileRef = useRef<HTMLInputElement>(null)

  const [isOpen, setIsOpen] = useState(false)
  const [isBusy, setIsBusy] = useState(false)
  const [materialId, setMaterialId] = useState<string | null>(null)
  const [ownPhoto, setOwnPhoto] = useState<{
    dataUrl: string
    sizeType: PhotoCompositeSizeType
  } | null>(null)
  const [placement, setPlacement] = useState<PhotoPlacement>(
    defaultPhotoPlacement,
  )

  const material = findPhotoCompositeMaterial(materialId)
  const photoUrl = ownPhoto
    ? ownPhoto.dataUrl
    : material
      ? toPhotoCompositePhotoUrl(material.id)
      : null
  const sizeType = ownPhoto?.sizeType ?? material?.sizeType ?? "SD3_1216_832"
  const isEditing = photoUrl !== null

  const selectMaterial = (item: PhotoCompositeMaterial) => {
    setOwnPhoto(null)
    setMaterialId(item.id)
    setPlacement(item.placement)
  }

  const backToList = () => {
    setMaterialId(null)
    setOwnPhoto(null)
  }

  const onPickFile = async (file: File | undefined) => {
    if (!file) return
    setIsBusy(true)
    try {
      const source = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(new Error("read failed"))
        reader.readAsDataURL(file)
      })
      const fitted = await fitPhotoToGenerationSize(source)
      setMaterialId(null)
      setOwnPhoto({ dataUrl: fitted.dataUrl, sizeType: fitted.sizeType })
      setPlacement(defaultPhotoPlacement)
    } catch {
      toast(t`写真を読み込めませんでした。別の写真をお試しください。`)
    } finally {
      setIsBusy(false)
    }
  }

  /**
   * 写真・立ち位置・プロンプト・モデルを全部セットする。
   * preset が無いとき（自分の写真）は、いまのプロンプトに合成の下地だけ足す
   */
  const apply = async (preset: PhotoCompositePreset | null) => {
    if (!photoUrl) return
    setIsBusy(true)
    try {
      const fitted = ownPhoto
        ? { dataUrl: ownPhoto.dataUrl, sizeType: ownPhoto.sizeType }
        : await fitPhotoToGenerationSize(photoUrl)

      context.changeI2iImageBase64(fitted.dataUrl)
      context.changeI2iDenoisingStrengthSize(
        material?.inpaint?.denoise ?? photoCompositeDenoise,
      )
      context.updateSizeType(fitted.sizeType)

      const modelName = photoCompositeModelNames
        .map((name) =>
          context.imageModels.find((model) => model.name.startsWith(name)),
        )
        .find((model) => model !== undefined)
      if (modelName) {
        context.updateModelId(modelName.id, modelName.type)
      }
      context.updateSamplingSettings({
        sampler: "DPM++ 2M",
        scale: 6,
        steps: 25,
        clipSkip: 2,
      })

      if (material && preset) {
        context.updatePromptAndNegativePrompt(
          toPhotoCompositePrompt(material, preset),
          photoCompositeNegativePrompt,
        )
      } else {
        context.updatePromptAndNegativePrompt(
          context.config.promptText.trim() === ""
            ? ownPhotoPrompt
            : context.config.promptText,
          context.config.negativePromptText.trim() === ""
            ? photoCompositeNegativePrompt
            : context.config.negativePromptText,
        )
      }
      // 顔の自動修正は、小さく描くキャラの顔をきれいにするので入れておく
      setFaceFix(true)

      setPhotoComposite({
        enabled: true,
        photoDataUrl: fitted.dataUrl,
        sizeType: fitted.sizeType,
        placement,
        materialId: material?.id ?? null,
        presetId: preset?.id ?? null,
        maskDataUrl: null,
        fill: material?.inpaint?.fill ?? photoCompositeFill,
        options: material?.inpaint?.options ?? null,
      })
      setIsOpen(false)
      toast(
        t`写真に合成の設定を入れました。「生成」を押すと、枠の中にキャラが描かれます。`,
      )
    } catch {
      toast(t`写真の読み込みに失敗しました。もう一度お試しください。`)
    } finally {
      setIsBusy(false)
    }
  }

  const stop = () => {
    context.changeI2iImageBase64("")
    clearPhotoComposite()
    setIsOpen(false)
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{props.children}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t`写真に合成`}</DialogTitle>
          <DialogDescription>
            {t`実写の写真に、イラストのキャラを立たせます。写真の枠の外はそのまま残り、枠の中だけがキャラになります。`}
          </DialogDescription>
        </DialogHeader>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            void onPickFile(event.target.files?.[0])
            event.target.value = ""
          }}
        />

        {!isEditing && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={isBusy}
                onClick={() => fileRef.current?.click()}
              >
                <UploadIcon className="mr-2 size-4" />
                {t`自分の写真を使う`}
              </Button>
              {composite.enabled && (
                <Button variant="ghost" size="sm" onClick={stop}>
                  {t`写真への合成をやめる`}
                </Button>
              )}
            </div>
            <p className="text-muted-foreground text-xs">
              {t`素材から選ぶと、キャラの位置・プロンプト・モデルまで全部入ります。`}
            </p>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photoCompositeMaterials.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="group w-full overflow-hidden rounded-xl border text-left transition-colors hover:border-fuchsia-400"
                    onClick={() => selectMaterial(item)}
                  >
                    <div
                      className="bg-muted"
                      style={{
                        aspectRatio:
                          item.sizeType === "SD3_832_1216" ? "3 / 4" : "3 / 2",
                      }}
                    >
                      <img
                        src={toPhotoCompositeSampleUrl(item.id, 0)}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                      <span className="font-medium text-sm">
                        {i18n._(item.title)}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {item.presets.length}
                        {t`通り`}
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {isEditing && photoUrl && (
          <div className="space-y-4">
            <Button variant="ghost" size="sm" onClick={backToList}>
              <ArrowLeftIcon className="mr-2 size-4" />
              {t`素材の一覧にもどる`}
            </Button>
            <div className="grid gap-4 md:grid-cols-2">
              <PhotoPlacementEditor
                photoUrl={photoUrl}
                sizeType={sizeType}
                placement={placement}
                onChange={setPlacement}
              />
              <div className="space-y-3">
                {material ? (
                  <>
                    <h3 className="font-medium text-sm">
                      {i18n._(material.title)}
                      <span className="ml-2 font-normal text-muted-foreground">
                        {t`シチュエーションを選ぶ`}
                      </span>
                    </h3>
                    <ul className="space-y-2">
                      {material.presets.map((preset, index) => (
                        <li
                          key={preset.id}
                          className="flex items-center gap-3 rounded-xl border p-2"
                        >
                          <img
                            src={toPhotoCompositeSampleUrl(material.id, index)}
                            alt=""
                            loading="lazy"
                            className="size-16 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <p className="text-sm leading-snug">
                              {i18n._(preset.label)}
                            </p>
                            <Button
                              size="sm"
                              disabled={isBusy}
                              onClick={() => void apply(preset)}
                            >
                              <CheckIcon className="mr-1.5 size-4" />
                              {t`このプリセットで全部セット`}
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <p className="text-muted-foreground text-xs">
                      {t`見本は、この素材とプリセットで実際に作った絵です（生成のたびに少しずつ変わります）。`}
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="flex items-center gap-2 font-medium text-sm">
                      <CameraIcon className="size-4" />
                      {t`自分の写真`}
                    </h3>
                    <p className="text-muted-foreground text-xs">
                      {t`写真は生成サイズに合わせて自動で縮めます。人の顔・車のナンバー・看板が写っている写真は、ご自身の写真か、使ってよいものだけにしてください。プロンプトはあとから自由に変えられます。`}
                    </p>
                    <Button disabled={isBusy} onClick={() => void apply(null)}>
                      <CheckIcon className="mr-1.5 size-4" />
                      {t`この写真と位置でセット`}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
