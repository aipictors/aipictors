import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/**
 * デッサン人形の表情（目・眉は左右別・口・舌・視線）。GLB のモーフ（scripts/studio/doll-face-v3.py が作る
 * eyeBlinkL・browUpL・mouthA など）の重みと、目・舌の骨（leftEye・rightEye・tongue1〜3）の動きにする。
 * モーフ・骨の無い人形・VRM では何もしない（前の人形 v2 の舌のモーフ tongueOut なども出す）
 */

export type StudioEyeId =
  | "open"
  | "half"
  | "jito"
  | "closed"
  | "wink"
  | "surprised"
  | "smile"

export type StudioMouthId =
  | "closed"
  | "smile"
  | "open"
  | "wide"
  | "a"
  | "o"
  | "pucker"
  | "frown"

export type StudioExpression = {
  leftEye: StudioEyeId
  rightEye: StudioEyeId
  mouth: StudioMouthId
  /** 舌の出し具合（0 しまう 〜 1 出す） */
  tongue: number
  /** 舌の長さ（0 〜 1） */
  tongueLength: number
  /** 舌の先の向き（-1 下 〜 1 上） */
  tongueAngle: number
  /** 舌の先の横の向き（-1 人形の右 〜 1 人形の左） */
  tongueSide: number
  /** 視線の横（-1 人形の右 〜 1 人形の左）・縦（-1 下 〜 1 上）。両目いっしょ */
  gazeX: number
  gazeY: number
  /** 眉の高さ（-1 下 〜 1 上）・角度（-1 怒り＝内側を下げる 〜 1 困り＝内側を上げる） */
  leftBrowHeight: number
  leftBrowAngle: number
  rightBrowHeight: number
  rightBrowAngle: number
}

export const studioEyeOptions: { id: StudioEyeId; label: MessageDescriptor }[] =
  [
    { id: "open", label: msg`開く` },
    { id: "half", label: msg`半目` },
    { id: "jito", label: msg`ジト目` },
    { id: "closed", label: msg`閉じる` },
    { id: "wink", label: msg`ウィンク` },
    { id: "surprised", label: msg`驚き` },
    { id: "smile", label: msg`笑顔` },
  ]

export const studioMouthOptions: {
  id: StudioMouthId
  label: MessageDescriptor
}[] = [
  { id: "closed", label: msg`閉じる` },
  { id: "smile", label: msg`微笑む` },
  { id: "open", label: msg`少し開ける` },
  { id: "wide", label: msg`大きく開ける` },
  { id: "a", label: msg`あ` },
  { id: "o", label: msg`お` },
  { id: "pucker", label: msg`すぼめる` },
  { id: "frown", label: msg`への字` },
]

export const createExpression = (): StudioExpression => ({
  leftEye: "open",
  rightEye: "open",
  mouth: "closed",
  tongue: 0,
  tongueLength: 0,
  tongueAngle: 0,
  tongueSide: 0,
  gazeX: 0,
  gazeY: 0,
  leftBrowHeight: 0,
  leftBrowAngle: 0,
  rightBrowHeight: 0,
  rightBrowAngle: 0,
})

const brows = (height: number, angle: number) => ({
  leftBrowHeight: height,
  leftBrowAngle: angle,
  rightBrowHeight: height,
  rightBrowAngle: angle,
})

/** 表情のプリセット（目・眉・口・舌・視線をまとめて。あとから個別に直せる） */
export const studioExpressionPresets: {
  id: string
  label: MessageDescriptor
  expression: StudioExpression
}[] = [
  { id: "neutral", label: msg`標準`, expression: createExpression() },
  {
    id: "smile",
    label: msg`笑顔`,
    expression: {
      ...createExpression(),
      ...brows(0.25, 0.2),
      leftEye: "smile",
      rightEye: "smile",
      mouth: "smile",
    },
  },
  {
    id: "wink",
    label: msg`ウィンク`,
    expression: {
      ...createExpression(),
      leftEye: "wink",
      mouth: "smile",
      leftBrowHeight: -0.3,
      rightBrowHeight: 0.2,
    },
  },
  {
    id: "shy",
    label: msg`照れ`,
    expression: {
      ...createExpression(),
      ...brows(0.1, 0.6),
      mouth: "smile",
      gazeX: 0.6,
      gazeY: -0.5,
    },
  },
  {
    id: "surprised",
    label: msg`驚き`,
    expression: {
      ...createExpression(),
      ...brows(1, 0.2),
      leftEye: "surprised",
      rightEye: "surprised",
      mouth: "o",
    },
  },
  {
    id: "troubled",
    label: msg`困り`,
    expression: {
      ...createExpression(),
      ...brows(0.2, 1),
      leftEye: "half",
      rightEye: "half",
      mouth: "frown",
      gazeY: -0.2,
    },
  },
  {
    id: "angry",
    label: msg`怒り`,
    expression: {
      ...createExpression(),
      ...brows(-0.4, -1),
      leftEye: "jito",
      rightEye: "jito",
      mouth: "frown",
    },
  },
  {
    id: "tongue",
    label: msg`舌出し`,
    expression: {
      ...createExpression(),
      leftEye: "wink",
      mouth: "open",
      tongue: 1,
    },
  },
  {
    id: "jito",
    label: msg`ジト目`,
    expression: {
      ...createExpression(),
      leftEye: "jito",
      rightEye: "jito",
      gazeX: 0.7,
    },
  },
]

