import { useLingui } from "@lingui/react/macro"
import { AlertTriangleIcon, MinusIcon, PlusIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import {
  LOW_GENERATION_SCALE,
  MAX_GENERATION_SCALE,
  MIN_GENERATION_SCALE,
} from "~/lib/generation-sampler"
import { GenerationConfigFieldLabel } from "~/routes/($lang).generation._index/components/config-view/generation-config-field-label"

type Props = {
  value: number
  onChange(value: number): void
}

/**
 * 入力できる刻み（0.1）
 */
const SCALE_STEP = 0.1

/**
 * ＋−ボタンで動かす幅
 */
const SCALE_BUTTON_STEP = 0.5

/**
 * 0.1 刻みにそろえる（7.30000000000001 のような誤差を残さない）
 */
const toStep = (value: number) => Math.round(value / SCALE_STEP) / 10

const clamp = (value: number) =>
  Math.min(MAX_GENERATION_SCALE, Math.max(MIN_GENERATION_SCALE, toStep(value)))

/**
 * CFG Scale（プロンプトにどれだけ従うか）。turbo・lightning 系のモデル向けに 1 から、0.1 刻みで選べる
 */
export function GenerationConfigScale(props: Props) {
  const { t } = useLingui()

  // 入力中は空欄も許す（確定はフォーカスが外れたとき）
  const [text, setText] = useState(String(props.value))

  useEffect(() => {
    setText(String(props.value))
  }, [props.value])

  const commit = (value: number) => {
    const next = clamp(value)
    setText(String(next))
    if (next !== props.value) props.onChange(next)
  }

  const isLow = props.value < LOW_GENERATION_SCALE

  return (
    <div className="flex flex-col gap-y-2">
      <GenerationConfigFieldLabel
        label={t`CFG Scale（プロンプトへの忠実さ）`}
        range={`${MIN_GENERATION_SCALE}-${MAX_GENERATION_SCALE}`}
        hint={t`大きいほどプロンプトどおりに、小さいほど自由に描きます。ふつうは 5〜8 がおすすめです。`}
      />
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-10 w-10 shrink-0"
          onClick={() => commit(props.value - SCALE_BUTTON_STEP)}
          disabled={props.value <= MIN_GENERATION_SCALE}
          aria-label={t`CFG を下げる`}
        >
          <MinusIcon className="h-4 w-4" />
        </Button>
        <Input
          type="number"
          inputMode="decimal"
          value={text}
          min={MIN_GENERATION_SCALE}
          max={MAX_GENERATION_SCALE}
          step={SCALE_STEP}
          className="h-10 max-w-20 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          onChange={(event) => {
            setText(event.target.value)
            const value = Number(event.target.value)
            if (event.target.value === "" || Number.isNaN(value)) return
            if (
              value >= MIN_GENERATION_SCALE &&
              value <= MAX_GENERATION_SCALE
            ) {
              props.onChange(toStep(value))
            }
          }}
          onBlur={() => {
            const value = Number(text)
            commit(text === "" || Number.isNaN(value) ? props.value : value)
          }}
          aria-label="CFG Scale"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-10 w-10 shrink-0"
          onClick={() => commit(props.value + SCALE_BUTTON_STEP)}
          disabled={props.value >= MAX_GENERATION_SCALE}
          aria-label={t`CFG を上げる`}
        >
          <PlusIcon className="h-4 w-4" />
        </Button>
      </div>
      {isLow && (
        <p className="flex items-start gap-x-1.5 rounded-md bg-amber-500/10 px-2 py-1.5 text-amber-700 text-xs dark:text-amber-300">
          <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {t`CFG ${LOW_GENERATION_SCALE} 未満は turbo・lightning・DMD などの専用モデル向けです。ふつうのモデルでは絵が崩れます。`}
        </p>
      )}
    </div>
  )
}
