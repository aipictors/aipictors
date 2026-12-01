import type {
  JointRotation,
  Pose,
  PoseJoint,
} from "~/routes/($lang).generation._index/utils/scene-3d"

type Range = { min: number; max: number }
type Limits = { pitch: Range; roll: Range; yaw: Range }

const r = (min: number, max: number): Range => ({ min, max })

const arm = (side: "right" | "left"): Record<string, Limits> => ({
  [`${side}UpperArm`]: { pitch: r(-70, 180), roll: r(-40, 180), yaw: r(-90, 90) },
  [`${side}LowerArm`]: { pitch: r(0, 150), roll: r(-20, 20), yaw: r(-90, 90) },
})
const leg = (side: "right" | "left"): Record<string, Limits> => ({
  [`${side}UpperLeg`]: { pitch: r(-40, 140), roll: r(-15, 90), yaw: r(-60, 60) },
  [`${side}LowerLeg`]: { pitch: r(-155, 5), roll: r(-10, 10), yaw: r(-20, 20) },
})

/** 関節の可動域（度）。ドラッグ・矢印・スライダーで曲げるときに、この範囲に収める */
export const studioJointLimits: Record<PoseJoint, Limits> = {
  body: { pitch: r(-180, 180), roll: r(-180, 180), yaw: r(-180, 180) },
  torso: { pitch: r(-40, 90), roll: r(-35, 35), yaw: r(-50, 50) },
  head: { pitch: r(-50, 50), roll: r(-40, 40), yaw: r(-80, 80) },
  ...arm("right"),
  ...arm("left"),
  ...leg("right"),
  ...leg("left"),
} as Record<PoseJoint, Limits>

export const clampJointRotation = (
  joint: PoseJoint,
  rotation: JointRotation,
): JointRotation => {
  const limits = studioJointLimits[joint]
  const clamp = (value: number, range: Range) =>
    Math.max(range.min, Math.min(range.max, value))
  return {
    pitch: clamp(rotation.pitch, limits.pitch),
    roll: clamp(rotation.roll, limits.roll),
    yaw: clamp(rotation.yaw, limits.yaw),
  }
}

/** 反対側の関節（右 ⇔ 左。胴・頭などは自分自身） */
export const mirrorJoint = (joint: PoseJoint): PoseJoint =>
  joint.startsWith("right")
    ? (`left${joint.slice(5)}` as PoseJoint)
    : joint.startsWith("left")
      ? (`right${joint.slice(4)}` as PoseJoint)
      : joint

/**
 * 左右反転した回転。手足の「左右」は外向きが正なので左右の関節でそのまま、ひねりは逆。
 * 胴・頭のように中心にある関節は、左右もひねりも逆（scene-3d の mirrorPose と同じ）
 */
export const mirrorRotation = (
  joint: PoseJoint,
  rotation: JointRotation,
): JointRotation => ({
  pitch: rotation.pitch,
  roll: mirrorJoint(joint) === joint ? -rotation.roll : rotation.roll,
  yaw: -rotation.yaw,
})

/** 1 つの関節を変える。対称なら反対側も同じ（左右反転した）値にする */
export const setJointRotationOn = (
  pose: Pose,
  joint: PoseJoint,
  rotation: JointRotation,
  isSymmetric: boolean,
): Pose => {
  const next = clampJointRotation(joint, rotation)
  const other = mirrorJoint(joint)
  if (!isSymmetric || other === joint) return { ...pose, [joint]: next }
  return {
    ...pose,
    [joint]: next,
    [other]: clampJointRotation(other, mirrorRotation(joint, next)),
  }
}

/** ひじ・ひざ（1 方向だけ曲がる関節） */
export const isHingeJoint = (joint: PoseJoint) =>
  joint.endsWith("LowerArm") || joint.endsWith("LowerLeg")
