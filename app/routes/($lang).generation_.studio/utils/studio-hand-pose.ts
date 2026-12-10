import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { Quaternion, Vector3 } from "three"

/**
 * 3Dスタジオの人物の手（指の関節・開き・親指・手首）と足（足首・足指）のポーズ（数字と回転だけ。描画はしない）
 *
 * 指のボーンは VRM 1.0 と同じ名前（thumbMetacarpal / thumbProximal / thumbDistal、
 * index・middle・ring・little は Proximal / Intermediate / Distal）。
 * VRM の正規化したボーンと同じく、T ポーズで回転 0・軸は世界の軸（手のひらは下 -Y、人物の左が +X、親指は前 +Z）。
 */

export type StudioFingerName = "thumb" | "index" | "middle" | "ring" | "little"

export const studioFingerNames: StudioFingerName[] = [
  "thumb",
  "index",
  "middle",
  "ring",
  "little",
]

export const studioFingerLabels: Record<StudioFingerName, MessageDescriptor> = {
  thumb: msg`親指`,
  index: msg`人さし指`,
  middle: msg`中指`,
  ring: msg`薬指`,
  little: msg`小指`,
}

/** 手首・足首の回転（度） */
export type StudioWristRotation = {
  /** 手首: 手のひらの側へ曲げる / 足首: つま先を下げる */
  pitch: number
  /** 手首: 親指の側へ曲げる / 足首: つま先を内へ向ける */
  yaw: number
  /** ひねる */
  roll: number
}

/** 指の 3 つの関節の角度（度。曲げ 1 のとき）。親指は [付け根を指の側へ寄せる, MP, IP] */
export type StudioFingerBend = [number, number, number]

export type StudioHandPose = {
  preset: StudioHandPresetId | "custom"
  /** 指ごとの曲げ（0 伸ばす 〜 1 握る。関節ごとの角度は bend × curl） */
  curl: Record<StudioFingerName, number>
  /** 指の開き（0 閉じる 〜 1 開く） */
  spread: number
  /** 親指を手のひらの前へ回して指と向き合わせる（0 横 〜 1 向き合う） */
  thumbOpposition: number
  /** 関節ごとの曲がり方（プリセットが決める。曲げのスライダーはこの形のまま曲げの量だけ変える） */
  bend: Record<StudioFingerName, StudioFingerBend>
  wrist: StudioWristRotation
}

/** 足指（足指のボーンがある人形だけに効く） */
export type StudioToePose = {
  /** 指ごとの曲げ（親指 → 小指。-1 反らす 〜 0 まっすぐ 〜 1 曲げる） */
  curl: [number, number, number, number, number]
  /** 開き（-1 閉じる 〜 0 ふつう 〜 1 開く） */
  spread: number
  /** つま先全体を付け根（足指の付け根の線）で曲げる（-1 反らす 〜 1 曲げる）。前のシーンには無い */
  ball?: number
}

export type StudioHands = {
  left: StudioHandPose
  right: StudioHandPose
  leftAnkle: StudioWristRotation
  rightAnkle: StudioWristRotation
  /** 前に保存したシーンには無い（まっすぐ） */
  leftToes: StudioToePose
  rightToes: StudioToePose
}

export type StudioHandPresetId =
  | "relax"
  | "open"
  | "closed"
  | "fist"
  | "peace"
  | "point"
  | "ok"
  | "heart"

const curl = (
  thumb: number,
  index: number,
  middle: number,
  ring: number,
  little: number,
): Record<StudioFingerName, number> => ({ thumb, index, middle, ring, little })

/** 曲げ 1 のときの関節の角度（度）: 付け根（MP）・中（PIP）・先（DIP） */
const defaultBend: Record<StudioFingerName, StudioFingerBend> = {
  thumb: [15, 35, 45],
  index: [72, 92, 58],
  middle: [74, 94, 58],
  ring: [76, 94, 58],
  little: [78, 92, 56],
}

/** 握りこぶし（MP 85〜90°、PIP 100°、DIP 65°） */
const fistBend: Record<StudioFingerName, StudioFingerBend> = {
  thumb: [0, 25, 50],
  index: [84, 102, 62],
  middle: [88, 104, 64],
  ring: [90, 104, 64],
  little: [92, 100, 62],
}

/** 手の形の一覧（studio-hand-library）が使う、曲げ 1 のときの関節の角度 */
export const studioBendTypes = { default: defaultBend, fist: fistBend }

