/**
 * ペアポーズの「接触の定義」。計測スクリプト（scripts/studio/pair-measure）が、エンジンの骨・体の座標で
 * 接触の距離・体の食い込み・床への接地を測るときに使う。値は m。
 */
export type PairRoleId = "A" | "B"

/** 体の部位（スキンの骨の名前のまとめ。指は hand、つま先は foot に入れる） */
export const pairBodyGroups: Record<string, string[]> = {
  head: ["head", "neck"],
  chest: ["spine", "chest", "upperChest"],
  hips: ["hips"],
  torso: ["hips", "spine", "chest", "upperChest"],
  shoulder: [
    "leftShoulder",
    "rightShoulder",
    "leftUpperArm",
    "rightUpperArm",
    "upperChest",
  ],
  upperArm: ["leftUpperArm", "rightUpperArm"],
  forearm: ["leftLowerArm", "rightLowerArm"],
  hand: ["leftHand", "rightHand"],
  arm: [
    "leftUpperArm",
    "rightUpperArm",
    "leftLowerArm",
    "rightLowerArm",
    "leftHand",
    "rightHand",
  ],
  thigh: ["leftUpperLeg", "rightUpperLeg"],
  leg: [
    "leftUpperLeg",
    "rightUpperLeg",
    "leftLowerLeg",
    "rightLowerLeg",
    "leftFoot",
    "rightFoot",
  ],
}

export type PairContact = {
  a: [PairRoleId, string]
  b: [PairRoleId, string]
  /** この距離（体の表面どうしの最短）以内に */
  max: number
}

export type PairContactSpec = {
  contacts: PairContact[]
  /** 床に着いているはずの役（最低点が y=0 ±1cm） */
  grounded: PairRoleId[]
}

const c = (
  a: PairRoleId,
  ga: string,
  b: PairRoleId,
  gb: string,
  max = 0.04,
): PairContact => ({ a: [a, ga], b: [b, gb], max })

export const pairContactSpecs: Record<string, PairContactSpec> = {
  "hold-hands": {
    contacts: [c("A", "hand", "B", "hand", 0.03)],
    grounded: ["A", "B"],
  },
  hug: {
    contacts: [
      c("A", "chest", "B", "chest", 0.05),
      c("A", "hand", "B", "torso"),
      c("B", "hand", "A", "torso"),
    ],
    grounded: ["A", "B"],
  },
  "back-hug": {
    contacts: [
      c("A", "chest", "B", "chest", 0.05),
      c("B", "hand", "A", "torso"),
    ],
    grounded: ["A", "B"],
  },
  "princess-carry": {
    contacts: [
      c("B", "forearm", "A", "chest"),
      c("B", "forearm", "A", "thigh"),
      c("A", "arm", "B", "head"),
    ],
    grounded: ["B"],
  },
  "lap-pillow": {
    contacts: [c("B", "head", "A", "thigh")],
    grounded: ["A"],
  },
  piggyback: {
    contacts: [
      c("B", "chest", "A", "chest", 0.05),
      c("B", "thigh", "A", "hips"),
      c("B", "arm", "A", "head", 0.06),
    ],
    grounded: ["A"],
  },
  "face-to-face": {
    contacts: [c("A", "head", "B", "head", 0.1)],
    grounded: ["A", "B"],
  },
  "shoulder-arm": {
    contacts: [c("A", "arm", "B", "shoulder"), c("B", "torso", "A", "torso", 0.06)],
    grounded: ["A", "B"],
  },
  "wall-slam": {
    contacts: [c("B", "hand", "A", "head", 0.2), c("A", "head", "B", "head", 0.25)],
    grounded: ["A", "B"],
  },
  "head-pat": {
    contacts: [c("B", "hand", "A", "head")],
    grounded: ["A", "B"],
  },
  "back-to-back": {
    contacts: [c("A", "chest", "B", "chest", 0.05)],
    grounded: ["A", "B"],
  },
  "r18-fellatio": {
    contacts: [c("A", "head", "B", "hips")],
    grounded: ["A", "B"],
  },
  "r18-missionary": {
    contacts: [c("A", "hips", "B", "hips"), c("B", "hand", "A", "shoulder", 0.25)],
    grounded: ["A", "B"],
  },
  "r18-cowgirl": {
    contacts: [c("A", "hips", "B", "hips"), c("A", "hand", "B", "chest")],
    grounded: ["A", "B"],
  },
  "r18-doggy": {
    contacts: [c("B", "hips", "A", "hips"), c("B", "hand", "A", "hips")],
    grounded: ["A", "B"],
  },
  "r18-standing-back": {
    contacts: [c("B", "hips", "A", "hips"), c("B", "hand", "A", "hips")],
    grounded: ["A", "B"],
  },
  "r18-spooning": {
    contacts: [c("B", "chest", "A", "chest", 0.05), c("B", "hips", "A", "hips")],
    grounded: ["A", "B"],
  },
  "r18-reverse-cowgirl": {
    contacts: [c("A", "hips", "B", "hips")],
    grounded: ["A", "B"],
  },
  "r18-seated-face": {
    contacts: [
      c("A", "hips", "B", "thigh"),
      c("A", "chest", "B", "chest", 0.06),
      c("A", "hand", "B", "torso"),
    ],
    grounded: ["B"],
  },
}

/** 許容 */
export const pairTolerance = {
  /** 体の食い込み（骨の太さの和から骨の距離を引いた値）の上限 */
  penetration: 0.03,
  /** 浮き・めり込み（最低点の y） */
  floor: 0.01,
}
