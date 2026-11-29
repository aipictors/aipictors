import * as RadioGroupPrimitive from "@radix-ui/react-radio-group"
import { useEffect, useMemo, useState } from "react"
import { RadioGroup } from "~/components/ui/radio-group"
import { useTranslation } from "~/hooks/use-translation"
import { GenerationConfigControlNet } from "~/routes/($lang).generation._index/components/config-view/generation-config-control-net"
import { GenerationConfigI2i } from "~/routes/($lang).generation._index/components/config-view/generation-config-i2i"
import {
  ConfigSectionHeader,
  configChipClass,
} from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import { Scene3dButton } from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-button"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import { findControlNetUnsupportedLabel } from "~/routes/($lang).generation._index/utils/controlnet-support"
import { toDitCheckModelName } from "~/routes/($lang).generation._index/utils/dit-models"

/** composite = 「3Dで構図」の合成（画像から生成と ControlNet を一緒に使う。ボタンには出さない） */
type ReferenceImageMode = "none" | "i2i" | "controlnet" | "composite"

export function GenerationConfigReferenceImage() {
  const context = useGenerationContext()
  const userModelSelection = useUserModelSelection()
  const t = useTranslation()

  const hasI2iImage = context.config.i2iImageBase64 !== ""
  const hasControlNetImage =
    context.config.controlNetImageBase64 !== null &&
    context.config.controlNetImageBase64 !== ""

  /** ControlNet を使えないモデル（SD2・Z-Image など）のときは、その名前 */
  const controlNetUnsupportedLabel = findControlNetUnsupportedLabel({
    modelType: context.config.modelType,
    modelName: toDitCheckModelName({
      officialModelName: context.imageModels.find(
        (model) => model.id === context.config.modelId,
      )?.name,
      userCheckpointBaseModel: userModelSelection.checkpoint?.baseModel,
    }),
  })

  const defaultMode: ReferenceImageMode = useMemo(() => {
    if (hasControlNetImage && hasI2iImage) return "composite"
    if (hasControlNetImage) return "controlnet"
    if (hasI2iImage) return "i2i"
    return "none"
  }, [hasControlNetImage, hasI2iImage])

  const [mode, setMode] = useState<ReferenceImageMode>(() => defaultMode)

  useEffect(() => {
    if (mode !== "none") return
    if (hasControlNetImage && controlNetUnsupportedLabel === null) {
      setMode("controlnet")
      return
    }
    if (hasI2iImage) {
      setMode("i2i")
    }
  }, [hasControlNetImage, hasI2iImage, mode, controlNetUnsupportedLabel])

  const clearI2i = () => {
    context.changeI2iImageBase64("")
  }

  const clearControlNet = () => {
    context.changeControlNetModuleAndModelAndImage(null, null, null, null, null)
    context.changeControlNetEnabled(false)
  }

  // ControlNet に対応していないモデルに切り替えたときは、残っている ControlNet の設定を外す
  // （持ったまま送ると生成サーバーがエラーになる）
  useEffect(() => {
    if (controlNetUnsupportedLabel === null) return
    if (mode === "controlnet") setMode("none")
    if (mode === "composite") setMode("i2i")
    if (hasControlNetImage) {
      context.changeControlNetModuleAndModelAndImage(
        null,
        null,
        null,
        null,
        null,
      )
      context.changeControlNetEnabled(false)
    }
  }, [controlNetUnsupportedLabel, hasControlNetImage, mode, context])

  const onChangeMode = (nextMode: ReferenceImageMode) => {
    if (nextMode === shownMode) return
    setMode(nextMode)

    if (nextMode === "i2i") {
      clearControlNet()
      return
    }

    if (nextMode === "controlnet") {
      clearI2i()
      return
    }

    clearI2i()
    clearControlNet()
  }

  const isBothSelected = hasI2iImage && hasControlNetImage

  // 両方あるときは「3Dで構図」の合成として両方の欄を出す。合成の片方を外したら、残った方の欄にする
  // （設定の反映は少し遅れて届くので、state を書き換えず表示のときに決める）
  const shownMode: ReferenceImageMode = isBothSelected
    ? "composite"
    : mode === "composite"
      ? hasI2iImage
        ? "i2i"
        : hasControlNetImage
          ? "controlnet"
          : "none"
      : mode

  const options: {
    value: ReferenceImageMode
    label: string
    description: string
  }[] = [
    {
      value: "none",
      label: t("なし", "None"),
      description: t("参照画像を使いません。", "No reference image."),
    },
    {
      value: "i2i",
      label: t("画像から生成", "Generate from image"),
      description: t(
        "元画像をベースに生成します（構図や雰囲気を引き継ぎたいとき）。",
        "Generate based on the input image (inherit composition/mood).",
      ),
    },
    ...(controlNetUnsupportedLabel === null
      ? [
          {
            value: "controlnet" as const,
            label: t("ControlNet", "ControlNet"),
            description: t(
              "輪郭・ポーズなどを参考に、より厳密に誘導して生成します。",
              "Guide generation more strictly using edges/pose, etc.",
            ),
          },
        ]
      : []),
  ]

  const selectedOption = options.find((option) => option.value === shownMode)

  return (
    <section className="flex flex-col gap-y-2">
      <ConfigSectionHeader
        title={t("参照画像", "Reference image")}
        tooltip={t(
          "『画像から生成』と『ControlNet』はどちらか一方のみ選べます。切り替えると反対側の設定は解除されます。「3Dで構図」では人形とカメラでポーズやアングルを決められ、背景の絵との合成では両方を一緒に使います。",
          "Choose either 'Generate from image' or 'ControlNet'. Switching clears the other setting. '3D composer' lets you set pose and camera angle with figures; compositing onto a background uses both.",
        )}
      />

      <Scene3dButton
        variant="card"
        isControlNetAvailable={controlNetUnsupportedLabel === null}
        onBeforeApplyControlNet={() => {
          clearI2i()
          setMode("controlnet")
        }}
        onApplyComposite={() => setMode("composite")}
      />

      <RadioGroup
        value={shownMode}
        onValueChange={(value) => onChangeMode(value as ReferenceImageMode)}
        className={
          options.length === 2
            ? "grid grid-cols-2 gap-1.5"
            : "grid grid-cols-3 gap-1.5"
        }
      >
        {options.map((option) => (
          <RadioGroupPrimitive.Item
            key={option.value}
            id={`ref-${option.value}`}
            value={option.value}
            asChild
          >
            <button
              type="button"
              className={configChipClass({
                isSelected: shownMode === option.value,
                className: "px-1 text-xs sm:text-sm",
              })}
            >
              {option.label}
            </button>
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroup>

      {selectedOption && (
        <p className="text-muted-foreground text-xs">
          {selectedOption.description}
        </p>
      )}
      {controlNetUnsupportedLabel !== null && (
        <p className="text-muted-foreground text-xs">
          {t(
            `${controlNetUnsupportedLabel} のモデルでは ControlNet を使えません（「画像から生成」は使えます）。`,
            `ControlNet is not available for ${controlNetUnsupportedLabel} models (you can still use "Generate from image").`,
          )}
        </p>
      )}
      {shownMode === "composite" && (
        <p className="rounded-md border border-primary/40 bg-primary/5 px-2 py-1.5 text-xs">
          {t(
            "「3Dで構図」の合成：背景の絵に人形を重ねた画像（画像から生成）と、人形の骨格・奥行き（ControlNet）を一緒に使います。上のボタンを選ぶと、どちらか一方だけになります。",
            "3D composite: uses the background with figures (image-to-image) together with the figures' pose/depth (ControlNet). Picking a button above keeps only one.",
          )}
        </p>
      )}

      {(shownMode === "i2i" || shownMode === "composite") && (
        <GenerationConfigI2i />
      )}
      {(shownMode === "controlnet" || shownMode === "composite") && (
        <GenerationConfigControlNet />
      )}
    </section>
  )
}
