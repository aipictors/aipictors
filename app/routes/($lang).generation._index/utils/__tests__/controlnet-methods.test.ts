import { describe, expect, test } from "bun:test"
import type { MessageDescriptor } from "@lingui/core"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import {
  findControlNet3dGuidanceEnd,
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
