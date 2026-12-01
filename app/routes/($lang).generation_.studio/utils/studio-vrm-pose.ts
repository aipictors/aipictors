import { Quaternion, Vector3 } from "three"
import type {
  JointRotation,
  PersonSkeleton,
  Pose,
} from "~/routes/($lang).generation._index/utils/scene-3d"

/**
 * 今の「3Dで構図」のポーズ（関節ごとの pitch / roll / yaw）を VRM の humanoid ボーンの回転にし、
 * VRM のボーンの位置から OpenPose の 18 点を取る（three.js の数学だけ。描画はしない）
 *
 * VRM 1.0 の正規化したボーン（normalized）は、T ポーズで回転が 0、軸は世界の軸と同じ。
 * 人物は +Z を向き、人物の左が +X（今の人形と同じ向き）。
 */

/** ポーズで動かす VRM のボーンの名前（VRMHumanBoneName の一部） */
export type StudioVrmBoneName =
  | "hips"
  | "spine"
  | "chest"
  | "neck"
  | "head"
  | "leftUpperArm"
  | "leftLowerArm"
  | "leftHand"
  | "rightUpperArm"
  | "rightLowerArm"
  | "rightHand"
  | "leftUpperLeg"
  | "leftLowerLeg"
  | "leftFoot"
  | "rightUpperLeg"
  | "rightLowerLeg"
  | "rightFoot"

const deg = Math.PI / 180
const axisX = new Vector3(1, 0, 0)
const axisY = new Vector3(0, 1, 0)
const axisZ = new Vector3(0, 0, 1)

/**
 * 関節の回転（scene-3d.ts の jointQuaternion と同じ決まり）。
 * 下へ伸びる手足は pitch で前へ・roll で外へ、上へ伸びる胴と頭は pitch で前へ倒れ・roll で左へ傾く
 * @param side 左 1、右 -1、体の中心 0
 */
export const toJointQuaternion = (
  rotation: JointRotation,
  direction: "up" | "down",
  side: -1 | 0 | 1,
) => {
  const pitchSign = direction === "down" ? -1 : 1
  const rollSign = direction === "down" ? side : -1
  const qYaw = new Quaternion().setFromAxisAngle(axisY, rotation.yaw * deg)
  const qPitch = new Quaternion().setFromAxisAngle(
    axisX,
    pitchSign * rotation.pitch * deg,
  )
  const qRoll = new Quaternion().setFromAxisAngle(
    axisZ,
    rollSign * rotation.roll * deg,
  )
  return qYaw.multiply(qPitch).multiply(qRoll)
}

/** 回転の半分（2 つのボーンに分けて曲げる。半分を 2 回かけると元の回転になる） */
const half = (q: Quaternion) => new Quaternion().slerp(q, 0.5)

/**
 * ポーズを VRM の正規化したボーンの回転（親のボーンに対する回転）にする。
 *
 * 今の人形は腕を下ろした形が 0 度なので、T ポーズの腕（横に伸びる）を下へ向ける回転 base を挟む。
 * 上腕の世界の向き = 胴 × 上腕の回転 × base、前腕 = 胴 × 上腕 × 前腕 × base になるように、
 * 前腕の回転は base⁻¹ × 前腕 × base にする
 */
export const toVrmBoneRotations = (
  pose: Pose,
): Record<StudioVrmBoneName, Quaternion> => {
  const body = toJointQuaternion(pose.body, "up", 0)
  const torso = toJointQuaternion(pose.torso, "up", 0)
  const head = toJointQuaternion(pose.head, "up", 0)

  const arm = (side: -1 | 1, upper: JointRotation, lower: JointRotation) => {
    // T ポーズの腕（左は +X、右は -X）を真下へ向ける
    const base = new Quaternion().setFromAxisAngle(axisZ, (-side * Math.PI) / 2)
    const baseInverse = base.clone().invert()
    const upperQ = toJointQuaternion(upper, "down", side).multiply(base)
    const lowerQ = baseInverse
      .clone()
      .multiply(toJointQuaternion(lower, "down", side))
      .multiply(base)
    return { upper: upperQ, lower: lowerQ }
  }

  const right = arm(-1, pose.rightUpperArm, pose.rightLowerArm)
  const left = arm(1, pose.leftUpperArm, pose.leftLowerArm)

  return {
    hips: body,
    spine: half(torso),
    chest: half(torso),
    neck: half(head),
    head: half(head),
    rightUpperArm: right.upper,
    rightLowerArm: right.lower,
    rightHand: new Quaternion(),
    leftUpperArm: left.upper,
    leftLowerArm: left.lower,
    leftHand: new Quaternion(),
    rightUpperLeg: toJointQuaternion(pose.rightUpperLeg, "down", -1),
    rightLowerLeg: toJointQuaternion(pose.rightLowerLeg, "down", -1),
    rightFoot: new Quaternion(),
    leftUpperLeg: toJointQuaternion(pose.leftUpperLeg, "down", 1),
    leftLowerLeg: toJointQuaternion(pose.leftLowerLeg, "down", 1),
    leftFoot: new Quaternion(),
  }
}

