import { describe, expect, test } from "bun:test"
import { Vector3 } from "three"
import {
  applyHandPreset,
  createDefaultHands,
  createHandPose,
  findFingerJointAngle,
  findHandGrip,
  setFingerJointAngle,
  setHandGrip,
  normalizeHands,
  studioFingerBoneNames,
  toFingerRotations,
  toHandKeypoints,
  toToeRotations,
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

describe("足指", () => {
  test("前のシーン（足指なし）はまっすぐ、範囲の外は直す", () => {
    const hands = normalizeHands({
      leftToes: { curl: [3, -3, "a"], spread: 2 },
    })
    expect(hands.leftToes.curl).toEqual([1, -1, 0, 0, 0])
    expect(hands.leftToes.spread).toBe(1)
    expect(hands.rightToes).toEqual({
      curl: [0, 0, 0, 0, 0],
      spread: 0,
      ball: 0,
    })
  })

  test("曲げると指先が下へ（+Z を向いた指が -Y 側へ）", () => {
    const hands = createDefaultHands()
    hands.leftToes = { curl: [1, 0, 0, 0, 0], spread: 0, ball: 0 }
    const rotations = toToeRotations(hands)
    const tip = new Vector3(0, 0, 1).applyQuaternion(
      rotations.get("leftToe1Proximal") as never,
    )
    expect(tip.y).toBeLessThan(-0.5)
    // 親指 2 + ほか 3 × 4 + つま先全体 1 = 15 本ずつ
    expect(rotations.size).toBe(30)
  })

  test("OK・ハートのプリセットがある", () => {
    const hand = createDefaultHands().left
    expect(applyHandPreset(hand, "ok").preset).toBe("ok")
    expect(applyHandPreset(hand, "heart").curl.index).toBeGreaterThan(0.3)
  })
})

describe("手の簡易・詳細の編集", () => {
  test("握り具合は 5 本の曲げを同じにする", () => {
    const hand = createHandPose("open")
    const gripped = setHandGrip(hand, 0.6)
    expect(findHandGrip(gripped)).toBeCloseTo(0.6)
    expect(gripped.curl.index).toBe(0.6)
    expect(gripped.preset).toBe("custom")
  })
  test("指の 1 つの関節だけを変える", () => {
    const hand = createHandPose("fist")
    const before = findFingerJointAngle(hand, "index", 0)
    const next = setFingerJointAngle(hand, "index", 1, 30)
    expect(findFingerJointAngle(next, "index", 1)).toBeCloseTo(30)
    expect(findFingerJointAngle(next, "index", 0)).toBeCloseTo(before)
    expect(findFingerJointAngle(next, "middle", 1)).toBeCloseTo(
      findFingerJointAngle(hand, "middle", 1),
    )
  })
})
