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
  /** 全年齢（既定）か R18。R18 は成人体型の人形だけに当てられる */
  rating?: "all" | "r18"
  /** 生成のプロンプトに足す言葉（その人物の割り当てプロンプトへ） */
  tags?: string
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
  {
    id: "run",
    label: msg`走る`,
    pose: base("run"),
    hands: { left: "fist", right: "fist" },
  },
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
  {
    id: "wave",
    label: msg`手を振る`,
    pose: base("wave"),
    hands: { right: "open" },
  },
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
  {
    id: "raise",
    label: msg`手を挙げる`,
    pose: base("raise"),
    hands: { right: "open" },
  },
  {
    id: "banzai",
    label: msg`バンザイ`,
    pose: base("banzai"),
    hands: { left: "open", right: "open" },
  },
  { id: "hips", label: msg`腰に手`, pose: base("hips") },
  { id: "kneel", label: msg`ひざ立ち`, pose: base("kneel") },
  {
    id: "crouch",
    label: msg`しゃがむ`,
    pose: preset({
      torso: rot(22),
      head: rot(-12),
      rightUpperArm: rot(45, 8),
      rightLowerArm: rot(50),
      leftUpperArm: rot(45, 8),
      leftLowerArm: rot(50),
      rightUpperLeg: rot(115, 14),
      rightLowerLeg: rot(-135),
      leftUpperLeg: rot(115, 14),
      leftLowerLeg: rot(-135),
    }),
  },
  {
    id: "side-sit",
    label: msg`横座り`,
    pose: preset({
      torso: rot(0, -6),
      head: rot(0, 6),
      rightUpperArm: rot(-35, 20),
      rightLowerArm: rot(10),
      leftUpperArm: rot(30, 10),
      leftLowerArm: rot(60),
      rightUpperLeg: rot(85, 0, -30),
      rightLowerLeg: rot(-150),
      leftUpperLeg: rot(85, 0, -45),
      leftLowerLeg: rot(-150),
    }),
  },
  {
    id: "cross-legged",
    label: msg`あぐら`,
    pose: preset({
      torso: rot(6),
      rightUpperArm: rot(30, 10),
      rightLowerArm: rot(40),
      leftUpperArm: rot(30, 10),
      leftLowerArm: rot(40),
      rightUpperLeg: rot(75, 48),
      rightLowerLeg: rot(-125),
      leftUpperLeg: rot(75, 48),
      leftLowerLeg: rot(-125),
    }),
  },
  {
    id: "heart-hands",
    label: msg`ハート手`,
    pose: preset({
      head: rot(0, 8),
      rightUpperArm: rot(70, 25),
      rightLowerArm: rot(120, 0, -35),
      leftUpperArm: rot(70, 25),
      leftLowerArm: rot(120, 0, -35),
    }),
    hands: { left: "heart", right: "heart" },
  },
  {
    id: "salute",
    label: msg`敬礼`,
    pose: preset({
      head: rot(-3),
      rightUpperArm: rot(30, 75),
      rightLowerArm: rot(135),
      leftUpperArm: rot(0, 6),
    }),
    hands: { right: "open" },
  },
  {
    id: "blow-kiss",
    label: msg`投げキス`,
    pose: preset({
      head: rot(-4, 10),
      torso: rot(0, 0, 6),
      rightUpperArm: rot(50, 35),
      rightLowerArm: rot(130),
      leftUpperArm: rot(10, 18),
    }),
    hands: { right: "open" },
  },
  {
    id: "stretch",
    label: msg`伸び`,
    pose: preset({
      torso: rot(-10),
      head: rot(-18),
      rightUpperArm: rot(0, 170),
      rightLowerArm: rot(5),
      leftUpperArm: rot(0, 170),
      leftLowerArm: rot(5),
      rightUpperLeg: rot(0, 4),
      leftUpperLeg: rot(0, 4),
    }),
    hands: { left: "closed", right: "closed" },
  },
  {
    id: "selfie",
    label: msg`自撮り`,
    pose: preset({
      head: rot(0, 8, -10),
      rightUpperArm: rot(75, 20),
      rightLowerArm: rot(35),
      leftUpperArm: rot(25, 12),
      leftLowerArm: rot(110),
    }),
    hands: { left: "peace" },
  },
]