export const studioHandPresets: {
  id: StudioHandPresetId
  label: MessageDescriptor
  curl: Record<StudioFingerName, number>
  spread: number
  thumbOpposition: number
  bend?: Partial<Record<StudioFingerName, StudioFingerBend>>
}[] = [
  {
    id: "relax",
    label: msg`リラックス`,
    curl: curl(0.3, 0.22, 0.28, 0.34, 0.42),
    spread: 0.4,
    thumbOpposition: 0.3,
    bend: {
      thumb: [10, 25, 30],
      index: [45, 60, 35],
      middle: [48, 62, 36],
      ring: [50, 62, 36],
      little: [52, 60, 34],
    },
  },
  {
    id: "open",
    label: msg`開く`,
    curl: curl(0, 0, 0, 0, 0),
    spread: 0.9,
    thumbOpposition: 0,
  },
  {
    id: "fist",
    label: msg`握る`,
    curl: curl(1, 1, 1, 1, 1),
    spread: 0.3,
    thumbOpposition: 0.4,
    bend: fistBend,
  },
  // 人さし指と中指を伸ばして V に開き、薬指・小指を握って親指で押さえる
  {
    id: "peace",
    label: msg`ピース`,
    curl: curl(1, 0, 0, 1, 1),
    spread: 1,
    thumbOpposition: 0.55,
    bend: { ...fistBend, thumb: [12, 30, 45] },
  },
  // 人さし指だけ伸ばし、ほかは握って親指を中指に添える
  {
    id: "point",
    label: msg`指さし`,
    curl: curl(1, 0, 1, 1, 1),
    spread: 0.35,
    thumbOpposition: 0.4,
    bend: fistBend,
  },
  {
    id: "closed",
    label: msg`閉じる`,
    curl: curl(0.15, 0, 0, 0, 0),
    spread: 0,
    thumbOpposition: 0.1,
  },
  // 親指と人さし指の先を合わせて円にし、ほかの 3 本は少し開いて伸ばす
  {
    id: "ok",
    label: msg`OK`,
    curl: curl(1, 1, 0.1, 0.14, 0.2),
    spread: 0.75,
    thumbOpposition: 1,
    bend: {
      thumb: [0, 15, 15],
      index: [40, 62, 40],
      middle: [30, 30, 15],
      ring: [30, 30, 15],
      little: [30, 30, 15],
    },
  },
  // 両手を合わせてハートを作るときの片手の形（指を軽く曲げてそろえ、親指は下へ）
  {
    id: "heart",
    label: msg`ハート`,
    curl: curl(0.4, 0.55, 0.55, 0.55, 0.55),
    spread: 0.05,
    thumbOpposition: 0,
    bend: {
      thumb: [-10, 20, 20],
      index: [55, 70, 40],
      middle: [55, 70, 40],
      ring: [55, 70, 40],
      little: [55, 70, 40],
    },
  },
]

const zeroWrist = (): StudioWristRotation => ({ pitch: 0, yaw: 0, roll: 0 })

const presetBend = (
  item: (typeof studioHandPresets)[number] | undefined,
): Record<StudioFingerName, StudioFingerBend> =>
  Object.fromEntries(
    studioFingerNames.map((name) => [
      name,
      [...(item?.bend?.[name] ?? defaultBend[name])],
    ]),
  ) as Record<StudioFingerName, StudioFingerBend>

export const createHandPose = (
  preset: StudioHandPresetId = "relax",
): StudioHandPose => {
  const item =
    studioHandPresets.find((entry) => entry.id === preset) ??
    studioHandPresets[0]
  return {
    preset: item.id,
    curl: { ...item.curl },
    spread: item.spread,
    thumbOpposition: item.thumbOpposition,
    bend: presetBend(item),
    wrist: zeroWrist(),
  }
}

export const createToePose = (): StudioToePose => ({
  curl: [0, 0, 0, 0, 0],
  spread: 0,
  ball: 0,
})

export const createDefaultHands = (): StudioHands => ({
  left: createHandPose(),
  right: createHandPose(),
  leftAnkle: zeroWrist(),
  rightAnkle: zeroWrist(),
  leftToes: createToePose(),
  rightToes: createToePose(),
})

