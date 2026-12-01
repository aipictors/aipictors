import { describe, expect, it } from "bun:test"
import {
  findRepresentativeModel,
  REPRESENTATIVE_GENRES,
} from "~/routes/($lang).generation._index/utils/representative-models"

const models = [
  { id: "1", name: "realcartoon3d_v14.safetensors [6ac3a48031]", type: "SD1" },
  {
    id: "2",
    name: "visionaryIllustrious_v3.safetensors [9fb03883f2]",
    type: "SDXL",
  },
  {
    id: "3",
    name: "beretMixReal_v120VAE.safetensors [db863c7d2d]",
    type: "SDXL",
  },
]

describe("findRepresentativeModel", () => {
  it("登録されている代表モデルを返す", () => {
    expect(findRepresentativeModel("illustration", models)?.id).toBe("2")
    expect(findRepresentativeModel("real", models)?.id).toBe("3")
    expect(findRepresentativeModel("semi-real", models)?.id).toBe("1")
  })
  it("なければ null", () => {
    expect(findRepresentativeModel("real", [])).toBeNull()
    expect(REPRESENTATIVE_GENRES).toHaveLength(6)
  })
})
