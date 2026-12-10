import type { Vector3 } from "three"
import {
  computeSkeleton,
  type Pose,
  poseJoints,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import { studioJointLimits } from "~/routes/($lang).generation_.studio/utils/studio-joint-limits"

/**
 * ポーズの破綻チェック（関節の可動域・体の貫通・床の下）。
 * ポーズ集を作るとき（scripts/studio-pose-library/build.py の find_breakage と同じ決まり）と、テストで使う
 */

type P = { x: number; y: number; z: number }

const sub = (a: P, b: P) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z })
const dot = (a: P, b: P) => a.x * b.x + a.y * b.y + a.z * b.z
const lerp = (a: P, b: P, t: number) => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  z: a.z + (b.z - a.z) * t,
})
const clamp01 = (value: number) => Math.max(0, Math.min(1, value))

/** 2 本の線分のいちばん近い距離 */
export const segmentDistance = (a0: P, a1: P, b0: P, b1: P) => {
  const d1 = sub(a1, a0)
  const d2 = sub(b1, b0)
  const r = sub(a0, b0)
  const a = dot(d1, d1)
  const e = dot(d2, d2)
  const f = dot(d2, r)
  const c = dot(d1, r)
  const b = dot(d1, d2)
  const denom = a * e - b * b
  let s = denom > 1e-9 ? clamp01((b * f - c * e) / denom) : 0
  let t = e > 1e-9 ? (b * s + f) / e : 0
  if (t < 0) {
    t = 0
    s = a > 1e-9 ? clamp01(-c / a) : 0
  } else if (t > 1) {
    t = 1
    s = a > 1e-9 ? clamp01((b - c) / a) : 0
  }
  const p = lerp(a0, a1, s)
  const q = lerp(b0, b1, t)
  const d = sub(p, q)
  return Math.sqrt(dot(d, d))
}

/**
 * 破綻の理由（無ければ null）
 * @param lift 浮かせる高さ（m）
 * @param options.skipLimits 可動域は見ない（手で作ったプリセットには、正座のひざのように可動域より深く曲げたものがある）
 */
export const findStudioPoseBreakage = (
  pose: Pose,
  lift = 0,
  options: { skipLimits?: boolean } = {},
): string | null => {
  for (const joint of options.skipLimits ? [] : poseJoints) {
    const limits = studioJointLimits[joint]
    for (const axis of ["pitch", "roll", "yaw"] as const) {
      const value = pose[joint][axis]
      if (
        !Number.isFinite(value) ||
        value < limits[axis].min - 0.8 ||
        value > limits[axis].max + 0.8
      ) {
        return `limit ${joint}.${axis}`
      }
    }
  }
  if (!(lift >= 0)) return "floor"
  const skeleton = computeSkeleton({
    id: "check",
    x: 0,
    z: 0,
    yaw: 0,
    height: 1.6,
    pose,
  })
  const k = skeleton.keypoints
  const all: Vector3[] = [
    ...k,
    skeleton.pelvis,
    skeleton.rightHandTip,
    skeleton.leftHandTip,
    skeleton.rightToe,
    skeleton.leftToe,
  ]
  // 床に着けた人形（浮きなし）で、床より下に点があれば破綻
  if (Math.min(...all.map((point) => point.y)) < -1e-6) return "floor"
  const pelvis = skeleton.pelvis
  const neck = k[1]
  const head = skeleton.headCenter
  const arms = [
    {
      side: "r",
      shoulder: k[2],
      elbow: k[3],
      wrist: k[4],
      hand: skeleton.rightHandTip,
    },
    {
      side: "l",
      shoulder: k[5],
      elbow: k[6],
      wrist: k[7],
      hand: skeleton.leftHandTip,
    },
  ]
  for (const arm of arms) {
    if (segmentDistance(arm.elbow, arm.hand, pelvis, neck) < 0.075) {
      return `arm-torso ${arm.side}`
    }
    if (
      segmentDistance(
        lerp(arm.shoulder, arm.elbow, 0.35),
        arm.elbow,
        pelvis,
        neck,
      ) < 0.07
    ) {
      return `upperarm-torso ${arm.side}`
    }
    if (
      segmentDistance(arm.elbow, arm.wrist, head, head) < 0.085 ||
      segmentDistance(
        lerp(arm.shoulder, arm.elbow, 0.4),
        arm.elbow,
        head,
        head,
      ) < 0.085
    ) {
      return `arm-head ${arm.side}`
    }
  }
  const thighR = [lerp(k[8], k[9], 0.35), k[9]] as const
  const thighL = [lerp(k[11], k[12], 0.35), k[12]] as const
  const shinR = [k[9], k[10]] as const
  const shinL = [k[12], k[13]] as const
  if (segmentDistance(...thighR, ...thighL) < 0.05) return "thigh-thigh"
  if (segmentDistance(...shinR, ...shinL) < 0.055) return "shin-shin"
  if (
    segmentDistance(...shinR, ...thighL) < 0.04 ||
    segmentDistance(...shinL, ...thighR) < 0.04
  ) {
    return "shin-thigh"
  }
  const upperSpine = lerp(pelvis, neck, 0.25)
  for (const [side, shin] of [
    ["r", shinR],
    ["l", shinL],
  ] as const) {
    if (segmentDistance(...shin, upperSpine, neck) < 0.08) {
      return `leg-torso ${side}`
    }
  }
  for (const segment of [thighR, thighL, shinR, shinL]) {
    if (segmentDistance(...segment, head, head) < 0.1) return "head-leg"
  }
  return null
}
