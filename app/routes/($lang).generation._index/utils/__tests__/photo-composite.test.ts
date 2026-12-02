import { describe, expect, test } from "bun:test"
import {
  clampPlacement,
  dilateMask,
  defaultPhotoPlacement,
  findPhotoCompositeSizeType,
  isPhotoCompositeActive,
  photoCompositeSizeOf,
  toHumanMaskShape,
} from "~/routes/($lang).generation._index/utils/photo-composite"
import {
  photoCompositeMaterials,
  defaultPhotoCharacterPrompt,
  toPhotoCompositePrompt,
} from "~/routes/($lang).generation._index/utils/photo-composite-catalog"

describe("写真に合成", () => {
  test("写真の縦横比に近い生成サイズを選ぶ", () => {
    expect(findPhotoCompositeSizeType(4000, 3000)).toBe("SD3_1216_832")
    expect(findPhotoCompositeSizeType(3000, 4000)).toBe("SD3_832_1216")
    expect(findPhotoCompositeSizeType(1000, 1000)).toBe("SD3_1024_1024")
  })

  test("立ち位置は写真の中に収める", () => {
    expect(clampPlacement({ cx: -1, cy: 5, h: 3 })).toEqual({
      cx: 0.05,
      cy: 1,
      h: 0.95,
    })
  })

  test("人型の枠は足元が立ち位置で、身長の分だけ上にのびる", () => {
    const { width, height } = photoCompositeSizeOf("SD3_1216_832")
    const shape = toHumanMaskShape(width, height, defaultPhotoPlacement)
    const ys = shape.polygon.map(([, y]) => y)
    expect(Math.max(...ys)).toBeCloseTo(0.97 * height)
    const head = shape.ellipses[0]
    expect(head[1]).toBeLessThan(0.97 * height - 0.7 * height)
    for (const [x] of shape.polygon) {
      expect(x).toBeGreaterThan(0)
      expect(x).toBeLessThan(width)
    }
  })

  test("設定の画像が合成の写真と同じときだけ合成として扱う", () => {
    const base = {
      enabled: true,
      photoDataUrl: "data:image/jpeg;base64,AAA",
      placement: defaultPhotoPlacement,
      sizeType: "SD3_1216_832" as const,
      materialId: null,
      presetId: null,
      maskDataUrl: null,
      fill: "1",
      options: null,
      composedPrompt: "",
    }
    expect(isPhotoCompositeActive(base, "data:image/jpeg;base64,AAA")).toBe(
      true,
    )
    expect(isPhotoCompositeActive(base, "data:image/jpeg;base64,BBB")).toBe(
      false,
    )
    expect(isPhotoCompositeActive(base, "")).toBe(false)
    expect(
      isPhotoCompositeActive({ ...base, enabled: false }, base.photoDataUrl),
    ).toBe(false)
  })

  test("素材は 8〜12 枚で、どれも 1〜3 通りのプリセットがある", () => {
    expect(photoCompositeMaterials.length).toBeGreaterThanOrEqual(8)
    expect(photoCompositeMaterials.length).toBeLessThanOrEqual(12)
    const ids = new Set(photoCompositeMaterials.map((m) => m.id))
    expect(ids.size).toBe(photoCompositeMaterials.length)
    for (const material of photoCompositeMaterials) {
      expect(material.presets.length).toBeGreaterThanOrEqual(1)
      expect(material.presets.length).toBeLessThanOrEqual(3)
      for (const preset of material.presets) {
        const prompt = toPhotoCompositePrompt(material, preset)
        expect(prompt).toContain("1girl")
        expect(prompt).toContain(material.scene)
      }
    }
  })

  test("マスクを指定の幅だけ広げる", () => {
    const width = 9
    const height = 9
    const source = new Uint8Array(width * height)
    source[4 * width + 4] = 255
    const grown = dilateMask(source, width, height, 2)
    // 中心から 2 マス以内（縦横）は白、3 マス先は黒のまま
    expect(grown[4 * width + 6]).toBe(255)
    expect(grown[2 * width + 4]).toBe(255)
    expect(grown[4 * width + 7]).toBe(0)
    expect(grown[0]).toBe(0)
    expect(dilateMask(source, width, height, 0)).toBe(source)
  })

  test("プロンプトは キャラ（見た目）とシチュエーション（動作）を分けて足す", () => {
    const material = photoCompositeMaterials[0]
    const preset = material.presets[0]
    const own = toPhotoCompositePrompt(material, preset, "blonde hair, red eyes")
    expect(own).toContain("blonde hair, red eyes")
    expect(own).toContain(preset.prompt)
    expect(own).not.toContain(defaultPhotoCharacterPrompt)
    const fallback = toPhotoCompositePrompt(material, preset, "  ")
    expect(fallback).toContain(defaultPhotoCharacterPrompt)
  })
})
