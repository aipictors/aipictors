import { describe, expect, test } from "bun:test"
import { createStandingPose } from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  clampJointRotation,
  isHingeJoint,
  mirrorJoint,
  setJointRotationOn,
} from "~/routes/($lang).generation_.studio/utils/studio-joint-limits"

describe("関節の可動域", () => {
  test("ひざは前には曲がらない・ひじは後ろに曲がらない", () => {
    expect(
      clampJointRotation("rightLowerLeg", { pitch: 40, roll: 0, yaw: 0 }).pitch,
    ).toBe(5)
    expect(
      clampJointRotation("leftLowerArm", { pitch: -30, roll: 0, yaw: 0 }).pitch,
    ).toBe(0)
  })
  test("反対側の関節", () => {
    expect(mirrorJoint("rightUpperArm")).toBe("leftUpperArm")
    expect(mirrorJoint("leftLowerLeg")).toBe("rightLowerLeg")
    expect(mirrorJoint("head")).toBe("head")
    expect(isHingeJoint("rightLowerArm")).toBe(true)
    expect(isHingeJoint("rightUpperArm")).toBe(false)
  })
  test("対称なら反対側へ左右反転して入る", () => {
    const pose = setJointRotationOn(
      createStandingPose(),
      "rightUpperArm",
      { pitch: 30, roll: 50, yaw: 10 },
      true,
    )
    expect(pose.leftUpperArm).toEqual({ pitch: 30, roll: 50, yaw: -10 })
    const only = setJointRotationOn(
      createStandingPose(),
      "rightUpperArm",
      { pitch: 30, roll: 50, yaw: 10 },
      false,
    )
    expect(only.leftUpperArm).toEqual(createStandingPose().leftUpperArm)
  })
})