const eyeIds = studioEyeOptions.map((item) => item.id)
const mouthIds = studioMouthOptions.map((item) => item.id)

const clamp = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback

/** 保存した値を直す（無ければ標準の顔） */
export const normalizeExpression = (value: unknown): StudioExpression => {
  const record =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {}
  const eye = (input: unknown): StudioEyeId =>
    eyeIds.includes(input as StudioEyeId) ? (input as StudioEyeId) : "open"
  return {
    leftEye: eye(record.leftEye),
    rightEye: eye(record.rightEye),
    mouth: mouthIds.includes(record.mouth as StudioMouthId)
      ? (record.mouth as StudioMouthId)
      : "closed",
    tongue: clamp(record.tongue, 0, 1, 0),
    tongueLength: clamp(record.tongueLength, 0, 1, 0),
    tongueAngle: clamp(record.tongueAngle, -1, 1, 0),
    tongueSide: clamp(record.tongueSide, -1, 1, 0),
    gazeX: clamp(record.gazeX, -1, 1, 0),
    gazeY: clamp(record.gazeY, -1, 1, 0),
    leftBrowHeight: clamp(record.leftBrowHeight, -1, 1, 0),
    leftBrowAngle: clamp(record.leftBrowAngle, -1, 1, 0),
    rightBrowHeight: clamp(record.rightBrowHeight, -1, 1, 0),
    rightBrowAngle: clamp(record.rightBrowAngle, -1, 1, 0),
  }
}

const eyeMorph: Record<StudioEyeId, string | null> = {
  open: null,
  half: "eyeHalf",
  jito: "eyeJito",
  closed: "eyeBlink",
  wink: "eyeWink",
  surprised: "eyeSurprise",
  smile: "eyeSmile",
}

const mouthMorph: Record<StudioMouthId, string | null> = {
  closed: null,
  smile: "mouthSmile",
  open: "mouthOpenSmall",
  wide: "mouthOpenWide",
  a: "mouthA",
  o: "mouthO",
  pucker: "mouthPucker",
  frown: "mouthFrown",
}

/** 表情のモーフの名前（GLB のモーフのうち、形に焼きこまずに毎回の重みで動かすもの） */
export const isExpressionMorph = (name: string) =>
  /^(eye|brow|mouth|tongue)[A-Z]/.test(name)

/** 表情 → モーフの重み（名前 → 0〜1）。ここに無い表情のモーフは 0 */
export const toExpressionWeights = (
  value: StudioExpression | undefined,
): Map<string, number> => {
  const expression = normalizeExpression(value)
  const weights = new Map<string, number>()
  const add = (name: string, weight: number) =>
    weights.set(name, Math.min(1, (weights.get(name) ?? 0) + weight))
  const left = eyeMorph[expression.leftEye]
  const right = eyeMorph[expression.rightEye]
  if (left !== null) add(`${left}L`, 1)
  if (right !== null) add(`${right}R`, 1)
  const brow = (side: "L" | "R", height: number, angle: number) => {
    if (height > 0) add(`browUp${side}`, height)
    if (height < 0) add(`browDown${side}`, -height)
    if (angle > 0) add(`browSad${side}`, angle)
    if (angle < 0) add(`browAngry${side}`, -angle)
  }
  brow("L", expression.leftBrowHeight, expression.leftBrowAngle)
  brow("R", expression.rightBrowHeight, expression.rightBrowAngle)
  const mouth = mouthMorph[expression.mouth]
  if (mouth !== null) add(mouth, 1)
  if (expression.tongue > 0) {
    add("tongueOut", expression.tongue)
    // 口を閉じたままなら、舌が出るぶん唇を少し開ける
    if (
      expression.mouth === "closed" ||
      expression.mouth === "smile" ||
      expression.mouth === "frown"
    ) {
      add("mouthOpenSmall", 0.8 * expression.tongue)
    }
    add("tongueLong", expression.tongueLength * expression.tongue)
    if (expression.tongueAngle > 0) {
      add("tongueUp", expression.tongueAngle * expression.tongue)
    } else if (expression.tongueAngle < 0) {
      add("tongueDown", -expression.tongueAngle * expression.tongue)
    }
  }
  return weights
}

/** 目・舌の骨の動き（studio-doll.client.ts の setExpression が骨に当てる。角度は度） */
export type StudioFaceRig = {
  /** 両目の向き（横 + = 人形の左、縦 + = 上。度） */
  eyeYaw: number
  eyePitch: number
  /** 舌の出し具合 0〜1・長さ 0〜1・先の上下 -1〜1・横 -1〜1 */
  tongueOut: number
  tongueLength: number
  tonguePitch: number
  tongueYaw: number
}

export const toFaceRig = (
  value: StudioExpression | undefined,
): StudioFaceRig => {
  const expression = normalizeExpression(value)
  return {
    eyeYaw: 25 * expression.gazeX,
    eyePitch: 18 * expression.gazeY,
    tongueOut: expression.tongue,
    tongueLength: expression.tongueLength * expression.tongue,
    tonguePitch: expression.tongueAngle * expression.tongue,
    tongueYaw: expression.tongueSide * expression.tongue,
  }
}
