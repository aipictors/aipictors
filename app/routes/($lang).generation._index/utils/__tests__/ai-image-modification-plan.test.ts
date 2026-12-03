import { describe, expect, test } from "bun:test"
import {
  canUseAiImageModification,
  isAiImageModificationPlanError,
} from "~/routes/($lang).generation._index/utils/ai-image-modification-plan"

describe("ai-image-modification-plan", () => {
  test("無料（プランなし）は使えず、ライト以上は使える", () => {
    expect(canUseAiImageModification(null)).toBe(false)
    expect(canUseAiImageModification("")).toBe(false)
    expect(canUseAiImageModification("LITE")).toBe(true)
    expect(canUseAiImageModification("STANDARD")).toBe(true)
    expect(canUseAiImageModification("PREMIUM")).toBe(true)
  })

  test("サーバーのプラン制限のエラーを見分ける", () => {
    expect(
      isAiImageModificationPlanError(
        "Gemini Nano Banana / Gemini Nano Banana 2 はLite / Standard / Premiumプラン限定です。",
      ),
    ).toBe(true)
    expect(isAiImageModificationPlanError("残り枚数が不足しています")).toBe(
      false,
    )
    expect(isAiImageModificationPlanError(undefined)).toBe(false)
  })
})
