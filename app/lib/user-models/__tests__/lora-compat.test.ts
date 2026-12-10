import { describe, expect, test } from "bun:test"
import {
  isLoraUsableWith,
  officialCheckpointLoraFamily,
  officialLoraFamily,
  userCheckpointLoraFamily,
  userModelLoraFamily,
} from "~/lib/user-models/lora-compat"

describe("lora-compat", () => {
  test("公式 LoRA は SD1.5 用が基本で、SDXL 用は一覧と名前で見分ける", () => {
    expect(officialLoraFamily("flat1")).toBe("SD1")
    expect(officialLoraFamily("eyecolle_tulip_v100")).toBe("SD1")
    expect(officialLoraFamily("hyperdetailer_v060.safetensors")).toBe("SD1")
    expect(officialLoraFamily("pictorchan_sd15")).toBe("SD1")
    expect(officialLoraFamily("pictorchan_ilxl20")).toBe("SDXL")
    expect(officialLoraFamily("deltamon_beta")).toBe("SDXL")
  })

  test("みんなのモデルはベースモデルで決まり、その他は分からない", () => {
    expect(userModelLoraFamily("SD1.5")).toBe("SD1")
    expect(userModelLoraFamily("ILLUSTRIOUS")).toBe("SDXL")
    expect(userModelLoraFamily("PONY")).toBe("SDXL")
    expect(userModelLoraFamily("OTHER")).toBeNull()
    expect(userModelLoraFamily(null)).toBeNull()
  })

  test("Gemini・FLUX・Z-Image は LoRA を使えない", () => {
    expect(officialCheckpointLoraFamily({ type: "SD1", isDit: false })).toBe(
      "SD1",
    )
    expect(officialCheckpointLoraFamily({ type: "SDXL", isDit: false })).toBe(
      "SDXL",
    )
    expect(officialCheckpointLoraFamily({ type: "SDXL", isDit: true })).toBe(
      "NONE",
    )
    expect(officialCheckpointLoraFamily({ type: "GEMINI", isDit: false })).toBe(
      "NONE",
    )
  })

  test("同じ系統だけ効く。分からないときは null", () => {
    expect(isLoraUsableWith("SD1", "SD1")).toBe(true)
    expect(isLoraUsableWith("SD1", "SDXL")).toBe(false)
    expect(isLoraUsableWith("SDXL", "NONE")).toBe(false)
    expect(isLoraUsableWith(null, "SDXL")).toBeNull()
    expect(isLoraUsableWith("SDXL", null)).toBeNull()
  })
})

describe("MOSS Image のみんなのモデル", () => {
  test("チェックポイントは LoRA を使えない（NONE）", () => {
    expect(userCheckpointLoraFamily("MOSS")).toBe("NONE")
    expect(userCheckpointLoraFamily("ILLUSTRIOUS")).toBe("SDXL")
    expect(userCheckpointLoraFamily("SD1.5")).toBe("SD1")
    expect(userCheckpointLoraFamily("OTHER")).toBe(null)
    expect(isLoraUsableWith("SDXL", userCheckpointLoraFamily("MOSS"))).toBe(
      false,
    )
  })
  test("LoRA の系統としては扱わない", () => {
    expect(userModelLoraFamily("MOSS")).toBe(null)
  })
})

describe("Z-Image の LoRA", () => {
  test("Z-Image Turbo は LoRA 非対応として扱わない（Z-Image 用の LoRA が効く）", async () => {
    const { imageModelLoraFamily } = await import(
      "~/routes/($lang).generation._index/hooks/use-lora-compatibility"
    )
    expect(
      imageModelLoraFamily({ type: "SDXL", name: "z_image_turbo.safetensors" }),
    ).toBeNull()
    expect(imageModelLoraFamily({ type: "SDXL", name: "moss_image" })).toBe(
      "NONE",
    )
  })
})

describe("系統が分からない LoRA（その他）", () => {
  test("どのモデルでも「効かない」とは判定しない（null＝警告しない）", async () => {
    const { isLoraUsableWith, userModelLoraFamily } = await import(
      "~/lib/user-models/lora-compat"
    )
    const family = userModelLoraFamily("OTHER")
    expect(isLoraUsableWith(family, null)).toBeNull()
    expect(isLoraUsableWith(family, "SDXL")).toBeNull()
    expect(isLoraUsableWith("SDXL", "SD1")).toBe(false)
  })
})
