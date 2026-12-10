import { mirrorPose } from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  normalizeHands,
  type StudioHands,
  type StudioHandPose,
  type StudioToePose,
  type StudioWristRotation,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"
import type { StudioPersonLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"

const flipWrist = (wrist: StudioWristRotation): StudioWristRotation => ({
  pitch: wrist.pitch,
  yaw: -wrist.yaw,
  roll: -wrist.roll,
})

const flipHand = (hand: StudioHandPose): StudioHandPose => ({
  ...hand,
  wrist: flipWrist(hand.wrist),
})

const flipToes = (toes: StudioToePose): StudioToePose => ({ ...toes })

/** 左右を入れ替えて反転した手・足首・足指 */
export const mirrorHands = (value: StudioHands | undefined): StudioHands => {
  const hands = normalizeHands(value)
  return {
    left: flipHand(hands.right),
    right: flipHand(hands.left),
    leftAnkle: flipWrist(hands.rightAnkle),
    rightAnkle: flipWrist(hands.leftAnkle),
    leftToes: flipToes(hands.rightToes),
    rightToes: flipToes(hands.leftToes),
  }
}

/** 人物のポーズ（体・手・浮き）を左右反転する。位置・向き・見た目は変えない */
export const mirrorPersonPose = (
  person: StudioPersonLayer,
): StudioPersonLayer => ({
  ...person,
  pose: mirrorPose(person.pose),
  hands: mirrorHands(person.hands),
})

/**
 * source のポーズを target にコピーする（体のポーズ・手・足の浮き）。
 * target の位置・向き・身長・見た目・プロンプトは変えない。isMirrored なら左右反転して当てる
 */
export const copyPersonPose = (
  source: StudioPersonLayer,
  target: StudioPersonLayer,
  options: { isMirrored?: boolean } = {},
): StudioPersonLayer => {
  const from = options.isMirrored ? mirrorPersonPose(source) : source
  return {
    ...target,
    pose: structuredClone(from.pose),
    hands: structuredClone(normalizeHands(from.hands)),
    transform: {
      ...target.transform,
      position: {
        ...target.transform.position,
        y: source.transform.position.y,
      },
    },
  }
}
