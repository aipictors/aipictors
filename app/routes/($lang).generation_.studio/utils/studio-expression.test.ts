import { describe, expect, test } from "bun:test"
import {
  createExpression,
  isExpressionMorph,
  normalizeExpression,
  studioExpressionPresets,
  toExpressionWeights,
  toFaceRig,
} from "~/routes/($lang).generation_.studio/utils/studio-expression"

describe("normalizeExpression", () => {
  test("無い・壊れた値は標準の顔", () => {
    expect(normalizeExpression(undefined)).toEqual(createExpression())
    expect(normalizeExpression({ leftEye: "x", mouth: 3, tongue: 9 })).toEqual({
      ...createExpression(),
      tongue: 1,
    })
  })
})

describe("toExpressionWeights", () => {
  test("標準の顔はモーフなし", () => {
    expect(toExpressionWeights(undefined).size).toBe(0)
  })

  test("左右の目は別々のモーフ", () => {
    const weights = toExpressionWeights({
      ...createExpression(),
      leftEye: "closed",
      rightEye: "jito",
    })
    expect(weights.get("eyeBlinkL")).toBe(1)
    expect(weights.get("eyeJitoR")).toBe(1)
    expect(weights.has("eyeBlinkR")).toBe(false)
  })

  test("口を閉じたまま舌を出すと、唇を少し開ける", () => {
    const weights = toExpressionWeights({
      ...createExpression(),
      tongue: 1,
      tongueAngle: 0.5,
    })
    expect(weights.get("tongueOut")).toBe(1)
    expect(weights.get("mouthOpenSmall")).toBeCloseTo(0.8)
    expect(weights.get("tongueUp")).toBeCloseTo(0.5)
    const wide = toExpressionWeights({
      ...createExpression(),
      mouth: "wide",
      tongue: 1,
    })
    expect(wide.get("mouthOpenWide")).toBe(1)
    expect(wide.has("mouthOpenSmall")).toBe(false)
  })
})

describe("眉・視線・舌の骨", () => {
  test("眉は左右別に高さと角度", () => {
    const weights = toExpressionWeights({
      ...createExpression(),
      leftBrowHeight: 0.5,
      rightBrowAngle: -1,
    })
    expect(weights.get("browUpL")).toBe(0.5)
    expect(weights.get("browAngryR")).toBe(1)
    expect(weights.has("browUpR")).toBe(false)
  })

  test("ウィンクは閉じた目と別のモーフ", () => {
    const weights = toExpressionWeights({
      ...createExpression(),
      rightEye: "wink",
    })
    expect(weights.get("eyeWinkR")).toBe(1)
    expect(weights.has("eyeBlinkR")).toBe(false)
  })

  test("視線・舌は骨の角度", () => {
    const rig = toFaceRig({
      ...createExpression(),
      gazeX: 1,
      tongue: 0.5,
      tongueAngle: 1,
    })
    expect(rig.eyeYaw).toBe(25)
    expect(rig.tongueOut).toBe(0.5)
    expect(rig.tonguePitch).toBe(0.5)
    expect(toFaceRig(undefined).tongueOut).toBe(0)
  })

  test("プリセットは保存して読み直しても同じ", () => {
    for (const preset of studioExpressionPresets) {
      expect(normalizeExpression(preset.expression)).toEqual(preset.expression)
    }
  })
})

describe("isExpressionMorph", () => {
  test("体型のモーフは表情ではない", () => {
    expect(isExpressionMorph("eyeBlinkL")).toBe(true)
    expect(isExpressionMorph("mouthA")).toBe(true)
    expect(isExpressionMorph("tongueOut")).toBe(true)
    expect(isExpressionMorph("browUpL")).toBe(true)
    expect(isExpressionMorph("bust")).toBe(false)
    expect(isExpressionMorph("muscle")).toBe(false)
  })
})
