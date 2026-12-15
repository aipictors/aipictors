import { describe, expect, test } from "bun:test"
import {
  calcGenerationModelCoinCost,
  normalizeCoinSummary,
  toGenerationCoinBalance,
} from "~/routes/($lang).generation._index/utils/generation-submit-coin"

const cost = (
  modelKey: string,
  overrides: Partial<Parameters<typeof calcGenerationModelCoinCost>[0]> = {},
) =>
  calcGenerationModelCoinCost({
    modelKey,
    modelType: "SD1",
    generationType: "TEXT_TO_IMAGE",
    upscaleSize: null,
    ...overrides,
  })

describe("calcGenerationModelCoinCost", () => {
  test("通常のモデルは 10", () => {
    expect(cost("model")).toBe(10)
  })

  test("高解像度は 2 倍", () => {
    expect(cost("model", { upscaleSize: 2 })).toBe(20)
    expect(cost("model", { upscaleSize: 1 })).toBe(10)
  })

  test("画像から生成は 50（高解像度でも変わらない）", () => {
    expect(cost("model", { generationType: "IMAGE_TO_IMAGE" })).toBe(50)
    expect(
      cost("model", { generationType: "IMAGE_TO_IMAGE", upscaleSize: 2 }),
    ).toBe(50)
  })

  test("FLUX はモデルで決まる（大文字小文字は問わない）", () => {
    expect(cost("flux.1 schnell")).toBe(30)
    expect(cost("FLUX.1 PRO")).toBe(50)
  })

  test("Gemini は 3.1 と Nano Banana 2 が 100、それ以外は 50", () => {
    expect(cost("gemini-2.5-flash-image")).toBe(50)
    expect(cost("gemini-3.1-flash-image-preview")).toBe(100)
    expect(cost("GeminiNanoBanana2")).toBe(100)
    expect(cost("other", { modelType: "GEMINI" })).toBe(50)
  })
})

describe("normalizeCoinSummary", () => {
  const summary = {
    freeBalance: 10,
    premiumBalance: 20,
    totalBalance: 999,
    granted: false,
    grantedFreeCoins: 0,
    grantedPremiumCoins: 0,
  }

  test("null はそのまま", () => {
    expect(normalizeCoinSummary(null)).toBeNull()
  })

  test("合計は足し直す", () => {
    expect(normalizeCoinSummary(summary)?.totalBalance).toBe(30)
  })

  test("マイナスは 0 にする", () => {
    const result = normalizeCoinSummary({ ...summary, freeBalance: -5 })
    expect(result?.freeBalance).toBe(0)
    expect(result?.totalBalance).toBe(20)
  })
})

describe("toGenerationCoinBalance", () => {
  test("生成にプレミアムコインを使わない設定ならフリーコインだけで数える", () => {
    const summary = { freeBalance: 30, totalBalance: 530 }
    expect(toGenerationCoinBalance(summary, true)).toBe(30)
    expect(toGenerationCoinBalance(summary, false)).toBe(530)
  })
})

describe("生成時間のかかるモデルは倍率がかかる", () => {
  test("MOSS Image は 60、Z-Image Turbo は 30、Jib Mix Moss は 20", () => {
    expect(cost("moss_image")).toBe(60)
    expect(cost("moss_image.safetensors")).toBe(60)
    expect(cost("z_image_turbo")).toBe(30)
    expect(cost("moss_jibmix_v3")).toBe(20)
    expect(cost("moss_image", { upscaleSize: 2 })).toBe(120)
    expect(cost("moss_jibmix_v3", { upscaleSize: 2 })).toBe(40)
  })

  test("みんなのモデルはベースモデルで見る", () => {
    expect(cost("moss_image", { userCheckpointBaseModel: "SDXL" })).toBe(10)
    expect(cost("animagine-xl", { userCheckpointBaseModel: "MOSS" })).toBe(60)
  })

  test("ほかのモデル・画像から生成は今までどおり", () => {
    expect(cost("animaPencilXL_v310")).toBe(10)
    expect(cost("moss_image", { generationType: "IMAGE_TO_IMAGE" })).toBe(50)
  })
})

describe("ステップ数のコイン（サーバーと同じ。30 まではそのまま）", () => {
  const base = {
    modelType: "SDXL",
    generationType: "TEXT_TO_IMAGE" as const,
    upscaleSize: null,
  }
  test("31〜50 段は 1 枚のコイン × 段数 / 30 を切り上げ", () => {
    const cost = (modelKey: string, steps: number, user?: string) =>
      calcGenerationModelCoinCost({
        ...base,
        modelKey,
        steps,
        userCheckpointBaseModel: user ?? null,
      })
    expect(cost("animagine_xl", 30)).toBe(10)
    expect(cost("animagine_xl", 40)).toBe(14)
    expect(cost("animagine_xl", 50)).toBe(17)
    expect(cost("user/abc", 50, "MOSS")).toBe(100)
    expect(cost("moss_image", 50)).toBe(80)
    expect(cost("z_image_turbo", 50)).toBe(30)
    expect(cost("moss_jibmix_v3", 50)).toBe(20)
  })
})
