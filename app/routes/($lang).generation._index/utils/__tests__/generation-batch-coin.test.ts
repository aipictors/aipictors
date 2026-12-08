import { describe, expect, test } from "bun:test"
import {
  calcBatchGenerationCoinCost,
  isBatchCoinDiscountModel,
} from "~/routes/($lang).generation._index/utils/generation-submit-coin"

describe("calcBatchGenerationCoinCost（2 枚目以降 2 割引。サーバーと同じ）", () => {
  const cost = (perImageCoinCost: number, imagesPerRequest: number) =>
    calcBatchGenerationCoinCost({ perImageCoinCost, imagesPerRequest })

  test("1 枚は割引なし、2〜4 枚は 2 枚目から 8 割", () => {
    expect([1, 2, 3, 4].map((n) => cost(10, n))).toEqual([10, 18, 26, 34])
    expect(cost(60, 4)).toBe(204)
  })

  test("割引しないモデルは枚数分そのまま", () => {
    expect(
      calcBatchGenerationCoinCost({
        perImageCoinCost: 50,
        imagesPerRequest: 2,
        isDiscount: false,
      }),
    ).toBe(100)
  })

  test("Gemini・Flux は割引しない", () => {
    expect(
      isBatchCoinDiscountModel({
        modelKey: "GeminiNanoBanana",
        modelType: "GEMINI",
      }),
    ).toBe(false)
    expect(
      isBatchCoinDiscountModel({ modelKey: "flux.1 pro", modelType: "FLUX" }),
    ).toBe(false)
    expect(
      isBatchCoinDiscountModel({
        modelKey: "moss_image.safetensors",
        modelType: "SDXL",
      }),
    ).toBe(true)
  })
})
