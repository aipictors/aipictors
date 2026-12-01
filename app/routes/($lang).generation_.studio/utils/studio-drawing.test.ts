import { describe, expect, test } from "bun:test"
import {
  createDrawingImage,
  imageCorners,
  normalizeAngle,
  reorderImage,
  resizeFromCorner,
} from "~/routes/($lang).generation_.studio/utils/studio-drawing"

const make = () =>
  createDrawingImage({
    src: "data:x",
    naturalWidth: 400,
    naturalHeight: 200,
    frameWidth: 800,
    frameHeight: 1000,
  })

describe("studio-drawing images", () => {
  test("差し込むと中央に、長辺が枠の短い辺の 55% で入る", () => {
    const image = make()
    expect(image.x).toBe(0.5)
    expect(image.ratio).toBe(0.5)
    expect(Math.round(image.width * 800)).toBe(440)
  })

  test("角ドラッグで反対の角は動かない（回転していても）", () => {
    const image = { ...make(), rotation: 30 }
    const before = imageCorners(image, 800, 1000)
    const next = resizeFromCorner(
      image,
      2,
      { x: before[2][0] + 60, y: before[2][1] + 60 },
      800,
      1000,
    )
    const after = imageCorners(next, 800, 1000)
    expect(Math.abs(after[0][0] - before[0][0])).toBeLessThan(0.01)
    expect(Math.abs(after[0][1] - before[0][1])).toBeLessThan(0.01)
    expect(next.width).toBeGreaterThan(image.width)
    expect(next.ratio).toBe(image.ratio)
  })

  test("角度は -180〜180 にそろう", () => {
    expect(normalizeAngle(190)).toBe(-170)
    expect(normalizeAngle(-190)).toBe(170)
    expect(normalizeAngle(45.04)).toBe(45)
  })

  test("前面・背面", () => {
    const a = { ...make(), id: "a" }
    const b = { ...make(), id: "b" }
    expect(reorderImage([a, b], "a", "front").map((i) => i.id)).toEqual([
      "b",
      "a",
    ])
    expect(reorderImage([a, b], "b", "back").map((i) => i.id)).toEqual([
      "b",
      "a",
    ])
  })
})
