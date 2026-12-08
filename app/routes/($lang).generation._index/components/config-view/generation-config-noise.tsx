import { toResizedImageUrl } from "~/utils/resized-image-url"
import { useLingui } from "@lingui/react/macro"
import { CheckIcon, SparklesIcon, XIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Slider } from "~/components/ui/slider"
import { cn } from "~/lib/utils"
import { configAccentSelected } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import type { GenerationNoiseSetting } from "~/routes/($lang).generation._index/hooks/use-generation-noise"
import {
  GENERATION_NOISE_PRESET_IDS,
  GENERATION_NOISE_STRENGTH_MAX,
  GENERATION_NOISE_STRENGTH_MIN,
  GENERATION_NOISE_STRENGTH_PRESETS,
  type GenerationNoisePresetId,
  toGenerationNoiseSampleUrl,
  toGenerationNoiseThumbUrl,
} from "~/routes/($lang).generation._index/utils/generation-noise"

type Props = {
  value: GenerationNoiseSetting
  onChange(value: Partial<GenerationNoiseSetting>): void
  /** 選んでいるモデルで使えるか（SDXL 系だけ） */
  isSupported: boolean
  /** 「画像から生成」の画像があるとき（そちらが優先され、ノイズ法は使わない） */
  hasI2iImage: boolean
  /** スマホ: ほかの項目と同じカードで出す */
  isMobileCard?: boolean
}

/** 選ぶ前のカードに出す見本（違いが分かりやすいもの） */
const TEASER_PRESETS: GenerationNoisePresetId[] = ["color", "cool", "clouds"]

/**
 * ノイズ法（ノイズ画像を下地にして描き込み・陰影を増やす）
 * 解像度の下のオプションのカード。押すと見本付きの一覧から種類と効きの強さを選べる
 */
export function GenerationConfigNoise(props: Props) {
  const { t } = useLingui()

  const [isOpen, setIsOpen] = useState(false)

  const labels = useNoisePresetLabels()

  const isActive =
    props.value.preset !== null && props.isSupported && !props.hasI2iImage

  const strengthLabel = useStrengthLabel(props.value.strength)

  return (
    <section
      className={cn(
        "rounded-xl border p-3 transition-colors",
        props.isMobileCard &&
          "rounded-[20px] bg-card p-3.5 shadow-[0_6px_16px_rgba(0,0,0,0.035)] dark:shadow-none",
        isActive && configAccentSelected,
      )}
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-fuchsia-500/15 to-sky-500/15 text-fuchsia-700 dark:text-fuchsia-200",
            !props.isSupported && "opacity-50",
          )}
        >
          <SparklesIcon className="size-4.5" />
        </span>
        <button
          type="button"
          className="min-w-0 flex-1 text-left disabled:cursor-not-allowed"
          disabled={!props.isSupported}
          onClick={() => setIsOpen(true)}
        >
          <span className="flex items-center gap-1.5 font-semibold text-foreground text-sm">
            {t`ノイズ法で画質アップ`}
            <span className="rounded-full bg-fuchsia-500 px-1.5 py-px font-bold text-[10px] text-white leading-4">
              NEW
            </span>
          </span>
          <span className="block text-muted-foreground text-xs">
            {!props.isSupported
              ? t`SDXL 系のモデル（Illustrious・NoobAI など）で使えます`
              : props.hasI2iImage
                ? t`「画像から生成」の画像があるときは使われません`
                : props.value.preset !== null
                  ? t`${labels[props.value.preset].name}・効き${strengthLabel}`
                  : t`描き込み・陰影が増え、雰囲気も選べます`}
          </span>
        </button>
        {props.value.preset !== null && props.isSupported ? (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              className="overflow-hidden rounded-md border"
              onClick={() => setIsOpen(true)}
              aria-label={t`ノイズの種類を変える`}
            >
              <img
                src={toResizedImageUrl(
                  toGenerationNoiseThumbUrl(props.value.preset),
                  96,
                )}
                alt=""
                className="size-8 object-cover"
                loading="lazy"
              />
            </button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={t`ノイズ法をやめる`}
              onClick={() => props.onChange({ preset: null })}
            >
              <XIcon className="size-4" />
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="shrink-0 rounded-full"
            disabled={!props.isSupported}
            onClick={() => setIsOpen(true)}
          >
            {t`選ぶ`}
          </Button>
        )}
      </div>

      {props.isSupported && props.value.preset === null && (
        <button
          type="button"
          className="mt-3 grid w-full max-w-[360px] grid-cols-4 gap-1.5"
          onClick={() => setIsOpen(true)}
          aria-label={t`ノイズ法の見本を見る`}
        >
          <TeaserImage
            src={toGenerationNoiseSampleUrl("none")}
            label={t`なし`}
          />
          {TEASER_PRESETS.map((preset) => (
            <TeaserImage
              key={preset}
              src={toGenerationNoiseSampleUrl(preset)}
              label={labels[preset].name}
              isAccent
            />
          ))}
        </button>
      )}

      <NoisePickerDialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        value={props.value}
        onChange={props.onChange}
      />
    </section>
  )
}

