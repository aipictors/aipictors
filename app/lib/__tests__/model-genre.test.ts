import { describe, expect, it } from "bun:test"
import {
  classifyModelGenre,
  isR18Genre,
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
