import { CrossPlatformTooltip } from "~/components/cross-platform-tooltip"
import { Input } from "~/components/ui/input"
import { Slider } from "~/components/ui/slider"
import { useTranslation } from "~/hooks/use-translation"
import {
  ControlNetMethodDetail,
  ControlNetMethodGrid,
} from "~/routes/($lang).generation._index/components/config-view/controlnet-method-picker"
import {
  findControlNetModelName,
  listControlNetMethods,
} from "~/routes/($lang).generation._index/utils/controlnet-methods"

type Props = {
  module: string
  weight: number
  modelType: string
  setModule: (module: string) => void
  setModel: (model: string) => void
  setWeight: (weight: number) => void
}

/**
 * ControlNet設定ダイアログ内容（手法をサムネで選び、見本と強さを出す）
 */
export function GenerationConfigControlNetDialogContents(props: Props) {
  const t = useTranslation()

  const methods = listControlNetMethods(props.modelType)

  const selectedMethod =
    methods.find((method) => method.module === props.module) ?? null

  const onChangeModule = (module: string) => {
    props.setModule(module)
    props.setModel(findControlNetModelName(module, props.modelType))
  }

  return (
    <div className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto">
      <ControlNetMethodGrid
        methods={methods}
        selectedModule={props.module}
        onSelect={(method) => onChangeModule(method.module)}
      />

      {selectedMethod === null ? (
        <p className="text-muted-foreground text-xs">
          {t(
            "サムネを押すと、参考画像からどう生成されるかの見本が出ます。",
            "Tap a thumbnail to see how the reference image is used.",
          )}
        </p>
      ) : (
        <ControlNetMethodDetail method={selectedMethod} />
      )}

      {selectedMethod?.isWeightAdjustable && (
        <div className="flex flex-col gap-1">
          <div className="flex gap-x-2">
            <div className="text-sm">{t("強さ", "Weight")}</div>
            <CrossPlatformTooltip
              text={t(
                "どのくらい参考画像を反映するかです。",
                "How strongly the reference image is followed.",
              )}
            />
          </div>
          <div className="flex items-center gap-x-2">
            <Slider
              aria-label={t("ControlNetの強さ", "ControlNet weight")}
              className="color-pink w-full"
              min={0.1}
              max={2.0}
              step={0.1}
              value={[props.weight]}
              onValueChange={(value) => props.setWeight(value[0])}
            />
            <Input
              type="number"
              value={props.weight ? props.weight.toFixed(1) : 1.0}
              className="w-20 font-bold"
              min={0.1}
              max={2}
              step={0.1}
              onChange={(event) => {
                const value = Number(event.target.value)
                if (value >= 0.1 && value <= 2) {
                  props.setWeight(value)
                }
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
