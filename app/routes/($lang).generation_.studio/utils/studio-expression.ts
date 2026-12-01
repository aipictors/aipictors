import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/**
 * デッサン人形の表情（目は左右別・口・舌）。GLB のモーフ（scripts/studio/tripo-doll2-build.py が作る
 * eyeBlinkL・mouthA・tongueOut など）の重みにする。モーフの無い人形・VRM では何もしない
 */

export type StudioEyeId =
  | "open"
  | "half"
  | "jito"
  | "closed"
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
}

export const studioEyeOptions: { id: StudioEyeId; label: MessageDescriptor }[] =
  [
    { id: "open", label: msg`開く` },
    { id: "half", label: msg`半目` },
    { id: "jito", label: msg`ジト目` },
    { id: "closed", label: msg`閉じる` },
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
]

export const createExpression = (): StudioExpression => ({
  leftEye: "open",
  rightEye: "open",
  mouth: "closed",
  tongue: 0,
  tongueLength: 0,
  tongueAngle: 0,
})

/** 表情のプリセット（目・口・舌をまとめて） */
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
      leftEye: "smile",
      rightEye: "smile",
      mouth: "smile",
    },
  },
  {
    id: "wink",
    label: msg`ウィンク`,
    expression: { ...createExpression(), leftEye: "closed", mouth: "smile" },
  },
  {
    id: "surprised",
    label: msg`驚き`,
    expression: {
      ...createExpression(),
      leftEye: "surprised",
      rightEye: "surprised",
      mouth: "o",
    },
  },
  {
    id: "jito",
    label: msg`ジト目`,
    expression: { ...createExpression(), leftEye: "jito", rightEye: "jito" },
  },
  {
    id: "tongue",
    label: msg`舌出し`,
    expression: {
      ...createExpression(),
      leftEye: "closed",
      mouth: "open",
      tongue: 1,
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
  }
}

const eyeMorph: Record<StudioEyeId, string | null> = {
  open: null,
  half: "eyeHalf",
  jito: "eyeJito",
  closed: "eyeBlink",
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
}

/** 表情のモーフの名前（GLB のモーフのうち、形に焼きこまずに毎回の重みで動かすもの） */
export const isExpressionMorph = (name: string) =>
  /^(eye|mouth|tongue)[A-Z]/.test(name)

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
  const mouth = mouthMorph[expression.mouth]
  if (mouth !== null) add(mouth, 1)
  if (expression.tongue > 0) {
    add("tongueOut", expression.tongue)
    // 口を閉じたままなら、舌が出るぶん唇を少し開ける
    if (expression.mouth === "closed" || expression.mouth === "smile") {
      add("mouthOpenSmall", 0.4 * expression.tongue)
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
