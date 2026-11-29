import { Quaternion, Vector3 } from "three"
import type { SceneCharacter } from "~/routes/($lang).generation._index/utils/scene-3d-character"

/**
 * 3D で構図を作る画面の、人形の骨格・ポーズ・カメラのアングルの計算（描画はしない）
 *
 * 座標は Y が上、人形は +Z を向いて立つ（人形の右手は -X 側）。長さはメートル。
 */

/** 関節の回し方（度）。pitch は前へ、roll は外（体の横）へ、yaw はひねり */
export type JointRotation = {
  pitch: number
  yaw: number
  roll: number
}

export type PoseJoint =
  | "body"
  | "torso"
  | "head"
  | "rightUpperArm"
  | "rightLowerArm"
  | "leftUpperArm"
  | "leftLowerArm"
  | "rightUpperLeg"
  | "rightLowerLeg"
  | "leftUpperLeg"
  | "leftLowerLeg"

export type Pose = Record<PoseJoint, JointRotation>

export const poseJoints: PoseJoint[] = [
  "body",
  "torso",
  "head",
  "rightUpperArm",
  "rightLowerArm",
  "leftUpperArm",
  "leftLowerArm",
  "rightUpperLeg",
  "rightLowerLeg",
  "leftUpperLeg",
  "leftLowerLeg",
]

export const poseJointLabels: Record<PoseJoint, [string, string]> = {
  body: ["体全体", "Whole body"],
  torso: ["上半身", "Upper body"],
  head: ["頭", "Head"],
  rightUpperArm: ["右の上腕", "Right upper arm"],
  rightLowerArm: ["右のひじ", "Right elbow"],
  leftUpperArm: ["左の上腕", "Left upper arm"],
  leftLowerArm: ["左のひじ", "Left elbow"],
  rightUpperLeg: ["右のもも", "Right thigh"],
  rightLowerLeg: ["右のひざ", "Right knee"],
  leftUpperLeg: ["左のもも", "Left thigh"],
  leftLowerLeg: ["左のひざ", "Left knee"],
}

/** 人形 1 体の置き方 */
/** 人形の色（3D の画面と、人形を選ぶボタンで同じ色） */
export const scenePersonColors = [
  "#f4a3b8",
  "#8fc7f4",
  "#a8e0a0",
  "#f6d38a",
  "#c9a8f0",
]

export type ScenePerson = {
  id: string
  /** 床の上の位置 */
  x: number
  z: number
  /** 向き（度）。0 で +Z（カメラの初期位置）を向く */
  yaw: number
  /** 身長（メートル） */
  height: number
  pose: Pose
  /** キャラ（見た目のタグ）。無ければプロンプトのまま */
  character?: SceneCharacter | null
}

const zero = (): JointRotation => ({ pitch: 0, yaw: 0, roll: 0 })

const rot = (pitch = 0, roll = 0, yaw = 0): JointRotation => ({
  pitch,
  yaw,
  roll,
})

export const createStandingPose = (): Pose => ({
  body: zero(),
  torso: zero(),
  head: zero(),
  rightUpperArm: rot(0, 8),
  rightLowerArm: rot(8),
  leftUpperArm: rot(0, 8),
  leftLowerArm: rot(8),
  rightUpperLeg: rot(0, 2),
  rightLowerLeg: zero(),
  leftUpperLeg: rot(0, 2),
  leftLowerLeg: zero(),
})

export type PosePreset = {
  id: string
  label: string
  labelEn: string
  pose: Pose
}

const preset = (changes: Partial<Pose>): Pose => ({
  ...createStandingPose(),
  ...changes,
})

