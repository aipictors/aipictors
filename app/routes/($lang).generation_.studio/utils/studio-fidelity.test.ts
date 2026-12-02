import { describe, expect, test } from "bun:test"
import {
  findMoreFaithfulRetry,
  findStudioDepthGuideControl,
  findStudioFidelityValues,
  raiseStudioFidelity,
  toStudioFidelity,
} from "~/routes/($lang).generation_.studio/utils/studio-fidelity"

describe("studio-fidelity", () => {
  test("「ふつう」は今までの値（骨格 1・奥行き 0.5/0.3）", () => {
    expect(findStudioFidelityValues(1, "SDXL")).toMatchObject({
      poseWeight: 1,
      poseEnd: null,
      depthWeight: 0.5,
      depthEnd: 0.3,
    })
    expect(findStudioDepthGuideControl(1, "SDXL")).toMatchObject({
      weight: 0.5,
      guidanceEnd: 0.3,
    })
  })

  test("段が上がるほど骨格・奥行きの強さは上がる", () => {
    for (const modelType of ["SDXL", "SD1"]) {
      const values = [0, 1, 2, 3].map((level) =>
        findStudioFidelityValues(level as 0, modelType),
      )
      for (let i = 1; i < values.length; i++) {
        expect(values[i].poseWeight).toBeGreaterThan(values[i - 1].poseWeight)
        expect(values[i].depthWeight).toBeGreaterThan(
          values[i - 1].depthWeight,
        )
        expect(values[i].depthEnd).toBeGreaterThanOrEqual(
          values[i - 1].depthEnd,
        )
      }
    }
  })

  test("もっとポーズ通りに: 1 段上げる。最大ならそのまま seed を変える", () => {
    expect(findMoreFaithfulRetry(1)).toEqual({ level: 2, shouldChangeSeed: false })
    expect(findMoreFaithfulRetry(3)).toEqual({ level: 3, shouldChangeSeed: true })
    expect(raiseStudioFidelity(0)).toBe(1)
  })

  test("保存された値が不正なら「ふつう」", () => {
    expect(toStudioFidelity(7)).toBe(1)
    expect(toStudioFidelity("2")).toBe(1)
    expect(toStudioFidelity(2)).toBe(2)
  })
})
