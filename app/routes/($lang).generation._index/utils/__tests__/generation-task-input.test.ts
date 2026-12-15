import { describe, expect, test } from "bun:test"
import { config as appConfig } from "~/config"
import type { GenerationConfigState } from "~/routes/($lang).generation._index/machines/models/generation-config-state"
import {
  convertToGeminiImageSize,
  toFluxTaskInput,
  toGeminiTaskInput,
  toGenerationSteps,
  toImageGenerationTaskInput,
  toReservedTaskInput,
} from "~/routes/($lang).generation._index/utils/generation-task-input"

const config = {
  vae: null,
  promptText: "prompt",
  negativePromptText: "negative",
  languageUsedForPrompt: "jp",
  steps: 20,
  scale: 7,
  sampler: "sampler",
  clipSkip: 2,
  sizeType: "SD1_512_512",
  i2iDenoisingStrengthSize: 0.5,
  controlNetWeight: 0.5,
  controlNetModel: "model",
  controlNetModule: "module",
  upscaleSize: 2,
} as unknown as GenerationConfigState

describe("convertToGeminiImageSize", () => {
  test("サイズを変換する。知らないものは 1024 の正方形", () => {
    expect(convertToGeminiImageSize("SD3_512_512")).toBe("SQUARE_512")
    expect(convertToGeminiImageSize("SD5_768_768")).toBe("SQUARE_768")
    expect(convertToGeminiImageSize("SD3_1216_832")).toBe("LANDSCAPE")
    expect(convertToGeminiImageSize("SD5_720_1280")).toBe("PORTRAIT")
    expect(convertToGeminiImageSize("unknown")).toBe("SQUARE_1024")
  })
})

describe("toGenerationSteps", () => {
  const { imageGenerationMaxSteps, imageGenerationMinSteps } =
    appConfig.generationFeature

  test("範囲の中はそのまま、外は上限", () => {
    expect(toGenerationSteps(imageGenerationMinSteps)).toBe(
      imageGenerationMinSteps,
    )
    expect(toGenerationSteps(imageGenerationMaxSteps + 1)).toBe(
      imageGenerationMaxSteps,
    )
    expect(toGenerationSteps(imageGenerationMinSteps - 1)).toBe(
      imageGenerationMaxSteps,
    )
  })
})

describe("toGeminiTaskInput", () => {
  const model = (modelName: string) =>
    toGeminiTaskInput({
      sizeType: "SD3_512_512",
      modelName,
      prompt: "p",
      i2iFileUrl: "",
    }).model

  test("名前でモデルを選ぶ", () => {
    expect(model("Gemini 3.1")).toBe("GEMINI_31_FLASH_IMAGE_PREVIEW")
    expect(model("GeminiNanoBanana2")).toBe("GEMINI_31_FLASH_IMAGE_PREVIEW")
    expect(model("Nano Banana 2")).toBe("GEMINI_31_FLASH_IMAGE_PREVIEW")
    expect(model("Gemini 2.5")).toBe("GEMINI_25_FLASH_IMAGE")
  })

  test("画像がなければ null", () => {
    const input = toGeminiTaskInput({
      sizeType: "SD3_512_512",
      modelName: "m",
      prompt: "p",
      i2iFileUrl: "",
    })
    expect(input.imageUrl).toBeNull()
    expect(input.size).toBe("SQUARE_512")
    expect(input.prompt).toBe("p")
  })
})

