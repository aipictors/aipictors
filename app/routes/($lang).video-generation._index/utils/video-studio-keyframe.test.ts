import { describe, expect, test } from "bun:test"
import {
  findStudioModel,
  studioKeyframeCoins,
  studioKeyframeSizeType,
  studioSceneSeed,
  toStudioKeyframeInput,
} from "~/routes/($lang).video-generation._index/utils/video-studio-keyframe"

const models = [
  { id: "1", name: "someOther_v1.safetensors", type: "SDXL" },
  { id: "2", name: "visionaryIllustrious_v3.safetensors", type: "SDXL" },
  { id: "3", name: "beretMixReal_v120VAE.safetensors", type: "SDXL" },
]

describe("長い動画のシーンの絵", () => {
  test("画風から代表モデルを選ぶ（登録されている最初のもの）", () => {
    expect(findStudioModel("illustration", models)?.id).toBe("2")
    expect(findStudioModel("real", models)?.id).toBe("3")
    expect(findStudioModel("semi-real", models)).toBeNull()
  })

  test("絵は動画と同じ縦横（16:9・9:16 は幅・高さで指定）", () => {
    const model = models[1]
    const wide = toStudioKeyframeInput({
      model,
      genre: "illustration",
      aspect: "16:9",
      imagePrompt: "1girl, street",
      seed: 5,
    })
    expect("width" in wide && wide.width).toBe(1344)
    expect("height" in wide && wide.height).toBe(768)
    expect("sizeType" in wide).toBe(false)
    const tall = toStudioKeyframeInput({
      model,
      genre: "illustration",
      aspect: "2:3",
      imagePrompt: "1girl",
      seed: 5,
    })
    expect("sizeType" in tall && tall.sizeType).toBe("SD3_832_1216")
    expect(studioKeyframeSizeType("9:16")).toBe("CUSTOM_768_1344")
  })

  test("品質タグを前に足し、ネガティブは全年齢向け（nsfw 入り）・1 枚・文章から", () => {
    const input = toStudioKeyframeInput({
      model: models[1],
      genre: "illustration",
      aspect: "1:1",
      imagePrompt: "silver hair, 1girl, smile",
      seed: 42,
    })
    expect(input.prompt.startsWith("masterpiece, best quality")).toBe(true)
    expect(input.prompt.endsWith("silver hair, 1girl, smile")).toBe(true)
    expect(input.negativePrompt).toContain("nsfw")
    expect(input.count).toBe(1)
    expect(input.type).toBe("TEXT_TO_IMAGE")
    expect(input.model).toBe("visionaryIllustrious_v3.safetensors")
    expect(input.vae).toBe("sdxl_vae")
    expect(input.seed).toBe(42)
  })

  test("リアルはモデルごとのおすすめ設定", () => {
    const input = toStudioKeyframeInput({
      model: models[2],
      genre: "real",
      aspect: "16:9",
      imagePrompt: "a woman walking",
      seed: 1,
    })
    expect(input.prompt).toContain("photorealistic")
  })

  test("コインは生成ボタンと同じ計算（正の数）", () => {
    expect(
      studioKeyframeCoins({
        model: models[1],
        genre: "illustration",
        aspect: "16:9",
      }),
    ).toBeGreaterThan(0)
  })

  test("同じ作品のシーンは決まった Seed", () => {
    expect(studioSceneSeed(100, 0)).toBe(100)
    expect(studioSceneSeed(100, 2)).toBe(100 + 2 * 7919)
    expect(studioSceneSeed(2147483646, 1)).toBeLessThan(2147483647)
  })
})
