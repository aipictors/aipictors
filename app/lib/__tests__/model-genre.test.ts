import { describe, expect, it } from "bun:test"
import {
  classifyModelGenre,
  isR18Genre,
  isR18OnlyModelName,
  matchesModelGenre,
} from "~/lib/model-genre"

describe("classifyModelGenre", () => {
  it("カテゴリから分ける", () => {
    expect(
      classifyModelGenre({ name: "a", category: "ILLUSTRATION_GIRL" }),
    ).toBe("illustration")
    expect(classifyModelGenre({ name: "a", category: "BIKINI_MODEL" })).toBe(
      "real",
    )
    expect(classifyModelGenre({ name: "a", category: "BACKGROUND" })).toBe(
      "background",
    )
    expect(classifyModelGenre({ name: "a", category: "ANIMAL" })).toBe("other")
    expect(classifyModelGenre({ name: "a", category: "FIGURE" })).toBe("other")
  })
  it("名前で上書きする", () => {
    expect(
      classifyModelGenre({
        name: "realcartoon3d_v14.safetensors [6ac3a48031]",
        category: "ILLUSTRATION_GIRL",
      }),
    ).toBe("semi-real")
    expect(
      classifyModelGenre({
        name: "hotarubreedTypeASemi_v10.safetensors",
        category: "ILLUSTRATION_GIRL",
      }),
    ).toBe("semi-real")
  })
  it("FLUX・Gemini は その他", () => {
    expect(classifyModelGenre({ name: "flux.1 pro", type: "FLUX" })).toBe(
      "other",
    )
  })
})

describe("matchesModelGenre / R18", () => {
  it("R18 は名前の表で判定する", () => {
    expect(
      matchesModelGenre(
        { name: "oneObsession_15Noobai.safetensors [x]" },
        "r18-illustration",
      ),
    ).toBe(true)
    expect(
      matchesModelGenre({ name: "ProfiteroleMix" }, "r18-illustration"),
    ).toBe(false)
    expect(isR18Genre("r18-real")).toBe(true)
    expect(isR18Genre("real")).toBe(false)
  })
})

describe("isR18OnlyModelName / 新モデルのジャンル", () => {
  it("R18 専用のモデルだけ true", () => {
    expect(
      isR18OnlyModelName("unholyDesireMix_v9.safetensors [799831ee75]"),
    ).toBe(true)
    expect(
      isR18OnlyModelName("cyberIllustrious_v12.safetensors [1b0c37e09f]"),
    ).toBe(true)
    expect(isR18OnlyModelName("beretMixReal_v120VAE.safetensors")).toBe(false)
  })
  it("CyberRealistic XL はリアル、Semi-Real MM はセミリアル", () => {
    expect(
      classifyModelGenre({
        name: "cyberRealisticXL_v10.safetensors [x]",
        category: "ILLUSTRATION_GIRL",
      }),
    ).toBe("real")
    expect(
      classifyModelGenre({
        name: "semiRealMM_v5.safetensors [x]",
        category: "ILLUSTRATION_GIRL",
      }),
    ).toBe("semi-real")
  })
})

describe("isR18OnlyModelName の表示名", () => {
  it("表示名・hash 付きの名前でも判定する", () => {
    expect(isR18OnlyModelName("Unholy Desire Mix v9 (R18)")).toBe(true)
    expect(isR18OnlyModelName("CyberIllustrious v12 (R18)")).toBe(true)
    expect(isR18OnlyModelName("unholyDesireMix_v9")).toBe(true)
    expect(isR18OnlyModelName("CyberRealistic XL v10")).toBe(false)
    expect(isR18OnlyModelName(null)).toBe(false)
  })
})

describe("classifyCommunityModelGenre", () => {
  it("タグ・baseModel・R18 から推定する", async () => {
    const { classifyCommunityModelGenre: c } = await import("~/lib/model-genre")
    expect(c({ name: "x", tags: ["realistic"], baseModel: "SDXL" })).toBe("real")
    expect(c({ name: "x", tags: [], baseModel: "ILLUSTRIOUS" })).toBe("illustration")
    expect(c({ name: "x", tags: [], baseModel: "OTHER" })).toBe("other")
    expect(c({ name: "x", tags: ["背景"], baseModel: "SDXL" })).toBe("background")
    expect(c({ name: "x", tags: [], rating: "R18", baseModel: "PONY" })).toBe("r18-illustration")
    expect(c({ name: "x", tags: ["photo"], rating: "R18" })).toBe("r18-real")
  })
})
