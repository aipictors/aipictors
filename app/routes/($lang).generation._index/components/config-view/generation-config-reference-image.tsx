import { useLingui } from "@lingui/react/macro"
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group"
import { useEffect, useMemo, useState } from "react"
import { RadioGroup } from "~/components/ui/radio-group"
import { GenerationConfigControlNet } from "~/routes/($lang).generation._index/components/config-view/generation-config-control-net"
import { GenerationConfigI2i } from "~/routes/($lang).generation._index/components/config-view/generation-config-i2i"
import {
  ConfigSectionHeader,
  configChipClass,
} from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import { Scene3dButton } from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-button"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import { SHOW_CONTROL_NET_EVENT } from "~/routes/($lang).generation._index/utils/controlnet-methods"
import { findControlNetUnsupportedLabel } from "~/routes/($lang).generation._index/utils/controlnet-support"
import { toDitCheckModelName } from "~/routes/($lang).generation._index/utils/dit-models"
import { useGenerationPerkFocus } from "~/routes/($lang).generation._index/utils/generation-perk-focus"

/** composite = 「3Dで構図」の合成（画像から生成と ControlNet を一緒に使う。ボタンには出さない） */
type ReferenceImageMode = "none" | "i2i" | "controlnet" | "composite"

export function GenerationConfigReferenceImage() {
  const context = useGenerationContext()
  const userModelSelection = useUserModelSelection()
  const { t } = useLingui()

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

  // 決済のあとの「画像から生成を試す」から来たときは、画像を選ぶ欄を開いておく（generation-perk-from-url.tsx）
  const focusedPerk = useGenerationPerkFocus()
  useEffect(() => {
    if (focusedPerk !== "i2i") return
    if (mode === "none") setMode("i2i")
  }, [focusedPerk])

  // プランの案内で「無料で続ける」を選び、画像を ControlNet に移したとき
  useEffect(() => {
    const onShowControlNet = () => setMode("controlnet")
    window.addEventListener(SHOW_CONTROL_NET_EVENT, onShowControlNet)
    return () =>
      window.removeEventListener(SHOW_CONTROL_NET_EVENT, onShowControlNet)
  }, [])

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
      label: t({ message: "なし", context: "None" }),
      description: t`参照画像を使いません。`,
    },
    {
      value: "i2i",
      label: t({ message: "画像から生成", context: "Generate from image" }),
      description: t`元画像の構図や雰囲気を引き継いで、選んだモデルの絵柄で描き直します。`,
    },
    ...(controlNetUnsupportedLabel === null
      ? [
          {
            value: "controlnet" as const,
            label: t`ControlNet`,
            description: t`輪郭・ポーズなどを参考に、より厳密に誘導して生成します。`,
          },
        ]
      : []),
  ]

  const selectedOption = options.find((option) => option.value === shownMode)

  return (
    <section className="flex flex-col gap-y-2" data-generation-perk="i2i">
      <ConfigSectionHeader
        title={t`参照画像`}
        tooltip={t`『画像から生成』と『ControlNet』はどちらか一方のみ選べます。切り替えると反対側の設定は解除されます。「3Dで構図」では人形とカメラでポーズやアングルを決められ、背景の絵との合成では両方を一緒に使います。`}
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
          {t`${controlNetUnsupportedLabel} のモデルでは ControlNet を使えません（「画像から生成」は使えます）。`}
        </p>
      )}
      {shownMode === "composite" && (
        <p className="rounded-md border border-primary/40 bg-primary/5 px-2 py-1.5 text-xs">
          {t`「3Dで構図」の合成：背景の絵に人形を重ねた画像（画像から生成）と、人形の骨格・奥行き（ControlNet）を一緒に使います。上のボタンを選ぶと、どちらか一方だけになります。`}
        </p>
      )}

      {(shownMode === "i2i" || shownMode === "composite") && (
        <GenerationConfigI2i isComposite={shownMode === "composite"} />
      )}
      {(shownMode === "controlnet" || shownMode === "composite") && (
        <GenerationConfigControlNet />
      )}
    </section>
  )
}
