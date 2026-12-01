import { describe, expect, test } from "bun:test"
import {
  createHairTuft,
  createStandardBody,
  moveTuftPoint,
  normalizeBody,
  normalizeHair,
  studioBodyPresets,
  toDollDimensions,
  toHairStyleShape,
  toShellPoint,
  toTuftPoints,
  tuftControlCount,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"

const topOfHead = (d: ReturnType<typeof toDollDimensions>) =>
  d.headY + d.headRadius * 0.82 + d.headRadius

describe("toDollDimensions", () => {
  test("頭のてっぺんが身長になる", () => {
    for (const preset of studioBodyPresets) {
      const d = toDollDimensions(preset.body, preset.height)
      expect(topOfHead(d)).toBeCloseTo(preset.height, 2)
    }
  })

  test("頭を大きくすると頭身が下がる", () => {
    const heads = (headSize: number) => {
      const d = toDollDimensions({ ...createStandardBody(), headSize }, 1.6)
      return 1.6 / (d.headRadius * 2)
    }
    expect(heads(1)).toBeGreaterThan(7)
    expect(heads(1)).toBeLessThan(8)
    expect(heads(1.5)).toBeLessThan(5.5)
  })

  test("脚を長くすると股下が高くなる", () => {
    const leg = (legLength: number) =>
      toDollDimensions({ ...createStandardBody(), legLength }, 1.6).legY
    expect(leg(1.2)).toBeGreaterThan(leg(1))
  })
})

describe("normalizeBody / normalizeHair", () => {
  test("範囲の外・壊れた値を直す", () => {
    const body = normalizeBody({ headSize: 99, bust: -1, waist: "x" })
    expect(body.headSize).toBe(1.6)
    expect(body.bust).toBe(0)
    expect(body.waist).toBe(1)
    const hair = normalizeHair({
      style: "mohawk",
      tufts: [{ id: "a", length: 100 }, 1],
    })
    expect(hair.style).toBe("none")
    expect(hair.tufts).toHaveLength(1)
    expect(hair.tufts[0].length).toBe(8)
    expect(hair.tufts[0].offsets).toHaveLength(tuftControlCount)
  })
})

describe("髪の房", () => {
  test("房は根元から下へ垂れる", () => {
    const points = toTuftPoints(createHairTuft("a"))
    expect(points).toHaveLength(tuftControlCount)
    expect(points[points.length - 1][1]).toBeLessThan(points[0][1])
  })

  test("前へ曲げると毛先が前へ出る", () => {
    const tip = (bend: number) => {
      const points = toTuftPoints({
        ...createHairTuft("a"),
        azimuth: 180,
        bend,
      })
      return points[points.length - 1][2]
    }
    expect(tip(90)).toBeGreaterThan(tip(0))
  })

  test("制御点を動かすと、その点がそこへ行き、根元は動かない", () => {
    const tuft = createHairTuft("a")
    const moved = moveTuftPoint(tuft, 2, [1, 2, 3])
    const points = toTuftPoints(moved)
    expect(points[2][0]).toBeCloseTo(1, 2)
    expect(points[2][1]).toBeCloseTo(2, 2)
    expect(points[2][2]).toBeCloseTo(3, 2)
    expect(points[0]).toEqual(toTuftPoints(tuft)[0])
    expect(moveTuftPoint(tuft, 0, [9, 9, 9])).toBe(tuft)
  })

  test("髪型から房を作る（なしは空）", () => {
    expect(
      toHairStyleShape({ ...normalizeHair({}), style: "none" }).shell,
    ).toBeNull()
    const long = toHairStyleShape({ ...normalizeHair({}), style: "long" }).shell
    const bob = toHairStyleShape({ ...normalizeHair({}), style: "bob" }).shell
    // 後ろの髪の先は、ロングのほうが下
    expect(long && toShellPoint(long, 180, 1)[1]).toBeLessThan(
      (bob && toShellPoint(bob, 180, 1)[1]) ?? 0,
    )
    // 前は額で止まる（顔を隠さない）
    expect(bob && toShellPoint(bob, 0, 1)[1]).toBeGreaterThan(0)
    const pony = toHairStyleShape({ ...normalizeHair({}), style: "ponytail" })
    expect(pony.tufts.some((tuft) => tuft.id === "tail")).toBe(true)
    const bun = toHairStyleShape({
      ...normalizeHair({}),
      style: "bun",
      hasBangs: false,
    })
    expect(bun.buns).toHaveLength(1)
    expect(bun.tufts.some((tuft) => tuft.id.startsWith("bang"))).toBe(false)
  })
})
