import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import {
  createStandingPose,
  type JointRotation,
  type Pose,
  posePresets,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import type { StudioHandPresetId } from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"

/**
 * 3Dスタジオの人物のポーズのプリセット（人物のプロパティのいちばん上に、サムネで並べる）。
 * 生成画面の「3Dで構図」のポーズに、スタジオだけのポーズを足したもの
 */
export type StudioPosePreset = {
  id: string
  label: MessageDescriptor
  pose: Pose
  /** 手の形（無ければ今の手のまま） */
  hands?: { left?: StudioHandPresetId; right?: StudioHandPresetId }
  /** 床から浮かせる高さ（m。ジャンプ） */
  liftY?: number
}

const rot = (pitch = 0, roll = 0, yaw = 0): JointRotation => ({
  pitch,
  yaw,
  roll,
})

const preset = (changes: Partial<Pose>): Pose => ({
  ...createStandingPose(),
  ...changes,
})

const base = (id: string) =>
  posePresets.find((item) => item.id === id)?.pose ?? createStandingPose()

export const studioPosePresets: StudioPosePreset[] = [
  { id: "stand", label: msg`立つ`, pose: base("stand") },
  { id: "walk", label: msg`歩く`, pose: base("walk") },
  { id: "run", label: msg`走る`, pose: base("run"), hands: { left: "fist", right: "fist" } },
  { id: "chair", label: msg`座る`, pose: base("chair") },
  { id: "knees", label: msg`体育座り`, pose: base("knees") },
  {
    id: "seiza",
    label: msg`正座`,
    pose: preset({
      rightUpperArm: rot(22, 8),
      rightLowerArm: rot(55),
      leftUpperArm: rot(22, 8),
      leftLowerArm: rot(55),
      rightUpperLeg: rot(85, 4),
      rightLowerLeg: rot(-165),
      leftUpperLeg: rot(85, 4),
      leftLowerLeg: rot(-165),
    }),
  },
  { id: "lie", label: msg`寝ころぶ`, pose: base("lie") },
  { id: "wave", label: msg`手を振る`, pose: base("wave"), hands: { right: "open" } },
  {
    id: "arms-crossed",
    label: msg`腕組み`,
    pose: preset({
      head: rot(-4),
      rightUpperArm: rot(28, 12),
      rightLowerArm: rot(105, 0, -55),
      leftUpperArm: rot(24, 12),
      leftLowerArm: rot(100, 0, -55),
      rightUpperLeg: rot(0, 5),
      leftUpperLeg: rot(0, 5),
    }),
    hands: { left: "closed", right: "closed" },
  },
  {
    id: "think",
    label: msg`考える`,
    pose: preset({
      head: rot(8, 8),
      rightUpperArm: rot(35, 6),
      rightLowerArm: rot(140),
      leftUpperArm: rot(18, 8),
      leftLowerArm: rot(85, 0, -50),
    }),
    hands: { right: "point", left: "relax" },
  },
  {
    id: "peace",
    label: msg`ピース`,
    pose: preset({
      head: rot(0, 8),
      rightUpperArm: rot(25, 40),
      rightLowerArm: rot(125),
    }),
    hands: { right: "peace" },
  },
  { id: "look-back", label: msg`振り返る`, pose: base("look-back") },
  {
    id: "jump",
    label: msg`ジャンプ`,
    pose: preset({
      head: rot(-8),
      rightUpperArm: rot(10, 150),
      rightLowerArm: rot(10),
      leftUpperArm: rot(10, 150),
      leftLowerArm: rot(10),
      rightUpperLeg: rot(35, 6),
      rightLowerLeg: rot(-95),
      leftUpperLeg: rot(15, 6),
      leftLowerLeg: rot(-60),
    }),
    hands: { left: "open", right: "open" },
    liftY: 0.35,
  },
  {
    id: "chin-rest",
    label: msg`頬杖`,
    pose: preset({
      torso: rot(15),
      head: rot(5, 14),
      rightUpperArm: rot(70, 10),
      rightLowerArm: rot(145),
      leftUpperArm: rot(45, 8),
      leftLowerArm: rot(85, 0, -40),
      rightUpperLeg: rot(88, 6),
      rightLowerLeg: rot(-88),
      leftUpperLeg: rot(88, 6),
      leftLowerLeg: rot(-88),
    }),
    hands: { right: "closed" },
  },
  {
    id: "lean",
    label: msg`前かがみ`,
    pose: preset({
      torso: rot(38),
      head: rot(-28),
      rightUpperArm: rot(45, 10),
      rightLowerArm: rot(10),
      leftUpperArm: rot(45, 10),
      leftLowerArm: rot(10),
      rightUpperLeg: rot(10, 5),
      rightLowerLeg: rot(-15),
      leftUpperLeg: rot(10, 5),
      leftLowerLeg: rot(-15),
    }),
  },
  { id: "raise", label: msg`手を挙げる`, pose: base("raise"), hands: { right: "open" } },
  { id: "banzai", label: msg`バンザイ`, pose: base("banzai"), hands: { left: "open", right: "open" } },
  { id: "hips", label: msg`腰に手`, pose: base("hips") },
  { id: "kneel", label: msg`ひざ立ち`, pose: base("kneel") },
]

export const findStudioPosePreset = (id: string) =>
  studioPosePresets.find((item) => item.id === id) ?? null

/** ポーズのサムネ（scripts/studio/pose-thumbnails.mjs で人形を 3D で撮って置く） */
export const studioPoseThumbnailUrl = (id: string) =>
  `/generation/studio/poses/${id}.webp`
