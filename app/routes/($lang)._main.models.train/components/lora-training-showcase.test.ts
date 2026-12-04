import { describe, expect, test } from "bun:test"
import { LORA_SHOWCASE_TRAIN_IMAGES } from "~/routes/($lang)._main.models.train/components/lora-training-showcase"

describe("LoRA 学習の例の素材", () => {
  test("学習画像は 4〜6 枚で、運営の assets の WebP を指す", () => {
    expect(LORA_SHOWCASE_TRAIN_IMAGES.length).toBeGreaterThanOrEqual(4)
    expect(LORA_SHOWCASE_TRAIN_IMAGES.length).toBeLessThanOrEqual(6)
    for (const src of LORA_SHOWCASE_TRAIN_IMAGES) {
      expect(src).toMatch(
        /^https:\/\/assets\.aipictors\.com\/lora-training\/showcase\/.+\.webp$/,
      )
    }
  })
})
