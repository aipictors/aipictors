import { describe, expect, it } from "bun:test"
import { config } from "~/config"
import {
  getDefaultNegativePrompt,
  SDXL_DEFAULT_NEGATIVE_PROMPTS,
} from "~/routes/($lang).generation._index/utils/get-default-negative-prompt"

describe("getDefaultNegativePrompt", () => {
  it("SDXL は全年齢なら nsfw 入り、R18 表示なら nsfw なし", () => {
    expect(getDefaultNegativePrompt("SDXL")).toContain("nsfw")
    expect(getDefaultNegativePrompt("SDXL", true)).not.toContain("nsfw")
    expect(SDXL_DEFAULT_NEGATIVE_PROMPTS).toContain(
      getDefaultNegativePrompt("SDXL"),
    )
    expect(SDXL_DEFAULT_NEGATIVE_PROMPTS).toContain(
      getDefaultNegativePrompt("SDXL", true),
    )
  })
  it("SD1 などはこれまでどおり", () => {
    expect(getDefaultNegativePrompt("SD1")).toBe("EasyNegative")
    expect(getDefaultNegativePrompt("SD2")).toBe("Mayng")
  })
  it("新規の初期値は SDXL の推奨設定", () => {
    const feature = config.generationFeature
    expect(feature.defaultImageModelId).toBe("788")
    expect(feature.defaultImageModelIds[0]).toBe("788")
    expect(feature.defaultImageModelType).toBe("SDXL")
    expect(feature.defaultSizeType).toBe("SD3_832_1216")
    expect(feature.defaultSamplerValue).toBe("Euler a")
    expect(feature.defaultStepsValue).toBe(28)
    expect(feature.defaultScaleValue).toBe(5)
    expect(feature.defaultVaeValue).toBe("sdxl_vae")
    expect(feature.defaultNegativePromptValue).toBe(
      getDefaultNegativePrompt("SDXL"),
    )
  })
})