/** 足指のプリセット（ankle があれば足首も変える） */
export const studioToePresets: {
  id: "straight" | "curl" | "spread" | "close" | "lift" | "pointe"
  label: MessageDescriptor
  toes: StudioToePose
  ankle?: StudioWristRotation
}[] = [
  { id: "straight", label: msg`伸ばす`, toes: createToePose() },
  {
    id: "curl",
    label: msg`曲げる`,
    toes: { curl: [1, 1, 1, 1, 1], spread: -0.2, ball: 0.3 },
  },
  {
    id: "spread",
    label: msg`開く`,
    toes: { curl: [-0.15, 0, 0, 0, 0], spread: 1, ball: -0.1 },
  },
  {
    id: "close",
    label: msg`閉じる`,
    toes: { curl: [0, 0, 0, 0, 0], spread: -1, ball: 0 },
  },
  {
    id: "lift",
    label: msg`反らす`,
    toes: { curl: [-0.85, -0.7, -0.6, -0.5, -0.45], spread: 0.25, ball: -0.2 },
  },
  // バレエのようにつま先まで伸ばす（足首を下げ、足指は少し曲げる）
  {
    id: "pointe",
    label: msg`つま先を伸ばす`,
    toes: { curl: [0.25, 0.3, 0.3, 0.3, 0.3], spread: 0, ball: 0.35 },
    ankle: { pitch: 60, yaw: 0, roll: 0 },
  },
]

/** 手首・足首の角度の範囲（度） */
export const studioWristRanges: Record<
  keyof StudioWristRotation,
  { min: number; max: number }
> = {
  pitch: { min: -80, max: 80 },
  yaw: { min: -40, max: 40 },
  roll: { min: -90, max: 90 },
}

const clamp = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback

const normalizeWrist = (value: unknown): StudioWristRotation => {
  const record =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {}
  return {
    pitch: clamp(
      record.pitch,
      studioWristRanges.pitch.min,
      studioWristRanges.pitch.max,
      0,
    ),
    yaw: clamp(
      record.yaw,
      studioWristRanges.yaw.min,
      studioWristRanges.yaw.max,
      0,
    ),
    roll: clamp(
      record.roll,
      studioWristRanges.roll.min,
      studioWristRanges.roll.max,
      0,
    ),
  }
}

const normalizeHand = (value: unknown): StudioHandPose => {
  const base = createHandPose()
  if (typeof value !== "object" || value === null) return base
  const record = value as Record<string, unknown>
  const curlRecord =
    typeof record.curl === "object" && record.curl !== null
      ? (record.curl as Record<string, unknown>)
      : {}
  const preset = studioHandPresets.some((item) => item.id === record.preset)
    ? (record.preset as StudioHandPresetId)
    : "custom"
  // 前のシーンには親指の向き・関節の形が無い: プリセットの値（自由な形なら標準）
  const item = studioHandPresets.find((entry) => entry.id === preset)
  const fallbackBend = presetBend(item)
  const bendRecord =
    typeof record.bend === "object" && record.bend !== null
      ? (record.bend as Record<string, unknown>)
      : {}
  return {
    preset,
    curl: Object.fromEntries(
      studioFingerNames.map((name) => [
        name,
        clamp(curlRecord[name], 0, 1, base.curl[name]),
      ]),
    ) as Record<StudioFingerName, number>,
    spread: clamp(record.spread, 0, 1, base.spread),
    thumbOpposition: clamp(
      record.thumbOpposition,
      0,
      1,
      item?.thumbOpposition ?? 0.3,
    ),
    bend: Object.fromEntries(
      studioFingerNames.map((name) => {
        const list = Array.isArray(bendRecord[name])
          ? (bendRecord[name] as unknown[])
          : []
        return [
          name,
          [0, 1, 2].map((i) =>
            clamp(list[i], -30, 120, fallbackBend[name][i]),
          ) as StudioFingerBend,
        ]
      }),
    ) as Record<StudioFingerName, StudioFingerBend>,
    wrist: normalizeWrist(record.wrist),
  }
}

const normalizeToes = (value: unknown): StudioToePose => {
  const record =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {}
  const list = Array.isArray(record.curl) ? record.curl : []
  return {
    curl: [0, 1, 2, 3, 4].map((i) =>
      clamp(list[i], -1, 1, 0),
    ) as StudioToePose["curl"],
    spread: clamp(record.spread, -1, 1, 0),
    ball: clamp(record.ball, -1, 1, 0),
  }
}

