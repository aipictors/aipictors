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
  it("新しい代表モデルが登録されていれば先に選ぶ", () => {
    const withNew = [
      ...models,
      {
        id: "9",
        name: "pieBlueberry_v2.safetensors [0c251b4dca]",
        type: "SDXL",
      },
      {
        id: "10",
        name: "semiRealMM_v5.safetensors [41b1a41b9c]",
        type: "SDXL",
      },
    ]
    expect(findRepresentativeModel("illustration", withNew)?.id).toBe("9")
    expect(findRepresentativeModel("semi-real", withNew)?.id).toBe("10")
  })
  it("なければ null", () => {
    expect(findRepresentativeModel("real", [])).toBeNull()
    expect(REPRESENTATIVE_GENRES).toHaveLength(6)
  })
})
