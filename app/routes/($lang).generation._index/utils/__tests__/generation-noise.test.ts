import { describe, expect, test } from "bun:test"
import {
  isGenerationNoiseSupportedModel,
  toGenerationNoiseInput,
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
