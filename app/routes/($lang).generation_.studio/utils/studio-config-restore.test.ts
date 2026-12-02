import { describe, expect, test } from "bun:test"
import { isControlNetIncomplete } from "~/routes/($lang).generation._index/utils/find-generation-submit-block"
import {
  findStudioRestoreTarget,
  type StudioConfigBackup,
} from "~/routes/($lang).generation_.studio/utils/studio-config-restore"

const base: StudioConfigBackup = {
  controlNetModel: null,
  controlNetModule: null,
  controlNetImageBase64: null,
  controlNetMaskImageBase64: null,
  controlNetWeight: null,
  controlNetGuidanceEnd: null,
  controlNetEnabled: null,
  i2iImageBase64: "",
  i2iDenoisingStrengthSize: 0.55,
  promptText: "1girl",
  sizeType: "SD3_832_1216",
}

describe("studio config restore", () => {
  test("ControlNet 無しの控えはそのまま戻す（戻したあと生成をブロックしない）", () => {
    const target = findStudioRestoreTarget(base)
    expect(target.controlNetImageBase64).toBeNull()
    expect(isControlNetIncomplete(target)).toBe(false)
  })

  test("画像だけ残った途中の状態は ControlNet ごと外す", () => {
    const target = findStudioRestoreTarget({
      ...base,
      controlNetImageBase64: "data:image/png;base64,AAAA",
    })
    expect(target.controlNetImageBase64).toBeNull()
    expect(isControlNetIncomplete(target)).toBe(false)
  })

  test("ユーザーが完全に設定した ControlNet は残す", () => {
    const full = {
      ...base,
      controlNetImageBase64: "data:image/png;base64,AAAA",
      controlNetModule: "canny",
      controlNetModel: "m",
      controlNetWeight: 1,
    }
    expect(findStudioRestoreTarget(full)).toEqual(full)
  })

  test("画像あり・重みなしは未完了と判定、空文字の画像は判定しない", () => {
    expect(
      isControlNetIncomplete({
        controlNetImageBase64: "x",
        controlNetModule: "none",
        controlNetWeight: null,
      }),
    ).toBe(true)
    expect(
      isControlNetIncomplete({
        controlNetImageBase64: "",
        controlNetModule: null,
        controlNetWeight: null,
      }),
    ).toBe(false)
  })
})
