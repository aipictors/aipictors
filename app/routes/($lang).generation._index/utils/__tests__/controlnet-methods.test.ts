import { describe, expect, test } from "bun:test"
import type { MessageDescriptor } from "@lingui/core"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import {
  findControlNet3dDepthGuide,
  findControlNet3dGuidanceEnd,
  findControlNet3dWeight,
  findScene3dDepthStyle,
  findControlNet3dModelName,
  findControlNetDisplay,
  findControlNetModelName,
  listControlNetMethods,
} from "~/routes/($lang).generation._index/utils/controlnet-methods"

describe("listControlNetMethods", () => {
  test("写真からのポーズは SD1.5 だけ（SDXL は 3D のポーズで使う）", () => {
    const sd1 = listControlNetMethods("SD1").map((method) => method.module)
    const sdxl = listControlNetMethods("SDXL").map((method) => method.module)
    expect(sd1).toContain("dw_openpose_full")
    expect(sdxl).not.toContain("dw_openpose_full")
    expect(findControlNet3dModelName("pose", "SDXL")).toBe(
      "diffusion_pytorch_model_twins [590eff90]",
    )
  })

  test("SD1.5 ではモデルの無い softedge を出さない", () => {
    const sd1 = listControlNetMethods("SD1").map((method) => method.module)
    expect(sd1).not.toContain("softedge_pidinet")
    expect(
      listControlNetMethods("SDXL").map((method) => method.module),
    ).toContain("softedge_pidinet")
  })

  test("reference_only 以外はモデル名がある", () => {
    for (const modelType of ["SD1", "SDXL"]) {
      for (const method of listControlNetMethods(modelType)) {
        const model = findControlNetModelName(method.module, modelType)
        if (method.module === "reference_only") {
          expect(model).toBe("")
        } else {
          expect(model).not.toBe("")
        }
      }
    }
  })
})

describe("findControlNetModelName", () => {
  test("今までと同じモデル名", () => {
    expect(findControlNetModelName("canny", "SDXL")).toBe(
      "diffusers_xl_canny_mid [112a778d]",
    )
    expect(findControlNetModelName("canny", "SD1")).toBe(
      "control_v11p_sd15_canny [d14c016b]",
    )
  })
})

describe("findControlNetDisplay", () => {
  test("3D のポーズ・奥行き", () => {
    const i18n = getLinguiI18n("ja")
    const toText = (label: MessageDescriptor | string | undefined) =>
      label === undefined || typeof label === "string" ? label : i18n._(label)
    expect(
      toText(
        findControlNetDisplay("none", findControlNet3dModelName("pose", "SDXL"))
          ?.label,
      ),
    ).toBe("3D のポーズ")
    expect(
      toText(
        findControlNetDisplay("none", findControlNet3dModelName("depth", "SD1"))
          ?.label,
      ),
    ).toBe("3D の奥行き")
  })

  test("未設定は null、知らない module はそのまま", () => {
    expect(findControlNetDisplay(null, null)).toBeNull()
    expect(findControlNetDisplay("lineart", "x")?.label).toBe("lineart")
  })
})

describe("findControlNet3dGuidanceEnd", () => {
  test("奥行きは最初だけ効かせる（SDXL 0.3・SD1.5 0.6）。骨格は最後まで", () => {
    // SDXL は 0.6・0.4 だと人形がロボット・マネキンの絵になった
    expect(findControlNet3dGuidanceEnd("depth", "SDXL")).toBe(0.3)
    expect(findControlNet3dGuidanceEnd("depth", "SD1")).toBe(0.6)
    expect(findControlNet3dGuidanceEnd("pose", "SDXL")).toBeNull()
    expect(findControlNet3dGuidanceEnd("pose", "SD1")).toBeNull()
  })
})

describe("3D の奥行きの送り方", () => {
  test("SDXL の奥行きだけは強さを 0.6 倍、骨格・SD1.5 はそのまま", () => {
    expect(findControlNet3dWeight("depth", "SDXL", 1)).toBe(0.6)
    expect(findControlNet3dWeight("depth", "SDXL", 1.5)).toBe(0.9)
    expect(findControlNet3dWeight("depth", "SD1", 1)).toBe(1)
    expect(findControlNet3dWeight("pose", "SDXL", 1)).toBe(1)
  })

  test("骨格に添える奥行きはモデルの種類に合わせる", () => {
    expect(findControlNet3dDepthGuide("SDXL")).toEqual({
      model: "diffusers_xl_depth_mid [39c49e13]",
      weight: 0.5,
      guidanceEnd: 0.3,
    })
    expect(findControlNet3dDepthGuide("SD1")).toEqual({
      model: "control_v11f1p_sd15_depth [cfd03158]",
      weight: 0.5,
      guidanceEnd: 0.5,
    })
  })

  test("奥行きの画像は SDXL だけ床を描かない", () => {
    expect(findScene3dDepthStyle("SDXL")).toEqual({
      farMargin: 0.6,
      floorScale: 0,
    })
    expect(findScene3dDepthStyle("SD1")).toEqual({
      farMargin: 2.5,
      floorScale: 1,
    })
  })
})