/** OpenPose の点を取るのに使うボーンの世界の位置 */
export type StudioVrmBonePositions = {
  hips: Vector3
  neck: Vector3
  head: Vector3
  leftUpperArm: Vector3
  leftLowerArm: Vector3
  leftHand: Vector3
  rightUpperArm: Vector3
  rightLowerArm: Vector3
  rightHand: Vector3
  leftUpperLeg: Vector3
  leftLowerLeg: Vector3
  leftFoot: Vector3
  rightUpperLeg: Vector3
  rightLowerLeg: Vector3
  rightFoot: Vector3
  /** 目のボーン（無いモデルもある） */
  leftEye: Vector3 | null
  rightEye: Vector3 | null
  /** 足先（無いモデルもある） */
  leftToes: Vector3 | null
  rightToes: Vector3 | null
}

/**
 * VRM のボーンの位置から、今の人形と同じ形の骨格（OpenPose の 18 点など）を作る。
 * 鼻・耳のボーンは無いので、頭の向きから出す
 * @param headQuaternion 頭のボーンの世界の回転（正規化したボーン。T ポーズで 0）
 * @param scale 身長 1.6m に対する大きさ
 * @param headScale 頭の大きさ（目・鼻・耳の位置に使う。デッサン人形は頭の大きさを変えられる。無ければ scale）
 */
export const toVrmSkeleton = (
  bones: StudioVrmBonePositions,
  headQuaternion: Quaternion,
  scale: number,
  headScale = scale,
): PersonSkeleton => {
  const forward = new Vector3(0, 0, 1).applyQuaternion(headQuaternion)
  const up = new Vector3(0, 1, 0).applyQuaternion(headQuaternion)
  // 人物から見た右（-X）
  const right = new Vector3(-1, 0, 0).applyQuaternion(headQuaternion)
  const at = (origin: Vector3, f: number, u: number, r: number) =>
    origin
      .clone()
      .addScaledVector(forward, f * headScale)
      .addScaledVector(up, u * headScale)
      .addScaledVector(right, r * headScale)

  // 頭のボーンは首の付け根あたりにあるので、頭の真ん中は少し上
  const headCenter = at(bones.head, 0.01, 0.09, 0)
  const nose = at(bones.head, 0.1, 0.07, 0)
  const rightEye =
    bones.rightEye?.clone().addScaledVector(forward, 0.02 * scale) ??
    at(bones.head, 0.085, 0.1, 0.035)
  const leftEye =
    bones.leftEye?.clone().addScaledVector(forward, 0.02 * scale) ??
    at(bones.head, 0.085, 0.1, -0.035)
  const rightEar = at(bones.head, 0, 0.08, 0.085)
  const leftEar = at(bones.head, 0, 0.08, -0.085)
  // OpenPose の首は左右の肩の真ん中
  const neck = bones.rightUpperArm.clone().lerp(bones.leftUpperArm, 0.5)

  const toeOf = (foot: Vector3, toes: Vector3 | null) =>
    toes?.clone() ??
    foot.clone().add(new Vector3(0, -0.04 * scale, 0.12 * scale))
  const handTipOf = (elbow: Vector3, wrist: Vector3) =>
    wrist.clone().add(
      wrist
        .clone()
        .sub(elbow)
        .normalize()
        .multiplyScalar(0.08 * scale),
    )

  const keypoints = [
    nose,
    neck,
    bones.rightUpperArm.clone(),
    bones.rightLowerArm.clone(),
    bones.rightHand.clone(),
    bones.leftUpperArm.clone(),
    bones.leftLowerArm.clone(),
    bones.leftHand.clone(),
    bones.rightUpperLeg.clone(),
    bones.rightLowerLeg.clone(),
    bones.rightFoot.clone(),
    bones.leftUpperLeg.clone(),
    bones.leftLowerLeg.clone(),
    bones.leftFoot.clone(),
    rightEye,
    leftEye,
    rightEar,
    leftEar,
  ]

  const torsoForward = bones.neck
    .clone()
    .sub(bones.hips)
    .cross(bones.leftUpperArm.clone().sub(bones.rightUpperArm))
    .normalize()
    // 背骨 × 左向き は後ろ向きになるので反転する
    .negate()

  return {
    keypoints,
    pelvis: bones.hips.clone(),
    headCenter,
    headRadius: 0.11 * headScale,
    headForward: forward,
    headRight: right,
    rightHandTip: handTipOf(bones.rightLowerArm, bones.rightHand),
    leftHandTip: handTipOf(bones.leftLowerArm, bones.leftHand),
    rightToe: toeOf(bones.rightFoot, bones.rightToes),
    leftToe: toeOf(bones.leftFoot, bones.leftToes),
    torsoForward,
    scale,
  }
}
