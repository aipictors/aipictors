import { describe, expect, test } from "bun:test"
import { getGenerationModelSeconds } from "~/routes/($lang).generation._index/utils/generation-model-seconds"

describe("getGenerationModelSeconds", () => {
  test("時間のかかるモデルは個別の秒数", () => {
    expect(getGenerationModelSeconds({ modelName: "z_image_turbo" })).toBe(80)
    expect(getGenerationModelSeconds({ modelName: "moss_image" })).toBe(160)
    expect(getGenerationModelSeconds({ modelName: "moss_jibmix_v3" })).toBe(45)
    expect(
      getGenerationModelSeconds({
        modelName: "user/abc.safetensors",
        userCheckpointBaseModel: "MOSS",
      }),
    ).toBe(175)
  })

  test("SD1.5・SDXL は種類ごとの目安、外部のモデルは出さない", () => {
    expect(
      getGenerationModelSeconds({
        modelName: "tanemomix_v5",
        modelType: "SDXL",
      }),
    ).toBe(25)
    expect(
      getGenerationModelSeconds({
        modelName: "lametta_v1745_fp16",
        modelType: "SD1",
      }),
    ).toBe(10)
    expect(
      getGenerationModelSeconds({
        modelName: "Gemini 3.1",
        modelType: "GEMINI",
      }),
    ).toBeNull()
    expect(
      getGenerationModelSeconds({ modelName: "flux.1 pro", modelType: "FLUX" }),
    ).toBeNull()
  })
})
