import { describe, expect, it } from "bun:test"
import {
  createDefaultLight,
  findLightDirection,
  findLightTone,
  replaceLightingTags,
  toDirectionPosition,
  toLightingPrompt,
} from "~/routes/($lang).generation._index/utils/scene-light"

const subject = { x: 0, y: 0.9, z: 0 }

describe("光源の向き", () => {
  it("カメラ（azimuth 0 = +Z 側）から見て左・右・逆光・上を判定する", () => {
    const sun = createDefaultLight("sun")
    const at = (x: number, y: number, z: number) => ({
      ...sun,
      position: { x, y, z },
    })
    expect(findLightDirection(at(0, 1.5, 3), 0, subject)).toBe("front")
    expect(findLightDirection(at(-3, 1.5, 0.5), 0, subject)).toBe("left")
    expect(findLightDirection(at(3, 1.5, 0.5), 0, subject)).toBe("right")
    expect(findLightDirection(at(0, 1.5, -3), 0, subject)).toBe("back")
    expect(findLightDirection(at(0.2, 4.5, 0.2), 0, subject)).toBe("top")
    expect(findLightDirection(at(0, -0.5, 2), 0, subject)).toBe("bottom")
  })

  it("カメラが回っても画面の左は左のまま", () => {
    const sun = createDefaultLight("sun")
    // azimuth 90 = +X 側から見る。画面の右 = -Z
    const light = { ...sun, position: { x: 0.5, y: 1.5, z: -3 } }
    expect(findLightDirection(light, 90, subject)).toBe("right")
  })

  it("向きの位置は、判定すると同じ向きになる", () => {
    const sun = createDefaultLight("sun")
    for (const az of [0, 40, -120]) {
      for (const dir of [
        "front",
        "left",
        "right",
        "back",
        "top",
        "bottom",
      ] as const) {
        const position = toDirectionPosition(dir, sun, az, subject)
        expect(findLightDirection({ ...sun, position }, az, subject)).toBe(dir)
      }
    }
  })
})

describe("光の色", () => {
  it("白・夕日・月光・ネオンを分ける", () => {
    expect(findLightTone("#ffffff")).toBe("white")
    expect(findLightTone("#ff9a4d")).toBe("sunset")
    expect(findLightTone("#9db8ff")).toBe("moon")
    expect(findLightTone("#ff3fa4")).toBe("pink")
    expect(findLightTone("#2fa8ff")).toBe("blue")
  })
})

describe("照明のプロンプト", () => {
  it("光源が無ければ空", () => {
    expect(toLightingPrompt([], 0, subject).tags).toEqual([])
  })

  it("左から夕日・強め", () => {
    const light = {
      ...createDefaultLight("sun"),
      color: "#ff9a4d",
      intensity: 1.6,
      position: { x: -3, y: 1.5, z: 0.5 },
    }
    const result = toLightingPrompt([light], 0, subject)
    expect(result.tags).toContain("light from the left")
    expect(result.tags).toContain("warm sunset lighting")
    expect(result.tags).toContain("strong shadows")
    expect(result.main?.direction).toBe("left")
  })

  it("複数は主光源＋補助光（逆光は rim light）", () => {
    const main = { ...createDefaultLight("sun"), intensity: 1.5 }
    const rim = {
      ...createDefaultLight("point"),
      color: "#ff3fa4",
      intensity: 0.8,
      position: { x: 0, y: 1.5, z: -3 },
    }
    const result = toLightingPrompt([rim, main], 0, subject)
    expect(result.tags).toContain("rim light")
    expect(result.tags).toContain("neon pink light")
    expect(result.extraCount).toBe(1)
  })
})

describe("プロンプトの入れ替え", () => {
  it("前に足した分だけ消し、書いた同じタグは重ねない", () => {
    const first = replaceLightingTags(
      "1girl, backlighting",
      [],
      ["backlighting", "rim light"],
    )
    expect(first.prompt).toBe("1girl, backlighting, rim light")
    expect(first.added).toEqual(["rim light"])
    const second = replaceLightingTags(first.prompt, first.added, [
      "light from the left",
    ])
    expect(second.prompt).toBe("1girl, backlighting, light from the left")
  })
})