/**
 * R18 のポーズ（成人向けイラストの定番。成人体型の人形だけに当てる）。
 * ここでは「全年齢」の一覧には出さず、R18 の切り替えのときだけ出す
 */
export const studioR18PosePresets: StudioPosePreset[] = [
  {
    id: "r18-m-spread",
    rating: "r18",
    label: msg`M字開脚`,
    tags: "m legs, spread legs, lying on back",
    pose: preset({
      body: rot(-90),
      head: rot(-12),
      rightUpperArm: rot(15, 22),
      rightLowerArm: rot(20),
      leftUpperArm: rot(15, 22),
      leftLowerArm: rot(20),
      rightUpperLeg: rot(115, 52),
      rightLowerLeg: rot(-125),
      leftUpperLeg: rot(115, 52),
      leftLowerLeg: rot(-125),
    }),
  },
  {
    id: "r18-all-fours",
    rating: "r18",
    label: msg`四つん這い`,
    tags: "all fours, on all fours, looking at viewer",
    pose: preset({
      body: rot(90),
      head: rot(-70),
      rightUpperArm: rot(90, 6),
      rightLowerArm: rot(0),
      leftUpperArm: rot(90, 6),
      leftLowerArm: rot(0),
      rightUpperLeg: rot(90, 6),
      rightLowerLeg: rot(-90),
      leftUpperLeg: rot(90, 6),
      leftLowerLeg: rot(-90),
    }),
  },
  {
    id: "r18-girl-sit-spread",
    rating: "r18",
    label: msg`女の子座り開脚`,
    tags: "wariza, sitting, spread legs",
    pose: preset({
      torso: rot(-6),
      rightUpperArm: rot(30, 10),
      rightLowerArm: rot(35),
      leftUpperArm: rot(30, 10),
      leftLowerArm: rot(35),
      rightUpperLeg: rot(85, 14, 40),
      rightLowerLeg: rot(-160),
      leftUpperLeg: rot(85, 14, -40),
      leftLowerLeg: rot(-160),
    }),
  },
  {
    id: "r18-lie-knees-up",
    rating: "r18",
    label: msg`仰向け膝立て`,
    tags: "lying on back, knees up, spread legs",
    pose: preset({
      body: rot(-90),
      head: rot(0, 0, 10),
      rightUpperArm: rot(10, 35),
      leftUpperArm: rot(10, 35),
      rightUpperLeg: rot(70, 22),
      rightLowerLeg: rot(-115),
      leftUpperLeg: rot(70, 22),
      leftLowerLeg: rot(-115),
    }),
  },
  {
    id: "r18-prone-hips-up",
    rating: "r18",
    label: msg`うつ伏せ尻上げ`,
    tags: "top-down bottom-up, prone, ass up, face down",
    pose: preset({
      body: rot(90),
      torso: rot(-25),
      head: rot(-55),
      rightUpperArm: rot(160, 18),
      rightLowerArm: rot(25),
      leftUpperArm: rot(160, 18),
      leftLowerArm: rot(25),
      rightUpperLeg: rot(95, 10),
      rightLowerLeg: rot(-100),
      leftUpperLeg: rot(95, 10),
      leftLowerLeg: rot(-100),
    }),
  },
  {
    id: "r18-hug-knees",
    rating: "r18",
    label: msg`脚を抱える`,
    tags: "legs up, holding own legs, lying on back",
    pose: preset({
      body: rot(-90),
      head: rot(-25),
      rightUpperArm: rot(95, 8),
      rightLowerArm: rot(60),
      leftUpperArm: rot(95, 8),
      leftLowerArm: rot(60),
      rightUpperLeg: rot(125, 22),
      rightLowerLeg: rot(-135),
      leftUpperLeg: rot(125, 22),
      leftLowerLeg: rot(-135),
    }),
  },
  {
    id: "r18-lean-back-open",
    rating: "r18",
    label: msg`手をついて脚を開く`,
    tags: "sitting, spread legs, leaning back, hands on floor",
    pose: preset({
      torso: rot(-14),
      head: rot(10),
      rightUpperArm: rot(-55, 18),
      rightLowerArm: rot(8),
      leftUpperArm: rot(-55, 18),
      leftLowerArm: rot(8),
      rightUpperLeg: rot(112, 30),
      rightLowerLeg: rot(-8),
      leftUpperLeg: rot(112, 30),
      leftLowerLeg: rot(-8),
    }),
  },
  {
    id: "r18-kneel-spread",
    rating: "r18",
    label: msg`膝立ち開脚`,
    tags: "kneeling, spread legs, hands on thighs",
    pose: preset({
      torso: rot(8),
      head: rot(-6),
      rightUpperArm: rot(25, 10),
      rightLowerArm: rot(55),
      leftUpperArm: rot(25, 10),
      leftLowerArm: rot(55),
      rightUpperLeg: rot(0, 28),
      rightLowerLeg: rot(-90),
      leftUpperLeg: rot(0, 28),
      leftLowerLeg: rot(-90),
    }),
  },
  {
    id: "r18-bend-over",
    rating: "r18",
    label: msg`前かがみで見返る`,
    tags: "bent over, from behind, looking back",
    pose: preset({
      torso: rot(70),
      head: rot(-55, 0, 70),
      rightUpperArm: rot(60, 8),
      rightLowerArm: rot(6),
      leftUpperArm: rot(60, 8),
      leftLowerArm: rot(6),
      rightUpperLeg: rot(8, 5),
      rightLowerLeg: rot(-10),
      leftUpperLeg: rot(8, 5),
      leftLowerLeg: rot(-10),
    }),
  },
  {
    id: "r18-leg-up",
    rating: "r18",
    label: msg`片脚を上げて寝る`,
    tags: "lying on back, leg up, spread legs",
    pose: preset({
      body: rot(-90),
      head: rot(0, 0, 18),
      rightUpperArm: rot(10, 40),
      leftUpperArm: rot(60, 10),
      leftLowerArm: rot(60),
      rightUpperLeg: rot(150, 10),
      rightLowerLeg: rot(-10),
      leftUpperLeg: rot(25, 35),
      leftLowerLeg: rot(-70),
    }),
  },
  {
    id: "r18-look-back-hips",
    rating: "r18",
    label: msg`お尻を向けて振り返る`,
    tags: "from behind, looking back, ass focus, bent over",
    pose: preset({
      torso: rot(32),
      head: rot(-22, 0, 65),
      rightUpperArm: rot(30, 10),
      rightLowerArm: rot(20),
      leftUpperArm: rot(30, 10),
      leftLowerArm: rot(20),
      rightUpperLeg: rot(10, 6),
      leftUpperLeg: rot(10, 6),
    }),
  },
  {
    id: "r18-lie-arms-up",
    rating: "r18",
    label: msg`仰向けで腕を上げる`,
    tags: "lying on back, arms up, spread legs",
    pose: preset({
      body: rot(-90),
      head: rot(0, 0, 14),
      rightUpperArm: rot(170, 20),
      rightLowerArm: rot(10),
      leftUpperArm: rot(170, 20),
      leftLowerArm: rot(10),
      rightUpperLeg: rot(15, 22),
      rightLowerLeg: rot(-30),
      leftUpperLeg: rot(15, 22),
      leftLowerLeg: rot(-30),
    }),
  },
  {
    id: "r18-side-lie",
    rating: "r18",
    label: msg`横向きに寝る`,
    tags: "lying on side, bent knees, looking at viewer",
    pose: preset({
      body: rot(0, 90),
      head: rot(0, 0, 10),
      rightUpperArm: rot(60, 10),
      rightLowerArm: rot(70),
      leftUpperArm: rot(10, 15),
      rightUpperLeg: rot(40, 8),
      rightLowerLeg: rot(-80),
      leftUpperLeg: rot(65, 8),
      leftLowerLeg: rot(-95),
    }),
  },
]

export const findStudioPosePreset = (id: string) =>
  studioPosePresets.find((item) => item.id === id) ??
  studioR18PosePresets.find((item) => item.id === id) ??
  null
