import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { Quaternion, Vector3 } from "three"

/**
 * 3Dスタジオの人物の手（指の曲げ・開き・手首）と足首のポーズ（数字と回転だけ。描画はしない）
 *
 * 指のボーンは VRM 1.0 と同じ名前（thumbMetacarpal / thumbProximal / thumbDistal、
 * index・middle・ring・little は Proximal / Intermediate / Distal）。
 * VRM の正規化したボーンと同じく、T ポーズで回転 0・軸は世界の軸（手のひらは下 -Y、人物の左が +X）。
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

export type StudioHandPose = {
  preset: StudioHandPresetId | "custom"
  /** 指ごとの曲げ（0 伸ばす 〜 1 握る） */
  curl: Record<StudioFingerName, number>
  /** 指の開き（0 閉じる 〜 1 開く） */
  spread: number
  wrist: StudioWristRotation
}

/** 足指（足指のボーンがある人形だけに効く） */
export type StudioToePose = {
  /** 指ごとの曲げ（親指 → 小指。-1 反らす 〜 0 まっすぐ 〜 1 曲げる） */
  curl: [number, number, number, number, number]
  /** 開き（0 閉じる 〜 1 開く） */
  spread: number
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

export const studioHandPresets: {
  id: StudioHandPresetId
  label: MessageDescriptor
  curl: Record<StudioFingerName, number>
  spread: number
}[] = [
  {
    id: "relax",
    label: msg`リラックス`,
    curl: curl(0.25, 0.25, 0.32, 0.4, 0.48),
    spread: 0.35,
  },
  { id: "open", label: msg`開く`, curl: curl(0, 0, 0, 0, 0), spread: 0.85 },
  { id: "fist", label: msg`握る`, curl: curl(0.85, 1, 1, 1, 1), spread: 0.15 },
  { id: "peace", label: msg`ピース`, curl: curl(0.9, 0, 0, 1, 1), spread: 1 },
  {
    id: "point",
    label: msg`指さし`,
    curl: curl(0.85, 0, 1, 1, 1),
    spread: 0.3,
  },
  { id: "closed", label: msg`閉じる`, curl: curl(0.1, 0, 0, 0, 0), spread: 0 },
  {
    id: "ok",
    label: msg`OK`,
    curl: curl(0.55, 0.62, 0.08, 0.12, 0.18),
    spread: 0.7,
  },
  // 両手を合わせてハートを作るときの片手の形（指を軽く曲げてそろえ、親指は下へ）
  {
    id: "heart",
    label: msg`ハート`,
    curl: curl(0.15, 0.55, 0.55, 0.55, 0.55),
    spread: 0.05,
  },
]

const zeroWrist = (): StudioWristRotation => ({ pitch: 0, yaw: 0, roll: 0 })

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
    wrist: zeroWrist(),
  }
}

export const createToePose = (): StudioToePose => ({
  curl: [0, 0, 0, 0, 0],
  spread: 0,
})

export const createDefaultHands = (): StudioHands => ({
  left: createHandPose(),
  right: createHandPose(),
  leftAnkle: zeroWrist(),
  rightAnkle: zeroWrist(),
  leftToes: createToePose(),
  rightToes: createToePose(),
})

/** 足指のプリセット */
export const studioToePresets: {
  id: "straight" | "curl" | "lift" | "spread"
  label: MessageDescriptor
  toes: StudioToePose
}[] = [
  { id: "straight", label: msg`まっすぐ`, toes: createToePose() },
  {
    id: "curl",
    label: msg`曲げる`,
    toes: { curl: [1, 1, 1, 1, 1], spread: 0 },
  },
  {
    id: "lift",
    label: msg`反らす`,
    toes: { curl: [-1, -0.8, -0.7, -0.6, -0.5], spread: 0.3 },
  },
  {
    id: "spread",
    label: msg`開く`,
    toes: { curl: [0, 0, 0, 0, 0], spread: 1 },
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
  return {
    preset,
    curl: Object.fromEntries(
      studioFingerNames.map((name) => [
        name,
        clamp(curlRecord[name], 0, 1, base.curl[name]),
      ]),
    ) as Record<StudioFingerName, number>,
    spread: clamp(record.spread, 0, 1, base.spread),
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
    spread: clamp(record.spread, 0, 1, 0),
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

/** 曲げる角度（度）: 付け根・中・先 */
const curlAngles: Record<StudioFingerName, [number, number, number]> = {
  thumb: [15, 40, 50],
  index: [72, 92, 58],
  middle: [74, 92, 58],
  ring: [76, 92, 58],
  little: [78, 92, 58],
}

/** 開いたときの付け根の向き（度。+ が親指の側） */
const spreadAngles: Record<StudioFingerName, number> = {
  thumb: 18,
  index: 9,
  middle: 1,
  ring: -7,
  little: -15,
}

const palmNormal = new Vector3(0, -1, 0)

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
      names.forEach((name, index) => {
        const direction = directions.get(name)
        if (direction === undefined) return
        // 手のひらの側へ曲げる軸（指の向き × 手のひらの向き）
        const axis = direction.clone().cross(palmNormal).normalize()
        const q = new Quaternion().setFromAxisAngle(
          axis,
          curlAngles[finger][index] * c * deg,
        )
        if (index === 0) {
          // 開き（手のひらの向きの軸で回す）。親指は握ると手のひらの前へ寄せる
          const spread =
            finger === "thumb"
              ? spreadAngles.thumb * (hand.spread - 0.4) - 50 * c
              : spreadAngles[finger] * (hand.spread * 1.6 - 0.3)
          const qs = new Quaternion().setFromAxisAngle(
            new Vector3(0, 1, 0),
            -s * spread * deg,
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

/** 足指のボーンの名前（独自。1 が親指、関節は付け根・先の 2 つ） */
export const toToeBoneNames = (side: "left" | "right", toe: number) => [
  `${side}Toe${toe}Proximal`,
  `${side}Toe${toe}Distal`,
]

/**
 * 足指のボーンの回転（親のボーンに対する回転）。足指は T ポーズで +Z を向く。
 * 曲げは +X まわり（指先が下へ）、開きは Y まわり（親指は内へ、小指は外へ）
 */
export const toToeRotations = (hands: StudioHands): Map<string, Quaternion> => {
  const result = new Map<string, Quaternion>()
  for (const side of ["left", "right"] as const) {
    const toes = side === "left" ? hands.leftToes : hands.rightToes
    const s = side === "left" ? 1 : -1
    toes.curl.forEach((c, i) => {
      const [proximal, distal] = toToeBoneNames(side, i + 1)
      const bend = new Quaternion().setFromAxisAngle(
        new Vector3(1, 0, 0),
        (c >= 0 ? 40 : 35) * c * deg,
      )
      const spread = new Quaternion().setFromAxisAngle(
        new Vector3(0, 1, 0),
        s * toes.spread * (i - 2) * 7 * deg,
      )
      result.set(proximal, spread.multiply(bend))
      result.set(
        distal,
        new Quaternion().setFromAxisAngle(
          new Vector3(1, 0, 0),
          (c >= 0 ? 45 : 10) * c * deg,
        ),
      )
    })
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
