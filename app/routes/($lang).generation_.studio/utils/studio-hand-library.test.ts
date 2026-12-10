import { describe, expect, it } from "bun:test"
import { createDefaultHands } from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"
import {
  applyHandGestureToHands,
  findHandGesture,
  studioHandGestureCategories,
  studioHandGestures,
  toHandGlyph,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-library"

describe("studio-hand-library", () => {
  it("数十種あり、id が重複せず、値が範囲内", () => {
    expect(studioHandGestures.length).toBeGreaterThanOrEqual(40)
    expect(new Set(studioHandGestures.map((item) => item.id)).size).toBe(
      studioHandGestures.length,
    )
    const categories = new Set(
      studioHandGestureCategories.map((item) => item.id),
    )
    for (const item of studioHandGestures) {
      expect(categories.has(item.category)).toBe(true)
      expect(item.ja.length).toBeGreaterThan(0)
      for (const value of [...item.curl, item.spread, item.thumbOpposition]) {
        expect(value).toBeGreaterThanOrEqual(0)
        expect(value).toBeLessThanOrEqual(1)
      }
      expect(toHandGlyph(item)).toHaveLength(5)
    }
    for (const id of ["fist", "open", "peace", "point", "hold-cup"]) {
      expect(findHandGesture(id)).toBeDefined()
    }
  })

  it("左・右・両手に当てられ、手首は変えない", () => {
    const hands = createDefaultHands()
    hands.left.wrist = { pitch: 10, yaw: 5, roll: 3 }
    const peace = findHandGesture("peace")!
    const left = applyHandGestureToHands(hands, peace, "left")
    expect(left.left.curl.index).toBe(0)
    expect(left.left.curl.ring).toBe(1)
    expect(left.left.wrist).toEqual({ pitch: 10, yaw: 5, roll: 3 })
    expect(left.right).toEqual(hands.right)
    const both = applyHandGestureToHands(
      hands,
      findHandGesture("fist")!,
      "both",
    )
    expect(both.right.curl.little).toBe(1)
    expect(both.left.curl.little).toBe(1)
    const right = applyHandGestureToHands(hands, peace, "right")
    expect(right.left).toEqual(hands.left)
  })

  it("握る指は絵でも短い", () => {
    const fist = toHandGlyph(findHandGesture("fist")!)
    const open = toHandGlyph(findHandGesture("open")!)
    const rise = (finger: { points: [number, number][] }) =>
      finger.points[0][1] - finger.points[3][1]
    expect(rise(fist[2])).toBeLessThan(rise(open[2]) * 0.5)
  })
})
