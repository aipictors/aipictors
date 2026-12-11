import { describe, expect, test } from "bun:test"
import {
  isGenerationNoiseSupportedModel,
  toGenerationNoiseInput,
  toRestoredGenerationNoise,
} from "~/routes/($lang).generation._index/utils/generation-noise"

describe("ノイズ法", () => {
  test("SDXL 系だけで使える（SD1.5・DiT・Gemini は使わない）", () => {
    expect(isGenerationNoiseSupportedModel({ modelType: "SDXL", modelName: "oneObsession_15Noobai" })).toBe(true)
    expect(isGenerationNoiseSupportedModel({ modelType: "SD1", modelName: "ProfiteroleMix" })).toBe(false)
    expect(isGenerationNoiseSupportedModel({ modelType: "SDXL", modelName: "z_image_turbo" })).toBe(false)
    expect(isGenerationNoiseSupportedModel({ modelType: "GEMINI", modelName: "Gemini 3.1" })).toBe(false)
  })

  test("通常の生成で種類を選んでいるときだけ送る。強さは 0.5〜0.95", () => {
    const base = { preset: "cool" as const, strength: 0.78, generationType: "TEXT_TO_IMAGE", modelType: "SDXL", modelName: "animagineXL40_v4Opt" }
    expect(toGenerationNoiseInput(base)).toEqual({ noisePreset: "cool", noiseStrength: 0.78 })
    expect(toGenerationNoiseInput({ ...base, strength: 0.2 })).toEqual({ noisePreset: "cool", noiseStrength: 0.5 })
    expect(toGenerationNoiseInput({ ...base, preset: null })).toEqual({})
    expect(toGenerationNoiseInput({ ...base, generationType: "IMAGE_TO_IMAGE" })).toEqual({})
    expect(toGenerationNoiseInput({ ...base, modelType: "SD1" })).toEqual({})
  })
})

describe("履歴の設定の再利用とノイズ法", () => {
  const sdxl = { name: "animagineXL40_v4Opt", type: "SDXL" }
  test("履歴にノイズ法があれば、その種類と強さに戻す", () => {
    expect(toRestoredGenerationNoise({ noisePreset: "warm", noiseStrength: 0.68, generationType: "TEXT_TO_IMAGE", model: sdxl })).toEqual({ preset: "warm", strength: 0.68 })
    expect(toRestoredGenerationNoise({ noisePreset: "mono", noiseStrength: null, model: sdxl })).toEqual({ preset: "mono", strength: 0.78 })
  })
  test("ノイズ法を使えるモデルの通常の生成で使っていなければ「なし」にする", () => {
    expect(toRestoredGenerationNoise({ noisePreset: null, noiseStrength: null, generationType: "TEXT_TO_IMAGE", model: sdxl })).toEqual({ preset: null })
  })
  test("ノイズ法の項目がない・使えないモデル・画像から生成のときは今の選択のまま", () => {
    expect(toRestoredGenerationNoise({ generationType: "TEXT_TO_IMAGE", model: sdxl })).toBeNull()
    expect(toRestoredGenerationNoise({ noisePreset: null, generationType: "TEXT_TO_IMAGE", model: { name: "ProfiteroleMix", type: "SD1" } })).toBeNull()
    expect(toRestoredGenerationNoise({ noisePreset: null, generationType: "IMAGE_TO_IMAGE", model: sdxl })).toBeNull()
  })
})