describe("toImageGenerationTaskInput", () => {
  test("1 回で作る枚数と画像を送る", () => {
    const input = toImageGenerationTaskInput({
      config,
      scheduler: "Automatic",
      modelName: "m",
      prompt: "p",
      seed: 3,
      imagesPerRequest: 4,
      generationType: "IMAGE_TO_IMAGE",
      i2iFileUrl: "https://example.com/i.png",
      controlNetImageUrl: null,
    })
    expect(input.count).toBe(4)
    expect(input.vae).toBe("")
    expect(input.isPromptGenerationEnabled).toBe(true)
    expect(input.type).toBe("IMAGE_TO_IMAGE")
    expect(input.t2tImageUrl).toBe("https://example.com/i.png")
    expect(input.t2tDenoisingStrengthSize).toBe("0.5")
    expect(input.controlNetWeight).toBe(0.5)
    expect(input.scheduler).toBe("Automatic")
  })
  test("写真への合成: マスクと細かい指定は、あるときだけ送る", () => {
    const props = {
      config,
      scheduler: "Automatic",
      modelName: "m",
      prompt: "p",
      seed: 3,
      imagesPerRequest: 1,
      generationType: "INPAINTING",
      i2iFileUrl: "https://example.com/i.png",
      controlNetImageUrl: null,
    }
    const withOptions = toImageGenerationTaskInput({
      ...props,
      inpaintInput: {
        maskUrl: "https://example.com/m.png",
        fill: "1",
        options: { maskBlur: 16, padding: 32 },
      },
    })
    expect(withOptions.t2tMaskImageUrl).toBe("https://example.com/m.png")
    expect(withOptions.t2tInpaintingFillSize).toBe("1")
    expect(JSON.parse(String(withOptions.inpaintOptionsJson))).toEqual({
      maskBlur: 16,
      padding: 32,
    })
    const plain = toImageGenerationTaskInput({
      ...props,
      inpaintInput: { maskUrl: "u", fill: "1", options: null },
    })
    expect("inpaintOptionsJson" in plain).toBe(false)
  })
})

describe("toReservedTaskInput", () => {
  test("1 枚ずつ文字から生成する", () => {
    const input = toReservedTaskInput({
      config,
      scheduler: null,
      modelName: "m",
      seed: 1,
      controlNetImageUrl: "cn",
    })
    expect(input.count).toBe(1)
    expect(input.type).toBe("TEXT_TO_IMAGE")
    expect(input.prompt).toBe("prompt")
    expect(input.controlNetImageUrl).toBe("cn")
  })

  test("重みが 0 や未設定なら null", () => {
    const input = toReservedTaskInput({
      config: { ...config, controlNetWeight: null } as GenerationConfigState,
      scheduler: null,
      modelName: "m",
      seed: 1,
      controlNetImageUrl: null,
    })
    expect(input.controlNetWeight).toBeNull()
  })
})

describe("toFluxTaskInput", () => {
  test("モデル名とプロンプトを送る", () => {
    const input = toFluxTaskInput({
      config,
      modelName: "flux.1 pro",
      prompt: "p",
      seed: 9,
    })
    expect(input).toMatchObject({
      count: 1,
      prompt: "p",
      seed: 9,
      modelName: "flux.1 pro",
      negativePrompt: "negative",
    })
  })

  test("CFG が小数でも整数にして送る（Flux の入力は整数）", () => {
    const input = toFluxTaskInput({
      config: { ...config, scale: 7.5 },
      modelName: "flux.1 pro",
      prompt: "p",
      seed: 9,
    })
    expect(input.scale).toBe(8)
  })
})

describe("CFG の小数", () => {
  test("通常の生成には 0.1 刻みの値をそのまま送る", () => {
    const input = toImageGenerationTaskInput({
      config: { ...config, scale: 4.3 },
      scheduler: null,
      modelName: "model.safetensors",
      seed: 1,
      controlNetImageUrl: null,
      prompt: "1girl",
      imagesPerRequest: 1,
    } as never)
    expect(input.scale).toBe(4.3)
  })
})

describe("背景の透過", () => {
  const base = {
    config,
    scheduler: null,
    modelName: "model.safetensors",
    seed: 1,
    controlNetImageUrl: null,
  }

  test("オンのときだけ送り、背景の補助をプロンプトに足す", () => {
    const on = toImageGenerationTaskInput({
      ...base,
      prompt: "1girl",
      imagesPerRequest: 1,
      generationType: "TEXT_TO_IMAGE",
      i2iFileUrl: "",
      transparentBackground: true,
    })
    expect(on.isTransparentBackgroundEnabled).toBe(true)
    expect(on.prompt).toBe("1girl, simple background, white background")

    const off = toImageGenerationTaskInput({
      ...base,
      prompt: "1girl",
      imagesPerRequest: 1,
      generationType: "TEXT_TO_IMAGE",
      i2iFileUrl: "",
    })
    expect("isTransparentBackgroundEnabled" in off).toBe(false)
    expect(off.prompt).toBe("1girl")
  })

  test("予約生成でも同じ", () => {
    const on = toReservedTaskInput({ ...base, transparentBackground: true })
    expect(on.isTransparentBackgroundEnabled).toBe(true)
    expect(on.prompt).toBe("prompt, simple background, white background")
    const off = toReservedTaskInput(base)
    expect("isTransparentBackgroundEnabled" in off).toBe(false)
  })
})