/** 保存した値を直す（無ければリラックスした手） */
export const normalizeHands = (value: unknown): StudioHands => {
  const record =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {}
  return {
    left: normalizeHand(record.left),
    right: normalizeHand(record.right),
    leftAnkle: normalizeWrist(record.leftAnkle),
    rightAnkle: normalizeWrist(record.rightAnkle),
    leftToes: normalizeToes(record.leftToes),
    rightToes: normalizeToes(record.rightToes),
  }
}

/** 手の形のプリセットを当てる（手首はそのまま） */
export const applyHandPreset = (
  hand: StudioHandPose,
  preset: StudioHandPresetId,
): StudioHandPose => {
  const next = createHandPose(preset)
  return { ...next, wrist: hand.wrist }
}

// ---------- 回転 ----------

const deg = Math.PI / 180
const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1)

/** 指の 3 つのボーンの名前（VRM 1.0） */
export const toFingerBoneNames = (
  side: "left" | "right",
  finger: StudioFingerName,
) => {
  const parts =
    finger === "thumb"
      ? ["Metacarpal", "Proximal", "Distal"]
      : ["Proximal", "Intermediate", "Distal"]
  return parts.map((part) => `${side}${capitalize(finger)}${part}`)
}

export const studioFingerBoneNames = (["left", "right"] as const).flatMap(
  (side) =>
    studioFingerNames.flatMap((finger) => toFingerBoneNames(side, finger)),
)

/** 開き（度。spread 0.35 が T ポーズの形、+ が親指の側） */
const spreadRange: Record<Exclude<StudioFingerName, "thumb">, number> = {
  index: 16,
  middle: 2,
  ring: -12,
  little: -24,
}

const palmNormal = new Vector3(0, -1, 0)
const up = new Vector3(0, 1, 0)
/** 親指の腹の向き（T ポーズ。手のひらの側と指の側の間）。左右とも同じ */
const thumbPadHint = new Vector3(0, -0.5, -1)

/** 曲げる軸: 指の向きから腹の向きへ回す軸 */
const flexAxis = (direction: Vector3, pad: Vector3) => {
  const p = pad
    .clone()
    .sub(direction.clone().multiplyScalar(direction.dot(pad)))
    .normalize()
  return direction.clone().cross(p).normalize()
}

/**
 * 親指の付け根（CMC）の回転: 腹を指へ向けて回し（回内）、手のひらの前へ出し（掌側外転）、指の側へ寄せる（内転）
 * @param s 左 1・右 -1
 */
const thumbBaseRotation = (
  direction: Vector3,
  s: number,
  opposition: number,
  adduction: number,
) => {
  const roll = new Quaternion().setFromAxisAngle(
    direction,
    s * 35 * opposition * deg,
  )
  const abduct = new Quaternion().setFromAxisAngle(
    direction.clone().cross(palmNormal).normalize(),
    20 * opposition * deg,
  )
  const add = new Quaternion().setFromAxisAngle(
    up,
    s * (15 * opposition + adduction) * deg,
  )
  return add.multiply(abduct).multiply(roll)
}

/**
 * 指のボーンの回転（親のボーンに対する回転）。
 * @param directions ボーン名 → T ポーズでの指の向き（そのボーンから次の関節へ、世界の向き）。無い指は飛ばす
 */
export const toFingerRotations = (
  hands: StudioHands,
  directions: Map<string, Vector3>,
): Map<string, Quaternion> => {
  const result = new Map<string, Quaternion>()
  for (const side of ["left", "right"] as const) {
    const hand = side === "left" ? hands.left : hands.right
    const s = side === "left" ? 1 : -1
    for (const finger of studioFingerNames) {
      const names = toFingerBoneNames(side, finger)
      const c = hand.curl[finger]
      const bend = hand.bend?.[finger] ?? defaultBend[finger]
      names.forEach((name, index) => {
        const direction = directions.get(name)
        if (direction === undefined) return
        if (finger === "thumb") {
          if (index === 0) {
            result.set(
              name,
              thumbBaseRotation(
                direction,
                s,
                hand.thumbOpposition ?? 0.3,
                bend[0] * c,
              ),
            )
            return
          }
          result.set(
            name,
            new Quaternion().setFromAxisAngle(
              flexAxis(direction, thumbPadHint),
              bend[index] * c * deg,
            ),
          )
          return
        }
        // 手のひらの側へ曲げる軸（指の向き × 手のひらの向き）
        const axis = direction.clone().cross(palmNormal).normalize()
        const q = new Quaternion().setFromAxisAngle(axis, bend[index] * c * deg)
        if (index === 0) {
          // 開き（手のひらの向きの軸で回す）
          const qs = new Quaternion().setFromAxisAngle(
            up,
            -s * spreadRange[finger] * (hand.spread - 0.35) * deg,
          )
          q.premultiply(qs)
        }
        result.set(name, q)
      })
    }
  }
  return result
}