export const posePresets: PosePreset[] = [
  {
    id: "stand",
    label: "立つ",
    labelEn: "Stand",
    pose: createStandingPose(),
  },
  {
    id: "walk",
    label: "歩く",
    labelEn: "Walk",
    pose: preset({
      rightUpperArm: rot(-22, 6),
      rightLowerArm: rot(18),
      leftUpperArm: rot(22, 6),
      leftLowerArm: rot(22),
      rightUpperLeg: rot(24),
      rightLowerLeg: rot(-8),
      leftUpperLeg: rot(-18),
      leftLowerLeg: rot(-24),
    }),
  },
  {
    id: "run",
    label: "走る",
    labelEn: "Run",
    pose: preset({
      torso: rot(12),
      rightUpperArm: rot(-45, 10),
      rightLowerArm: rot(90),
      leftUpperArm: rot(50, 10),
      leftLowerArm: rot(90),
      rightUpperLeg: rot(55),
      rightLowerLeg: rot(-85),
      leftUpperLeg: rot(-25),
      leftLowerLeg: rot(-70),
    }),
  },
  {
    id: "wave",
    label: "手を振る",
    labelEn: "Wave",
    pose: preset({
      head: rot(0, -6),
      rightUpperArm: rot(10, 75),
      rightLowerArm: rot(0, 80),
    }),
  },
  {
    id: "raise",
    label: "手を挙げる",
    labelEn: "Hand up",
    pose: preset({
      rightUpperArm: rot(10, 165),
      rightLowerArm: rot(10),
    }),
  },
  {
    id: "banzai",
    label: "バンザイ",
    labelEn: "Both hands up",
    pose: preset({
      head: rot(-10),
      rightUpperArm: rot(10, 155),
      rightLowerArm: rot(5),
      leftUpperArm: rot(10, 155),
      leftLowerArm: rot(5),
    }),
  },
  {
    id: "hips",
    label: "腰に手",
    labelEn: "Hands on hips",
    pose: preset({
      rightUpperArm: rot(-10, 40),
      rightLowerArm: rot(0, -95),
      leftUpperArm: rot(-10, 40),
      leftLowerArm: rot(0, -95),
      rightUpperLeg: rot(0, 6),
      leftUpperLeg: rot(0, 6),
    }),
  },
  {
    id: "look-back",
    label: "振り返る",
    labelEn: "Look back",
    pose: preset({
      torso: rot(0, 0, 35),
      head: rot(0, 0, 55),
      rightUpperArm: rot(-10, 10),
      leftUpperArm: rot(10, 10),
    }),
  },
  {
    id: "chair",
    label: "いすに座る",
    labelEn: "Sit on chair",
    pose: preset({
      rightUpperArm: rot(25, 8),
      rightLowerArm: rot(45),
      leftUpperArm: rot(25, 8),
      leftLowerArm: rot(45),
      rightUpperLeg: rot(88, 6),
      rightLowerLeg: rot(-88),
      leftUpperLeg: rot(88, 6),
      leftLowerLeg: rot(-88),
    }),
  },
  {
    id: "knees",
    label: "体育座り",
    labelEn: "Hug knees",
    pose: preset({
      torso: rot(10),
      rightUpperArm: rot(55, 8),
      rightLowerArm: rot(40),
      leftUpperArm: rot(55, 8),
      leftLowerArm: rot(40),
      rightUpperLeg: rot(125, 8),
      rightLowerLeg: rot(-140),
      leftUpperLeg: rot(125, 8),
      leftLowerLeg: rot(-140),
    }),
  },
  {
    id: "kneel",
    label: "ひざ立ち",
    labelEn: "Kneel",
    pose: preset({
      rightUpperLeg: rot(0, 6),
      rightLowerLeg: rot(-90),
      leftUpperLeg: rot(0, 6),
      leftLowerLeg: rot(-90),
    }),
  },
  {
    id: "lie",
    label: "寝ころぶ",
    labelEn: "Lie down",
    pose: preset({
      body: rot(-90),
      head: rot(0, 0, 20),
      rightUpperArm: rot(0, 30),
      leftUpperArm: rot(0, 30),
    }),
  },
]

/**
 * 左右を入れ替えたポーズ
 */
