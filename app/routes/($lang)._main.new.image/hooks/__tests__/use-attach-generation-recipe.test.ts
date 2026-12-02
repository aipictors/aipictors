import { describe, expect, test } from "bun:test"
import { findFirstGenerationResult } from "~/routes/($lang)._main.new.image/hooks/use-attach-generation-recipe"
import {
  buildGenerationRecipe,
  parseGenerationRecipe,
} from "~/routes/($lang).generation._index/utils/generation-recipe"

const result = (nanoid: string) => ({
  nanoid,
  model: { id: "12", type: "SDXL" },
  steps: 25,
  sampler: "Euler a",
  scheduler: null,
  scale: 7,
  vae: "sdxl_vae.safetensors",
  clipSkip: 2,
  prompt: "1girl",
  negativePrompt: "lowres",
  seed: 123,
  sizeType: "SD1_768_768",
  width: 832,
  height: 1216,
  userCheckpointModelId: null,
  thumbnailUrl: "https://example.com/t.webp",
})

describe("findFirstGenerationResult", () => {
  test("作品の並びで先頭の、読み込めている生成履歴を選ぶ", () => {
    const found = findFirstGenerationResult(
      ["missing", "b", "a"],
      [result("a"), result("b")],
    )
    expect(found?.nanoid).toBe("b")
  })

  test("生成履歴から投稿していなければ null", () => {
    expect(findFirstGenerationResult([], [result("a")])).toBeNull()
  })
})

describe("buildGenerationRecipe", () => {
  test("投稿画面の生成結果からも、URL で開ける形の構成を作れる", () => {
    const recipe = buildGenerationRecipe(result("a"), null)
    expect(recipe.kind).toBe("generation")
    expect(recipe.config.vae).toBe("sdxl_vae")
    // 幅・高さを指定した生成は、そのサイズで開く
    expect(recipe.config.sizeType).not.toBe("SD1_768_768")
    expect(parseGenerationRecipe(recipe)).not.toBeNull()
  })

  test("3D スタジオのシーンが残っていればスタジオの構成にする", () => {
    const recipe = buildGenerationRecipe(result("a"), { sceneJson: "{}" })
    expect(recipe.kind).toBe("studio")
    expect(recipe.sceneJson).toBe("{}")
  })
})