/**
 * 手首の回転（手のボーン）。腕の向きは T ポーズで ±X
 */
export const toWristRotation = (
  side: "left" | "right",
  wrist: StudioWristRotation,
) => {
  const s = side === "left" ? 1 : -1
  const flex = new Quaternion().setFromAxisAngle(
    new Vector3(0, 0, -s),
    wrist.pitch * deg,
  )
  const deviation = new Quaternion().setFromAxisAngle(
    new Vector3(0, 1, 0),
    -s * wrist.yaw * deg,
  )
  const twist = new Quaternion().setFromAxisAngle(
    new Vector3(s, 0, 0),
    wrist.roll * deg,
  )
  return twist.multiply(deviation).multiply(flex)
}

/** 足首の回転（足のボーン）。足は T ポーズで +Z を向く */
export const toAnkleRotation = (
  side: "left" | "right",
  ankle: StudioWristRotation,
) => {
  const s = side === "left" ? 1 : -1
  const pitch = new Quaternion().setFromAxisAngle(
    new Vector3(1, 0, 0),
    ankle.pitch * deg,
  )
  const yaw = new Quaternion().setFromAxisAngle(
    new Vector3(0, 1, 0),
    -s * ankle.yaw * deg,
  )
  const roll = new Quaternion().setFromAxisAngle(
    new Vector3(0, 0, s),
    ankle.roll * deg,
  )
  return yaw.multiply(pitch).multiply(roll)
}

/**
 * 足指のボーンの名前（独自。1 が親指）。親指は付け根・先の 2 つ、ほかは付け根・中・先の 3 つ
 * （前の人形 v2 は 2 つだけ。無いボーンは飛ばす）
 */
export const toToeBoneNames = (side: "left" | "right", toe: number) =>
  toe === 1
    ? [`${side}Toe1Proximal`, `${side}Toe1Distal`]
    : [
        `${side}Toe${toe}Proximal`,
        `${side}Toe${toe}Intermediate`,
        `${side}Toe${toe}Distal`,
      ]

/** 足指の関節の角度（度）: 曲げるとき・反らすとき */
const toeFlex = { big: [32, 48], small: [28, 52, 36] }
const toeExtend = { big: [-48, -8], small: [-45, -6, -4] }
/** 開き（度、+ が外。親指は内へ、小指は外へ）。閉じるときは半分 */
const toeSpread = [-13, -4, 2, 8, 15]

/**
 * 足指のボーンの回転（親のボーンに対する回転）。足指は T ポーズで +Z を向く。
 * 曲げは +X まわり（指先が下へ）、開きは Y まわり（親指は内へ、小指は外へ）。つま先全体は leftToes を回す
 */
export const toToeRotations = (hands: StudioHands): Map<string, Quaternion> => {
  const result = new Map<string, Quaternion>()
  const xAxis = new Vector3(1, 0, 0)
  for (const side of ["left", "right"] as const) {
    const toes = side === "left" ? hands.leftToes : hands.rightToes
    const s = side === "left" ? 1 : -1
    toes.curl.forEach((c, i) => {
      const names = toToeBoneNames(side, i + 1)
      const flex = i === 0 ? toeFlex.big : toeFlex.small
      const extend = i === 0 ? toeExtend.big : toeExtend.small
      const angles = (c >= 0 ? flex : extend).map((a) => a * Math.abs(c))
      const open = toes.spread * (toes.spread < 0 ? 0.5 : 1) * toeSpread[i]
      names.forEach((name, j) => {
        const bend = new Quaternion().setFromAxisAngle(xAxis, angles[j] * deg)
        if (j === 0) {
          const spread = new Quaternion().setFromAxisAngle(up, s * open * deg)
          result.set(name, spread.multiply(bend))
        } else {
          result.set(name, bend)
        }
      })
    })
    result.set(
      `${side}Toes`,
      new Quaternion().setFromAxisAngle(xAxis, (toes.ball ?? 0) * 40 * deg),
    )
  }
  return result
}