export const mirrorPose = (pose: Pose): Pose => {
  const center = (value: JointRotation): JointRotation => ({
    pitch: value.pitch,
    yaw: -value.yaw,
    roll: -value.roll,
  })
  return {
    body: center(pose.body),
    torso: center(pose.torso),
    head: center(pose.head),
    rightUpperArm: { ...pose.leftUpperArm, yaw: -pose.leftUpperArm.yaw },
    rightLowerArm: { ...pose.leftLowerArm, yaw: -pose.leftLowerArm.yaw },
    leftUpperArm: { ...pose.rightUpperArm, yaw: -pose.rightUpperArm.yaw },
    leftLowerArm: { ...pose.rightLowerArm, yaw: -pose.rightLowerArm.yaw },
    rightUpperLeg: { ...pose.leftUpperLeg, yaw: -pose.leftUpperLeg.yaw },
    rightLowerLeg: { ...pose.leftLowerLeg, yaw: -pose.leftLowerLeg.yaw },
    leftUpperLeg: { ...pose.rightUpperLeg, yaw: -pose.rightUpperLeg.yaw },
    leftLowerLeg: { ...pose.rightLowerLeg, yaw: -pose.rightLowerLeg.yaw },
  }
}

const deg = Math.PI / 180
const axisX = new Vector3(1, 0, 0)
const axisY = new Vector3(0, 1, 0)
const axisZ = new Vector3(0, 0, 1)

/**
 * 関節の回転。下へ伸びる手足は pitch で前へ・roll で外へ、上へ伸びる胴と頭は pitch で前へ倒れ・roll で左へ傾く
 * @param side 左 1、右 -1、体の中心 0
 */
