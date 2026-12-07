import { describe, expect, test } from "bun:test"
import {
  officialModelRank,
  sortOfficialModels,
} from "~/lib/official-model-order"

const model = (id: string, name: string, type = "SDXL") => ({ id, name, type })

describe("sortOfficialModels", () => {
  test("MOSS などの新世代が上、ProfiteroleMix は下になる", () => {
    const sorted = sortOfficialModels([
      model("1", "ProfiteroleMix.safetensors [e56958149c]", "SD1"),
      model("665", "animagine-xl-3.0.safetensors [1449e5b0b9]"),
      model("796", "hassakuV3_4.safetensors [1618edb443]"),
      model("733", "moss_image.safetensors"),
      model("22", "SD2Scream_v20.safetensors [9771ad4f0e]", "SD2"),
    ])
    expect(sorted.map((item) => item.id)).toEqual([
      "733",
      "796",
      "665",
      "22",
      "1",
    ])
  })

  test("長い名前の方に合わせる（milktea_v2 と milktea）", () => {
    expect(
      officialModelRank(model("700", "milktea_v2.safetensors", "SD1")),
    ).toBeLessThan(officialModelRank(model("15", "milktea.safetensors", "SD1")))
    expect(
      officialModelRank(model("729", "GeminiNanoBanana2", "GEMINI")),
    ).toBeLessThan(
      officialModelRank(model("728", "GeminiNanoBanana", "GEMINI")),
    )
  })

  test("一覧にない新しい SDXL は定番より上、SD1.5 は一番下", () => {
    const sorted = sortOfficialModels([
      model("1", "ProfiteroleMix.safetensors", "SD1"),
      model("900", "unknownSD15.safetensors", "SD1"),
      model("665", "animagine-xl-3.0.safetensors"),
      model("901", "brandNewIllustrious.safetensors"),
      model("796", "hassakuV3_4.safetensors"),
    ])
    expect(sorted.map((item) => item.id)).toEqual([
      "796",
      "901",
      "665",
      "1",
      "900",
    ])
  })
})