// ---------- OpenPose の手（21 点） ----------

/** 手の 21 点の線（controlnet_aux の draw_handpose と同じ） */
export const openposeHandEdges: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [0, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [0, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
]

/** HSV（色相 h 0〜1、彩度・明度 1）→ RGB 0〜255 */
const hueToRgb = (h: number): [number, number, number] => {
  const i = Math.floor(h * 6)
  const f = h * 6 - i
  const q = 1 - f
  const table: [number, number, number][] = [
    [1, f, 0],
    [q, 1, 0],
    [0, 1, f],
    [0, q, 1],
    [f, 0, 1],
    [1, 0, q],
  ]
  const [r, g, b] = table[i % 6]
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)]
}

/**
 * 手の点を描く（openpose_full の手。線の色は線ごとに色相を回し、点は青）
 * @param hands 手ごとの 21 点（ピクセル。見えない手は null）
 */
export const drawOpenposeHands = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  hands: ({ x: number; y: number }[] | null)[],
) => {
  const unit = Math.min(width, height) / 512
  ctx.lineCap = "round"
  for (const points of hands) {
    if (points === null || points.length < 21) continue
    openposeHandEdges.forEach(([a, b], index) => {
      const [r, g, bl] = hueToRgb(index / openposeHandEdges.length)
      ctx.strokeStyle = `rgb(${r}, ${g}, ${bl})`
      ctx.lineWidth = 2 * unit
      ctx.beginPath()
      ctx.moveTo(points[a].x, points[a].y)
      ctx.lineTo(points[b].x, points[b].y)
      ctx.stroke()
    })
    ctx.fillStyle = "rgb(0, 0, 255)"
    for (const point of points) {
      ctx.beginPath()
      ctx.arc(point.x, point.y, 2.5 * unit, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

/**
 * 手の 21 点（世界の位置）をボーンの位置から並べる
 * @param position ボーン名 → 世界の位置（無ければ null）
 */
export const toHandKeypoints = (
  side: "left" | "right",
  position: (name: string) => Vector3 | null,
): Vector3[] | null => {
  const wrist = position(`${side}Hand`)
  if (wrist === null) return null
  const points: Vector3[] = [wrist]
  for (const finger of studioFingerNames) {
    const names = toFingerBoneNames(side, finger)
    const joints = names.map(position)
    if (joints.some((joint) => joint === null)) return null
    const [a, b, c] = joints as Vector3[]
    // 指先: 先のボーンがあればそれ、無ければ先の節を少し伸ばす
    const tip =
      position(`${side}${capitalize(finger)}Tip`) ??
      c.clone().add(c.clone().sub(b).multiplyScalar(0.85))
    points.push(a, b, c, tip)
  }
  return points
}

/** 手全体の握り具合（0 開く 〜 1 握る。5 本の曲げの平均） */
export const findHandGrip = (hand: StudioHandPose): number =>
  studioFingerNames.reduce((sum, finger) => sum + hand.curl[finger], 0) /
  studioFingerNames.length

/** 手全体の握り具合を変える（指ごとの曲がり方の形はそのまま、量だけ同じにする） */
export const setHandGrip = (
  hand: StudioHandPose,
  grip: number,
): StudioHandPose => ({
  ...hand,
  preset: "custom",
  curl: { thumb: grip, index: grip, middle: grip, ring: grip, little: grip },
})

/** 指の 1 つの関節の今の角度（度） */
export const findFingerJointAngle = (
  hand: StudioHandPose,
  finger: StudioFingerName,
  joint: 0 | 1 | 2,
): number => hand.bend[finger][joint] * hand.curl[finger]

/**
 * 指の 1 つの関節の角度だけを変える。ほかの関節の角度は今のまま
 * （曲げ 1・関節ごとの角度に置き直して持つ）
 */
export const setFingerJointAngle = (
  hand: StudioHandPose,
  finger: StudioFingerName,
  joint: 0 | 1 | 2,
  angle: number,
): StudioHandPose => {
  const current = hand.bend[finger].map(
    (value) => value * hand.curl[finger],
  ) as StudioFingerBend
  current[joint] = Math.max(0, Math.min(120, angle))
  return {
    ...hand,
    preset: "custom",
    curl: { ...hand.curl, [finger]: 1 },
    bend: { ...hand.bend, [finger]: current },
  }
}