const jointQuaternion = (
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

/** 身長 1.6m のときの体の寸法 */
const body = {
  pelvisHeight: 0.86,
  spine: 0.48,
  shoulderX: 0.16,
  shoulderY: -0.04,
  upperArm: 0.27,
  lowerArm: 0.25,
  hand: 0.08,
  hipX: 0.09,
  upperLeg: 0.4,
  lowerLeg: 0.4,
  headCenter: 0.12,
  headRadius: 0.11,
}

export const baseHeight = 1.6

/** OpenPose（COCO 18 点）の順番 */
export const openposeKeypointNames = [
  "nose",
  "neck",
  "rightShoulder",
  "rightElbow",
  "rightWrist",
  "leftShoulder",
  "leftElbow",
  "leftWrist",
  "rightHip",
  "rightKnee",
  "rightAnkle",
  "leftHip",
  "leftKnee",
  "leftAnkle",
  "rightEye",
  "leftEye",
  "rightEar",
  "leftEar",
] as const

export type OpenposeKeypointName = (typeof openposeKeypointNames)[number]

export type PersonSkeleton = {
  /** OpenPose の 18 点（openposeKeypointNames の順） */
  keypoints: Vector3[]
  pelvis: Vector3
  headCenter: Vector3
  headRadius: number
  /** 顔の向き */
  headForward: Vector3
  /** 頭の右（人形から見て） */
  headRight: Vector3
  rightHandTip: Vector3
  leftHandTip: Vector3
  rightToe: Vector3
  leftToe: Vector3
  /** 体の向き（胴体の前） */
  torsoForward: Vector3
  scale: number
}

/**
 * 人形の関節の位置を出す（いちばん低い所が床に着くように上下をそろえる）
 */
export const computeSkeleton = (person: ScenePerson): PersonSkeleton => {
  const s = person.height / baseHeight
  const pose = person.pose
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z)

  const personQ = new Quaternion().setFromAxisAngle(axisY, person.yaw * deg)
  const rootQ = personQ.clone().multiply(jointQuaternion(pose.body, "up", 0))
  const pelvis = v(person.x, body.pelvisHeight * s, person.z)

  const at = (origin: Vector3, q: Quaternion, offset: Vector3) =>
    origin.clone().add(offset.multiplyScalar(s).applyQuaternion(q))

  const torsoQ = rootQ.clone().multiply(jointQuaternion(pose.torso, "up", 0))
  const neck = at(pelvis, torsoQ, v(0, body.spine, 0))
  const headQ = torsoQ.clone().multiply(jointQuaternion(pose.head, "up", 0))
  const headCenter = at(neck, headQ, v(0, body.headCenter, 0))
  const nose = at(neck, headQ, v(0, 0.11, 0.105))
  const rightEye = at(neck, headQ, v(-0.04, 0.14, 0.09))
  const leftEye = at(neck, headQ, v(0.04, 0.14, 0.09))
  const rightEar = at(neck, headQ, v(-0.1, 0.12, 0))
  const leftEar = at(neck, headQ, v(0.1, 0.12, 0))
  const headTop = at(neck, headQ, v(0, body.headCenter + body.headRadius, 0))

  const arm = (side: -1 | 1, upper: JointRotation, lower: JointRotation) => {
    const shoulder = at(
      neck,
      torsoQ,
      v(side * body.shoulderX, body.shoulderY, 0),
    )
    const upperQ = torsoQ.clone().multiply(jointQuaternion(upper, "down", side))
    const elbow = at(shoulder, upperQ, v(0, -body.upperArm, 0))
    const lowerQ = upperQ.clone().multiply(jointQuaternion(lower, "down", side))
    const wrist = at(elbow, lowerQ, v(0, -body.lowerArm, 0))
    const tip = at(wrist, lowerQ, v(0, -body.hand, 0))
    return { shoulder, elbow, wrist, tip }
  }

  const leg = (side: -1 | 1, upper: JointRotation, lower: JointRotation) => {
    const hip = at(pelvis, rootQ, v(side * body.hipX, 0, 0))
    const upperQ = rootQ.clone().multiply(jointQuaternion(upper, "down", side))
    const knee = at(hip, upperQ, v(0, -body.upperLeg, 0))
    const lowerQ = upperQ.clone().multiply(jointQuaternion(lower, "down", side))
    const ankle = at(knee, lowerQ, v(0, -body.lowerLeg, 0))
    const toe = at(ankle, lowerQ, v(0, -0.04, 0.12))
    return { hip, knee, ankle, toe }
  }

  const rightArm = arm(-1, pose.rightUpperArm, pose.rightLowerArm)
  const leftArm = arm(1, pose.leftUpperArm, pose.leftLowerArm)
  const rightLeg = leg(-1, pose.rightUpperLeg, pose.rightLowerLeg)
  const leftLeg = leg(1, pose.leftUpperLeg, pose.leftLowerLeg)

  const keypoints = [
    nose,
    neck,
    rightArm.shoulder,
    rightArm.elbow,
    rightArm.wrist,
    leftArm.shoulder,
    leftArm.elbow,
    leftArm.wrist,
    rightLeg.hip,
    rightLeg.knee,
    rightLeg.ankle,
    leftLeg.hip,
    leftLeg.knee,
    leftLeg.ankle,
    rightEye,
    leftEye,
    rightEar,
    leftEar,
  ]

  const extra = [
    pelvis,
    headCenter,
    rightArm.tip,
    leftArm.tip,
    rightLeg.toe,
    leftLeg.toe,
  ]

  // 床に着ける（頭は球なので一番上と横も見る）
  const lowest = Math.min(
    ...keypoints.map((point) => point.y),
    ...extra.map((point) => point.y),
    headTop.y,
    headCenter.y - body.headRadius * s,
  )
  const lift = 0.04 * s - lowest
  for (const point of [...keypoints, ...extra]) {
    point.y += lift
  }

  return {
    keypoints,
    pelvis,
    headCenter,
    headRadius: body.headRadius * s,
    headForward: v(0, 0, 1).applyQuaternion(headQ),
    headRight: v(-1, 0, 0).applyQuaternion(headQ),
    rightHandTip: rightArm.tip,
    leftHandTip: leftArm.tip,
    rightToe: rightLeg.toe,
    leftToe: leftLeg.toe,
    torsoForward: v(0, 0, 1).applyQuaternion(torsoQ),
    scale: s,
  }
}

