import { describe, expect, it } from "bun:test"
import { classifyModelGenre } from "~/lib/model-genre"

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