function TeaserImage(props: {
  src: string
  label: string
  isAccent?: boolean
}) {
  return (
    <span className="relative block overflow-hidden rounded-md">
      <img
        src={toResizedImageUrl(props.src, 240)}
        alt=""
        className="aspect-[2/3] w-full object-cover"
        loading="lazy"
      />
      <span
        className={cn(
          "absolute inset-x-0 bottom-0 truncate bg-black/55 px-1 py-0.5 text-center text-[10px] text-white",
          props.isAccent && "bg-fuchsia-600/80",
        )}
      >
        {props.label}
      </span>
    </span>
  )
}

function NoisePickerDialog(props: {
  isOpen: boolean
  onOpenChange(value: boolean): void
  value: GenerationNoiseSetting
  onChange(value: Partial<GenerationNoiseSetting>): void
}) {
  const { t } = useLingui()

  const labels = useNoisePresetLabels()

  const strength = props.value.strength

  const selected =
    props.value.preset === null
      ? { name: t`なし`, description: t`いつもの生成` }
      : labels[props.value.preset]

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onOpenChange}>
      {/* 見出しと × は上、効きと決定ボタンは下に固定し、見本だけをスクロールさせる
          （スマホで × が流れたり、決定ボタンが画面の下で切れたりしないように） */}
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] max-w-3xl flex-col gap-0 overflow-hidden p-0 sm:max-h-[92dvh]">
        <DialogHeader className="shrink-0 space-y-1 px-4 pt-4 pr-14 pb-2 text-left sm:px-6 sm:pt-6">
          <DialogTitle className="flex items-center gap-2">
            <SparklesIcon className="size-5 text-fuchsia-500" />
            {t`ノイズ法`}
          </DialogTitle>
          <DialogDescription className="line-clamp-2 text-xs sm:line-clamp-none sm:text-sm">
            {t`ノイズ画像を下地にして描くと、描き込みや陰影が増えます。ノイズの色や形で、雰囲気や構図も変わります。下の見本はすべて同じプロンプト・同じ Seed で作りました。`}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pt-1 pb-3 sm:px-6">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            <NoiseOption
              sampleUrl={toGenerationNoiseSampleUrl("none")}
              name={t`なし`}
              description={t`いつもの生成`}
              isSelected={props.value.preset === null}
              onSelect={() => props.onChange({ preset: null })}
            />
            {GENERATION_NOISE_PRESET_IDS.map((preset) => (
              <NoiseOption
                key={preset}
                sampleUrl={toGenerationNoiseSampleUrl(preset)}
                thumbUrl={toGenerationNoiseThumbUrl(preset)}
                name={labels[preset].name}
                description={labels[preset].description}
                isSelected={props.value.preset === preset}
                onSelect={() => props.onChange({ preset })}
              />
            ))}
          </div>

          <ul className="space-y-1 text-muted-foreground text-xs">
            <li>{t`・コイン・枚数はいつもの生成と同じです`}</li>
            <li>{t`・SDXL 系のモデル（Illustrious・NoobAI・animagine など）で使えます`}</li>
            <li>{t`・同じ設定でも Seed やプロンプトで仕上がりは変わります。何回か試してみてください`}</li>
          </ul>
        </div>

        <div className="shrink-0 space-y-2.5 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-6px_16px_-12px_rgba(0,0,0,0.25)] sm:px-6 sm:pb-4">
          {/* 選んでいるノイズ（スマホはカードの説明を省くので、ここに出す） */}
          <p className="truncate text-xs" data-testid="noise-selected">
            <span className="font-semibold text-fuchsia-600 dark:text-fuchsia-400">
              {selected.name}
            </span>
            <span className="text-muted-foreground">{` — ${selected.description}`}</span>
          </p>
          {props.value.preset !== null && (
            <div className="space-y-1.5">
              {/* 1 行目: 見出しと値、2 行目: 3 つの目安を同じ幅で（スマホで見出しに重ならないように） */}
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-xs">{t`ノイズの効き`}</p>
                <span className="font-bold text-xs tabular-nums">
                  {strength.toFixed(2)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {GENERATION_NOISE_STRENGTH_PRESETS.map((preset) => (
                  <Button
                    key={preset.key}
                    type="button"
                    size="sm"
                    variant="outline"
                    className={cn(
                      "h-8 min-w-0 rounded-full px-1 text-xs",
                      Math.abs(strength - preset.value) < 0.005 &&
                        configAccentSelected,
                    )}
                    onClick={() => props.onChange({ strength: preset.value })}
                  >
                    <span className="truncate">
                      {preset.key === "strong" && t`強め`}
                      {preset.key === "normal" && (
                        <>
                          {/* スマホは幅が足りないので「ふつう ★」と短く */}
                          <span className="sm:hidden">{t`ふつう`} ★</span>
                          <span className="hidden sm:inline">
                            {t`ふつう（おすすめ）`}
                          </span>
                        </>
                      )}
                      {preset.key === "light" && t`弱め`}
                    </span>
                  </Button>
                ))}
              </div>
              <Slider
                aria-label={t`ノイズの効き`}
                className="color-pink"
                min={GENERATION_NOISE_STRENGTH_MIN}
                max={GENERATION_NOISE_STRENGTH_MAX}
                step={0.01}
                // 左を「強め」にするため、スライダーの値は逆向き
                value={[
                  GENERATION_NOISE_STRENGTH_MIN +
                    GENERATION_NOISE_STRENGTH_MAX -
                    strength,
                ]}
                onValueChange={(value) =>
                  props.onChange({
                    strength:
                      GENERATION_NOISE_STRENGTH_MIN +
                      GENERATION_NOISE_STRENGTH_MAX -
                      value[0],
                  })
                }
              />
              <div className="flex justify-between text-[10px] text-muted-foreground sm:text-xs">
                <span>{t`強め: 変化が大きい`}</span>
                <span>{t`弱め: いつもの絵に近い`}</span>
              </div>
            </div>
          )}
          <Button
            type="button"
            className="h-11 w-full bg-gradient-to-r from-fuchsia-500 to-violet-500 font-bold text-white hover:opacity-90"
            onClick={() => props.onOpenChange(false)}
            data-testid="noise-confirm"
          >
            {t`この設定で生成する`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function NoiseOption(props: {
  sampleUrl: string
  thumbUrl?: string
  name: string
  description: string
  isSelected: boolean
  onSelect(): void
}) {
  return (
    <button
      type="button"
      aria-pressed={props.isSelected}
      onClick={props.onSelect}
      className={cn(
        "group relative overflow-hidden rounded-xl border text-left transition",
        props.isSelected
          ? "border-fuchsia-500 ring-2 ring-fuchsia-500/60"
          : "hover:border-fuchsia-300",
      )}
    >
      <span className="relative block">
        <img
          src={props.sampleUrl}
          alt=""
          className="aspect-[3/4] w-full object-cover transition group-hover:scale-[1.02] sm:aspect-[2/3]"
          loading="lazy"
        />
        {props.thumbUrl && (
          <img
            src={props.thumbUrl}
            alt=""
            className="absolute top-1 left-1 size-6 rounded-md border-2 border-white object-cover shadow sm:top-1.5 sm:left-1.5 sm:size-7"
            loading="lazy"
          />
        )}
        {props.isSelected && (
          <span className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-fuchsia-500 text-white shadow">
            <CheckIcon className="size-4" />
          </span>
        )}
      </span>
      <span className="block px-1.5 py-1 sm:p-1.5">
        <span className="block truncate font-semibold text-[11px] sm:text-xs">
          {props.name}
        </span>
        {/* スマホは説明を省き、選んだものの説明を下の固定欄に出す */}
        <span className="line-clamp-2 hidden text-[10px] text-muted-foreground leading-snug sm:block">
          {props.description}
        </span>
      </span>
    </button>
  )
}

function useStrengthLabel(strength: number) {
  const { t } = useLingui()
  if (strength <= 0.72) return t`強め`
  if (strength >= 0.84) return t`弱め`
  return t`ふつう`
}

function useNoisePresetLabels(): Record<
  GenerationNoisePresetId,
  { name: string; description: string }
> {
  const { t } = useLingui()
  return {
    color: {
      name: t`カラー（定番）`,
      description: t`描き込みが増える、基本のノイズ法`,
    },
    mono: {
      name: t`モノクロ`,
      description: t`色はそのまま、陰影と細かさをプラス`,
    },
    bright: { name: t`明るめ`, description: t`やわらかく明るい、パステル寄り` },
    dark: { name: t`暗め`, description: t`陰影が深く、しっとりドラマチック` },
    warm: { name: t`暖色`, description: t`夕焼けや灯りの、あたたかい色に` },
    cool: { name: t`寒色`, description: t`夜や水辺の、透明感のある青に` },
    clouds: {
      name: t`もや`,
      description: t`色の塊で、構図や背景が大きく変わる`,
    },
    coarse: { name: t`粗め`, description: t`大きな色の粒で、細部に変化` },
  }
}
