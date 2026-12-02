import { describe, expect, test } from "bun:test"
import {
  findStudioDrawMode,
  findStudioLineControlNet,
  hasStudioDrawing,
  studioDrawDenoise,
} from "~/routes/($lang).generation_.studio/utils/studio-draw-guide"
import { createDrawingLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"

const base = {
  hasDrawing: true,
  isPaid: false,
  modelType: "SDXL",
  isDit: false,
  isControlNetAvailable: true,
}

describe("findStudioDrawMode", () => {
  test("描画が無ければ使わない", () => {
    expect(findStudioDrawMode({ ...base, hasDrawing: false, isPaid: true })).toBe(
      "none",
    )
  })
  test("ライト以上は画像から生成", () => {
    expect(findStudioDrawMode({ ...base, isPaid: true })).toBe("img2img")
  })
  test("無料は線の ControlNet", () => {
    expect(findStudioDrawMode(base)).toBe("lineart")
  })
  test("DiT はライト以上でも画像から生成せず、ControlNet も無いので使わない", () => {
    expect(
      findStudioDrawMode({
        ...base,
        isPaid: true,
        isDit: true,
        isControlNetAvailable: false,
      }),
    ).toBe("none")
  })
  test("SD2（ControlNet 不可）の無料は使わない", () => {
    expect(
      findStudioDrawMode({
        ...base,
        modelType: "SD2",
        isControlNetAvailable: false,
      }),
    ).toBe("none")
  })
  test("Gemini は使わない", () => {
    expect(
      findStudioDrawMode({ ...base, isPaid: true, modelType: "GEMINI" }),
    ).toBe("none")
  })
})

describe("hasStudioDrawing / 設定値", () => {
  test("空の描画レイヤーは無いのと同じ", () => {
    const layer = createDrawingLayer({ name: "d", camera: null })
    expect(hasStudioDrawing([layer])).toBe(false)
    expect(
      hasStudioDrawing([
        {
          ...layer,
          strokes: [
            { tool: "pen", color: "#000", width: 0.01, points: [0, 0, 1, 1] },
          ],
        },
      ]),
    ).toBe(true)
    expect(
      hasStudioDrawing([
        {
          ...layer,
          isVisible: false,
          strokes: [
            { tool: "pen", color: "#000", width: 0.01, points: [0, 0, 1, 1] },
          ],
        },
      ]),
    ).toBe(false)
  })
  test("影響が強いほど変更度は小さい", () => {
    expect(studioDrawDenoise.strong).toBeLessThan(studioDrawDenoise.normal)
    expect(studioDrawDenoise.normal).toBeLessThan(studioDrawDenoise.weak)
    expect(studioDrawDenoise.normal).toBe(0.8)
  })
  test("線の ControlNet はサーバーにあるモデル名", () => {
    expect(findStudioLineControlNet("SDXL").model).toContain("scribble_anime")
    expect(findStudioLineControlNet("SD1").model).toContain("sd15_scribble")
  })
})
