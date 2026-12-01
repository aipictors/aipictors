import { describe, expect, test } from "bun:test"
import { Vector3 } from "three"
import {
  applyHandPreset,
  createDefaultHands,
  normalizeHands,
  studioFingerBoneNames,
  toFingerRotations,
  toHandKeypoints,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"

describe("normalizeHands", () => {
  test("壊れた値・範囲の外を直す", () => {
    const hands = normalizeHands({
      left: {
        preset: "x",
        curl: { index: 5, thumb: "a" },
        spread: -1,
        wrist: { pitch: 999 },
      },
    })
    expect(hands.left.preset).toBe("custom")
    expect(hands.left.curl.index).toBe(1)
    expect(hands.left.curl.thumb).toBe(createDefaultHands().left.curl.thumb)
    expect(hands.left.spread).toBe(0)
    expect(hands.left.wrist.pitch).toBe(80)
    expect(hands.right.preset).toBe("relax")
  })
})

describe("toFingerRotations", () => {
  // T ポーズ: 左手の指は +X、右手の指は -X を向く
  const directions = new Map(
    studioFingerBoneNames.map((name) => [
      name,
      new Vector3(name.startsWith("left") ? 1 : -1, 0, 0),
    ]),
  )

  test("握ると指先が手のひらの側（下）へ曲がる", () => {
    const hands = createDefaultHands()
    hands.left = applyHandPreset(hands.left, "fist")
    hands.right = applyHandPreset(hands.right, "fist")
    const rotations = toFingerRotations(hands, directions)
    for (const name of ["leftIndexProximal", "rightIndexProximal"]) {
      const q = rotations.get(name)
      expect(q).toBeDefined()
      const tip = (directions.get(name) as Vector3).clone().applyQuaternion(q!)
      expect(tip.y).toBeLessThan(-0.9)
    }
  })

  test("ピースは人さし指と中指を伸ばす", () => {
    const hands = createDefaultHands()
    hands.right = applyHandPreset(hands.right, "peace")
    const rotations = toFingerRotations(hands, directions)
    const bend = (name: string) =>
      (directions.get(name) as Vector3)
        .clone()
        .applyQuaternion(rotations.get(name)!).y
    expect(bend("rightIndexIntermediate")).toBeCloseTo(0, 5)
    expect(bend("rightRingIntermediate")).toBeLessThan(-0.9)
  })
})

describe("toHandKeypoints", () => {
  test("手首と指 4 点ずつで 21 点。ボーンが無ければ null", () => {
    const at = (name: string) =>
      name.includes("Little") && name.endsWith("Distal") ? null : new Vector3()
    expect(toHandKeypoints("left", at)).toBeNull()
    const all = toHandKeypoints("left", () => new Vector3(1, 2, 3))
    expect(all).toHaveLength(21)
  })
})
