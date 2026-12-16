import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/**
 * 画像生成のサンプラー・Schedule type・CFG の選択肢と、初心者向けの説明。
 * バックエンド（aipictors-system lib/generation-sampler.ts）と同じ一覧にしておく（違う値は既定に置き換えられる）
 */

type GenerationSamplerOption = {
  value: string
  /**
   * 選択肢の下に出すひとこと
   */
  description: MessageDescriptor
}

const DEFAULT_GENERATION_SAMPLER = "DPM++ 2M"

export const GENERATION_SAMPLER_OPTIONS: GenerationSamplerOption[] = [
  {
    value: "DPM++ 2M",
    description: msg`標準。速くてきれい。迷ったらこれ`,
  },
  {
    value: "Euler a",
    description: msg`やわらかい絵柄。同じ Seed でも毎回少し変わる`,
  },
  {
    value: "DPM++ 2M SDE",
    description: msg`描き込みが細かい。少しランダム`,
  },
  {
    value: "ER SDE",
    description: msg`新しい描き方。Anima などのモデル向け`,
  },
  {
    value: "Euler",
    description: msg`シンプルで安定。turbo・lightning 系のモデルにも`,
  },
  {
    value: "DPM++ SDE",
    description: msg`細かいが少し時間がかかる`,
  },
  {
    value: "DPM++ 2S a",
    description: msg`やわらかく細かい。少し時間がかかる`,
  },
  {
    value: "DDIM",
    description: msg`昔からある描き方`,
  },
  {
    value: "Heun",
    description: msg`ていねいだが時間がかかる`,
  },
  {
    value: "LMS",
    description: msg`昔からある描き方`,
  },
  {
    value: "DPM2",
    description: msg`昔からある描き方`,
  },
  {
    value: "DPM2 a",
    description: msg`昔からある描き方（ランダム寄り）`,
  },
]

type GenerationSchedulerOption = {
  /**
   * null は「自動」（サンプラーごとの既定）
   */
  value: string | null
  label: MessageDescriptor
  description: MessageDescriptor
}

export const GENERATION_SCHEDULER_OPTIONS: GenerationSchedulerOption[] = [
  {
    value: null,
    label: msg`自動（おすすめ）`,
    description: msg`サンプラーに合うものを自動で選びます`,
  },
  {
    value: "Karras",
    label: msg`Karras`,
    description: msg`定番。仕上がりがなめらか`,
  },
  {
    value: "Exponential",
    label: msg`Exponential`,
    description: msg`SDE 系のサンプラーと相性がよい`,
  },
  {
    value: "SGM Uniform",
    label: msg`SGM Uniform`,
    description: msg`turbo・lightning 系のモデル向け`,
  },
  {
    value: "Simple",
    label: msg`Simple`,
    description: msg`ER SDE や新しいモデル向け`,
  },
  {
    value: "Normal",
    label: msg`Normal`,
    description: msg`基本の減らし方`,
  },
  {
    value: "Beta",
    label: msg`Beta`,
    description: msg`メリハリのある仕上がり`,
  },
]

const SCHEDULER_SUFFIXES = [
  "Karras",
  "Exponential",
  "SGM Uniform",
  "Simple",
  "Normal",
  "Beta",
]

const lower = (value: string) => value.trim().toLowerCase()

/**
 * 画面で選ぶサンプラー名にそろえる（「DPM++ 2M Karras」のような昔の名前は末尾を外す。生成結果は今までと同じ）
 */
export const toGenerationSamplerOptionValue = (
  value: string | null | undefined,
) => {
  let name = (value ?? "").trim()
  for (const suffix of SCHEDULER_SUFFIXES) {
    if (lower(name).endsWith(` ${lower(suffix)}`)) {
      name = name.slice(0, -suffix.length - 1).trim()
      break
    }
  }
  const found = GENERATION_SAMPLER_OPTIONS.find(
    (option) => lower(option.value) === lower(name),
  )
  return found?.value ?? DEFAULT_GENERATION_SAMPLER
}

/**
 * Schedule type をそろえる。知らない値は null（自動）
 */
export const toGenerationSchedulerValue = (
  value: string | null | undefined,
) => {
  if (!value) return null
  const found = GENERATION_SCHEDULER_OPTIONS.find(
    (option) => option.value !== null && lower(option.value) === lower(value),
  )
  return found?.value ?? null
}

export const MIN_GENERATION_SCALE = 1
export const MAX_GENERATION_SCALE = 15

/**
 * CFG がこれより小さいと、turbo・lightning 系でないモデルでは絵が崩れやすい
 */
export const LOW_GENERATION_SCALE = 4

export type GenerationSettingsPreset = {
  id: string
  label: MessageDescriptor
  description: MessageDescriptor
  scale: number
  steps: number
  sampler: string
  scheduler: string | null
}

export const GENERATION_SETTINGS_PRESETS: GenerationSettingsPreset[] = [
  {
    id: "standard",
    label: msg`標準`,
    description: msg`ふつうのモデルはこれで大丈夫です`,
    scale: 7,
    steps: 20,
    sampler: DEFAULT_GENERATION_SAMPLER,
    scheduler: null,
  },
  {
    // ふつうのモデルを少ない回数で。Illustrious 系で 28 回と見比べてほぼ同じ絵（線・色が少しあっさり）。
    // 1 枚の GPU 時間は 20 回の約 6 割・28 回の約 4 割（顔の修正も同じ割合で短くなる）
    id: "fast",
    label: msg`高速`,
    description: msg`12回で速く描きます。細かい描き込みは少し控えめになります`,
    scale: 6,
    steps: 12,
    sampler: DEFAULT_GENERATION_SAMPLER,
    scheduler: null,
  },
  {
    id: "turbo",
    label: msg`turbo・lightning 用`,
    description: msg`少ない回数で描く専用モデル（名前に turbo・lightning・DMD などが付くもの）向け`,
    scale: 1,
    steps: 8,
    sampler: "Euler",
    scheduler: "SGM Uniform",
  },
]

type GenerationRecommendedSettings = {
  sampler: string | null
  scheduler: string | null
  cfgScale: number | null
  steps: number | null
  clipSkip: number | null
}

/**
 * おすすめ設定を短い文にする（例: ER SDE・Simple・CFG 1・Steps 8）
 */
export const describeRecommendedSettings = (
  settings: GenerationRecommendedSettings,
) => {
  return [
    settings.sampler,
    settings.scheduler,
    settings.cfgScale !== null ? `CFG ${settings.cfgScale}` : null,
    settings.steps !== null ? `Steps ${settings.steps}` : null,
    settings.clipSkip !== null ? `Clip skip ${settings.clipSkip}` : null,
  ]
    .filter((v): v is string => v !== null && v !== "")
    .join("・")
}
