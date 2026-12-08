import { toResizedImageUrl } from "~/utils/resized-image-url"
import { useLingui } from "@lingui/react/macro"
import { ArrowLeftIcon, CheckIcon, UploadIcon } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import { cn } from "~/lib/utils"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog"
import { GenerationLoraSection } from "~/routes/($lang).generation._index/components/config-view/generation-lora-section"
import { PhotoPlacementEditor } from "~/routes/($lang).generation._index/components/photo-composite/photo-placement-editor"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useGenerationFaceFix } from "~/routes/($lang).generation._index/hooks/use-generation-face-fix"
import {
  defaultPhotoCharacterPrompt,
  defaultPhotoCharacterThumbnailUrl,
  findPhotoCompositeMaterial,
  photoCompositeBasePrompt,
  photoCompositeInpaint,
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
  getPhotoComposite,
  defaultPhotoPlacement,
  fitPhotoToGenerationSize,
  type PhotoCompositeSizeType,
  type PhotoPlacement,
  setPhotoComposite,
  usePhotoComposite,
} from "~/routes/($lang).generation._index/utils/photo-composite"

type Props = {
  children: React.ReactNode
}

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
  const [pickedPresetId, setPickedPresetId] = useState<string | null>(null)
  // キャラ: 見た目の言葉（空なら既定のキャラ）。LoRA は生成画面の LoRA と同じ部品で選ぶ
  const [characterPrompt, setCharacterPrompt] = useState("")
  const [characterMode, setCharacterMode] = useState<"words" | "lora">("words")
  const [isPlacementTouched, setIsPlacementTouched] = useState(false)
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
    setPickedPresetId(null)
    setIsPlacementTouched(false)
    setMaterialId(item.id)
    setPlacement(item.placement)
  }

  const backToList = () => {
    setMaterialId(null)
    setOwnPhoto(null)
    setPickedPresetId(null)
    setIsPlacementTouched(false)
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
   * モデル・描き方・プロンプトを入れる。プロンプトは 背景（場所）＋キャラ（見た目）＋シチュエーション（動作）。
   * ダイアログが前に書いた文のあとに足された LoRA のタグ・トリガーワードは残す
   */
  const prepare = (preset: PhotoCompositePreset | null) => {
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
    const composed =
      material && preset
        ? toPhotoCompositePrompt(material, preset, characterPrompt)
        : [
            photoCompositeBasePrompt,
            characterPrompt.trim() === ""
              ? defaultPhotoCharacterPrompt
              : characterPrompt.trim(),
            "standing",
          ].join(", ")
    const existing = context.config.promptText
    const last = getPhotoComposite().composedPrompt
    const rest =
      last !== "" && existing.startsWith(last)
        ? existing.slice(last.length)
        : (existing.match(/<lora:[^>]*>/g) ?? []).join(", ")
    const text =
      rest.trim() === ""
        ? composed
        : `${composed}${/^[\s,]/.test(rest) ? "" : ", "}${rest}`
    context.updatePromptAndNegativePrompt(text, photoCompositeNegativePrompt)
    setPhotoComposite({ composedPrompt: composed })
    // 日本語で書いたキャラは、生成画面の「日本語で生成」と同じ仕組み（サーバー側で英語タグに変換）を使う
    if (
      /[^\u0000-\u007f]/.test(characterPrompt) &&
      context.config.languageUsedForPrompt !== "jp"
    ) {
      context.changeLanguageUsedForPrompt("jp")
    }
  }

  /**
   * 写真・立ち位置・キャラ・シチュエーション・モデルを全部セットする
   */
  const apply = async (preset: PhotoCompositePreset | null) => {
    if (!photoUrl) return
    setIsBusy(true)
    try {
      const fitted = ownPhoto
        ? { dataUrl: ownPhoto.dataUrl, sizeType: ownPhoto.sizeType }
        : await fitPhotoToGenerationSize(photoUrl)

      context.changeI2iImageBase64(fitted.dataUrl)
      context.changeI2iDenoisingStrengthSize(photoCompositeInpaint.denoise)
      context.updateSizeType(fitted.sizeType)
      prepare(preset)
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
        fill: photoCompositeInpaint.fill,
        options: photoCompositeInpaint.options,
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

  const pickedPreset =
    material?.presets.find((preset) => preset.id === pickedPresetId) ?? null
  // 今どの段か: ① 写真を選ぶ → ② シチュエーションを選ぶ → ③ 位置と大きさ
  const step = !isEditing
    ? 1
    : material && !pickedPreset
      ? 2
      : !isPlacementTouched
        ? 3
        : 4
  const steps = [
    { title: t`写真`, hint: t`背景にする写真` },
    { title: t`場面`, hint: t`服・動作・持ち物` },
    { title: t`キャラ`, hint: t`見た目（言葉か LoRA）` },
    { title: t`位置と大きさ`, hint: t`ドラッグで合わせる` },
  ]
  const loraNames = context.promptLoraModels.map((text) => text.split(":")[0])
  const characterSummary = [
    characterPrompt.trim() === ""
      ? t`サンプルの女の子`
      : characterPrompt.trim().slice(0, 24),
    characterMode === "lora" && loraNames.length > 0
      ? `LoRA ${loraNames.join("・")}`
      : t`LoRA なし`,
  ].join(" / ")
  const summary = `${t`背景`}: ${material ? i18n._(material.title) : t`自分の写真`}${
    pickedPreset ? `・${i18n._(pickedPreset.label)}` : ""
  } ／ ${t`キャラ`}: ${characterSummary}`

  const characterSection = (
    <section className="space-y-2">
      <h3 className="font-medium text-sm">{t`③ キャラ`}</h3>
      <div className="flex items-center gap-3 rounded-xl border p-2">
        <img
          src={defaultPhotoCharacterThumbnailUrl}
          alt=""
          className="size-12 shrink-0 rounded-full border object-cover"
        />
        <p className="min-w-0 text-muted-foreground text-xs leading-snug">
          {t`見た目だけを決めます。服・動作・持ち物は②の場面で入ります。空欄ならこのサンプルの女の子です。`}
        </p>
      </div>
      <div
        className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"
        role="group"
      >
        {(
          [
            ["words", t`言葉で書く`],
            ["lora", t`LoRA を選ぶ`],
          ] as const
        ).map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            aria-pressed={characterMode === mode}
            className={cn(
              "h-8 whitespace-nowrap rounded-md font-medium text-xs transition-colors",
              characterMode === mode
                ? "bg-background shadow-sm"
                : "text-muted-foreground",
            )}
            onClick={() => {
              setCharacterMode(mode)
              // LoRA の対応は選んだモデルで決まるので、先にモデルとプロンプトを入れる
              if (mode === "lora" && (pickedPreset || !material)) {
                prepare(pickedPreset)
              }
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <Textarea
        value={characterPrompt}
        onChange={(event) => setCharacterPrompt(event.target.value)}
        rows={2}
        maxLength={300}
        placeholder={t`例: 黒髪のロング、青い目、やさしい笑顔（日本語でOK）`}
        aria-label={t`キャラの見た目`}
        className="min-h-0 text-sm"
      />
      {characterMode === "lora" &&
        (material && !pickedPreset ? (
          <p className="text-muted-foreground text-xs">
            {t`先に②の場面を選ぶと、LoRA を選べます。`}
          </p>
        ) : (
          <GenerationLoraSection />
        ))}
    </section>
  )

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{props.children}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-3xl gap-4 overflow-y-auto p-4 sm:p-6">
        <DialogHeader className="space-y-1">
          <DialogTitle>{t`写真に合成`}</DialogTitle>
          <DialogDescription>
            {t`実写の写真に、キャラを立たせます。`}
          </DialogDescription>
        </DialogHeader>

        <ol className="grid grid-cols-4 gap-2" aria-label={t`手順`}>
          {steps.map((item, index) => {
            const number = index + 1
            const isDone = number < step
            const isCurrent = number === step
            return (
              <li
                key={item.title}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "flex min-w-0 flex-col items-center gap-1 rounded-lg border px-1 py-2 text-center sm:flex-row sm:gap-2 sm:px-2 sm:text-left",
                  isCurrent
                    ? "border-fuchsia-400 bg-fuchsia-500/10"
                    : "bg-muted/40 text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full font-medium text-xs",
                    isCurrent
                      ? "bg-fuchsia-500 text-white"
                      : isDone
                        ? "bg-foreground text-background"
                        : "bg-muted",
                  )}
                >
                  {isDone ? <CheckIcon className="size-3.5" /> : number}
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block whitespace-nowrap font-medium text-[10px] sm:truncate sm:text-xs">
                    {item.title}
                  </span>
                  <span className="hidden truncate text-[11px] sm:block">
                    {item.hint}
                  </span>
                </span>
              </li>
            )
          })}
        </ol>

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
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm">
                {t`① 背景にする写真を選びます。素材なら、位置・プロンプト・モデルまで全部入ります。`}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="whitespace-nowrap"
                  disabled={isBusy}
                  onClick={() => fileRef.current?.click()}
                >
                  <UploadIcon className="mr-2 size-4" />
                  {t`自分の写真を使う`}
                </Button>
                {composite.enabled && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="whitespace-nowrap"
                    onClick={stop}
                  >
                    {t`合成をやめる`}
                  </Button>
                )}
              </div>
            </div>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {photoCompositeMaterials.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="block w-full overflow-hidden rounded-xl border bg-background text-left transition-colors hover:border-fuchsia-400"
                    onClick={() => selectMaterial(item)}
                  >
                    <div className="relative aspect-[4/3] bg-muted">
                      <img
                        src={toPhotoCompositeSampleUrl(item.id, 0)}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover object-[50%_75%]"
                      />
                      <span className="absolute right-2 bottom-2 whitespace-nowrap rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">
                        {item.presets.length}
                        {t`通り`}
                      </span>
                    </div>
                    <p className="truncate px-3 py-2 font-medium text-sm">
                      {i18n._(item.title)}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {isEditing && photoUrl && (
          <div className="space-y-4">
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2 whitespace-nowrap"
              onClick={backToList}
            >
              <ArrowLeftIcon className="mr-2 size-4" />
              {t`写真を選びなおす`}
            </Button>
            <div className="grid gap-4 md:grid-cols-2">
              <section className="space-y-2 max-md:order-2 md:sticky md:top-0 md:self-start">
                <h3 className="font-medium text-sm">{t`④ 位置と大きさ`}</h3>
                <PhotoPlacementEditor
                  photoUrl={photoUrl}
                  sizeType={sizeType}
                  placement={placement}
                  characterThumbUrl={defaultPhotoCharacterThumbnailUrl}
                  onChange={(value) => {
                    setPlacement(value)
                    setIsPlacementTouched(true)
                  }}
                />
              </section>
              <div className="space-y-4 max-md:order-1">
                {material ? (
                  <section className="space-y-2">
                    <h3 className="font-medium text-sm">
                      {t`② 場面`}
                      <span className="ml-2 font-normal text-muted-foreground">
                        {i18n._(material.title)}
                      </span>
                    </h3>
                    <ul className="space-y-2">
                      {material.presets.map((preset, index) => {
                        const isPicked = preset.id === pickedPresetId
                        return (
                          <li key={preset.id}>
                            <button
                              type="button"
                              aria-pressed={isPicked}
                              onClick={() => setPickedPresetId(preset.id)}
                              className={cn(
                                "flex w-full items-center gap-3 rounded-xl border p-2 text-left transition-colors",
                                isPicked
                                  ? "border-fuchsia-400 bg-fuchsia-500/10"
                                  : "hover:border-fuchsia-300",
                              )}
                            >
                              <img
                                src={toResizedImageUrl(
                                  toPhotoCompositeSampleUrl(material.id, index),
                                  240,
                                )}
                                alt=""
                                loading="lazy"
                                className="size-16 shrink-0 rounded-lg object-cover object-[50%_75%]"
                              />
                              <span className="min-w-0 flex-1 text-sm leading-snug">
                                {i18n._(preset.label)}
                              </span>
                              {isPicked && (
                                <CheckIcon className="size-4 shrink-0 text-fuchsia-600" />
                              )}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </section>
                ) : (
                  <p className="text-muted-foreground text-xs">
                    {t`写真は生成サイズに合わせて自動で縮めます。人の顔・車のナンバー・看板が写っている写真は、ご自身の写真か、使ってよいものだけにしてください。`}
                  </p>
                )}
                {characterSection}
                <section className="space-y-2 rounded-xl bg-muted/50 p-3">
                  <p className="text-xs leading-relaxed" aria-live="polite">
                    {summary}
                  </p>
                  <Button
                    className="w-full whitespace-nowrap"
                    disabled={
                      isBusy || (material !== null && pickedPreset === null)
                    }
                    onClick={() => void apply(pickedPreset)}
                  >
                    <CheckIcon className="mr-1.5 size-4" />
                    {material !== null && pickedPreset === null
                      ? t`②の場面を選んでください`
                      : t`この内容で全部セット`}
                  </Button>
                  <p className="text-muted-foreground text-xs">
                    {t`セットしたら、あとは「生成」を押すだけです。`}
                  </p>
                </section>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