/**
 * カメラから見えない顔の点（後ろ向きの目と鼻、反対側の耳）を外す。OpenPose の検出と同じ見え方にする
 * @returns 点ごとに描くかどうか
 */
export const findVisibleKeypoints = (
  skeleton: PersonSkeleton,
  cameraPosition: Vector3,
): boolean[] => {
  const toCamera = cameraPosition.clone().sub(skeleton.headCenter).normalize()
  const facing = skeleton.headForward.dot(toCamera)
  const rightSide = skeleton.headRight.dot(toCamera)
  return skeleton.keypoints.map((_, index) => {
    const name = openposeKeypointNames[index]
    if (name === "nose") return facing > -0.25
    if (name === "rightEye") return facing > -0.1 && rightSide > -0.55
    if (name === "leftEye") return facing > -0.1 && -rightSide > -0.55
    if (name === "rightEar") return rightSide > -0.25
    if (name === "leftEar") return -rightSide > -0.25
    return true
  })
}

/** OpenPose の線（0 始まり）と色。controlnet_aux の draw_bodypose と同じ */
export const openposeLimbs: [number, number][] = [
  [1, 2],
  [1, 5],
  [2, 3],
  [3, 4],
  [5, 6],
  [6, 7],
  [1, 8],
  [8, 9],
  [9, 10],
  [1, 11],
  [11, 12],
  [12, 13],
  [1, 0],
  [0, 14],
  [14, 16],
  [0, 15],
  [15, 17],
]

export const openposeColors: [number, number, number][] = [
  [255, 0, 0],
  [255, 85, 0],
  [255, 170, 0],
  [255, 255, 0],
  [170, 255, 0],
  [85, 255, 0],
  [0, 255, 0],
  [0, 255, 85],
  [0, 255, 170],
  [0, 255, 255],
  [0, 170, 255],
  [0, 85, 255],
  [0, 0, 255],
  [85, 0, 255],
  [170, 0, 255],
  [255, 0, 255],
  [255, 0, 170],
  [255, 0, 85],
]

export type ProjectedKeypoint = { x: number; y: number } | null

/**
 * 画面上の点から OpenPose の棒人間を描く（黒地に色の棒と点）
 * @param people 人ごとの 18 点（見えない点は null）。x, y はピクセル
 */
export const drawOpenpose = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  people: ProjectedKeypoint[][],
  options: { background?: boolean } = {},
) => {
  if (options.background !== false) {
    ctx.fillStyle = "#000"
    ctx.fillRect(0, 0, width, height)
  }
  // 前処理は 512px で描いてから広げるので、太さもそれに合わせる
  const unit = Math.min(width, height) / 512
  const stickWidth = 4 * unit
  for (const points of people) {
    openposeLimbs.forEach(([a, b], index) => {
      const p = points[a]
      const q = points[b]
      if (p === null || q === null) return
      const [r, g, bl] = openposeColors[index]
      const length = Math.hypot(q.x - p.x, q.y - p.y)
      const angle = Math.atan2(q.y - p.y, q.x - p.x)
      ctx.fillStyle = `rgba(${r}, ${g}, ${bl}, 0.6)`
      ctx.beginPath()
      ctx.ellipse(
        (p.x + q.x) / 2,
        (p.y + q.y) / 2,
        length / 2,
        stickWidth,
        angle,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    })
    points.forEach((point, index) => {
      if (point === null) return
      const [r, g, b] = openposeColors[index]
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`
      ctx.beginPath()
      ctx.arc(point.x, point.y, 4 * unit, 0, Math.PI * 2)
      ctx.fill()
    })
  }
}

/**
 * -180〜180 度にそろえる
 */
export const normalizeDegrees = (value: number) => {
  const wrapped = ((((value + 180) % 360) + 360) % 360) - 180
  return wrapped === -180 ? 180 : wrapped
}
