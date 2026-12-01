import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/**
 * 3Dスタジオの「デッサン人形」の体型と髪（形の数字だけ。描画は studio-doll.client.ts）
 *
 * 人形は自前で作る球体関節人形。ボーンは VRM と同じ名前・同じ向き（T ポーズで回転 0、
 * +Z が正面、人物の左が +X）なので、VRM と同じポーズの仕組みで動かせる。
 * 長さはメートル。髪の点は頭の半径を 1 とした頭の座標（頭が大きくなれば髪も大きくなる）
 */

/**
 * デッサン人形の GLB（Tripo の人形を scripts/studio/tripo-doll2-prep.py → tripo-doll2-build.py で整え、
 * 顔を scripts/studio/doll-face-v3.py で作り直して R2 に置く。指・足指が分かれ、足指のボーン、
 * 眼球・まぶた・眉・口の中・舌（目・舌の骨と表情のモーフ）がある）。
 * 作り直したら番号を上げる（長くキャッシュするので、同じ名前で上書きしない）
 */
export const studioDollUrl =
  "https://assets.aipictors.com/generation/studio/characters/studio-doll-v3-female.glb"

/**
 * デッサン人形の GLB（女性・男性・ややデフォルメ 6 頭身・デフォルメ 3.5 頭身。どれも同じボーン・モーフ。
 * 頭身ごとに Tripo で別に作った形で、身長 1.6m で作ってある）
 */
export const studioDollUrls = {
  doll: studioDollUrl,
  "doll-male":
    "https://assets.aipictors.com/generation/studio/characters/studio-doll-v3-male.glb",
  "doll-semi":
    "https://assets.aipictors.com/generation/studio/characters/studio-doll-v3b-semi.glb",
  "doll-chibi":
    "https://assets.aipictors.com/generation/studio/characters/studio-doll-v3-chibi.glb",
} as const

/** 人形を置いたときの身長（m） */
export const studioDollHeights = {
  doll: 1.6,
  "doll-male": 1.75,
  "doll-semi": 1.5,
  "doll-chibi": 0.95,
} as const

/**
 * 人形ごとに体型パネルで隠す項目（形がもう頭身に合わせてあり、標準の人形の式で作るモーフが合わない）。
 * プリセット（子ども・少女など。頭の大きさを変える）も隠す
 */
export const studioDollHiddenBodyKeys: Partial<
  Record<keyof typeof studioDollUrls, StudioBodyKey[]>
> = {
  "doll-semi": ["youth"],
  "doll-chibi": ["neckLength", "bust", "masculine", "muscle", "youth"],
}

/** ガイドライン（体の表面の薄い紫の線。表示だけで生成の画像には入らない） */
export type StudioGuides = {
  visible: boolean
  /** 濃さ（0.1〜1） */
  opacity: number
}

export const normalizeGuides = (value: unknown): StudioGuides => {
  const record =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {}
  const opacity =
    typeof record.opacity === "number" && Number.isFinite(record.opacity)
      ? Math.min(1, Math.max(0.1, record.opacity))
      : 0.55
  return { visible: record.visible !== false, opacity }
}

/** 体型（1 が標準。胸だけは 0〜1 の大きさ） */
export type StudioBodyShape = {
  /** 頭の大きさ（大きいほど頭身が低い） */
  headSize: number
  neckLength: number
  shoulderWidth: number
  /** 胸の大きさ（0 で平ら） */
  bust: number
  waist: number
  hipWidth: number
  armLength: number
  armThickness: number
  legLength: number
  legThickness: number
  /** 体つき（-1 女性寄り 〜 1 男性寄り。前に保存したシーンには無い） */
  masculine: number
  /** 筋肉（0〜1） */
  muscle: number
  /** 肉づき・ぽっちゃり（0〜1） */
  fat: number
  /** 幼さ（子どもの体つき。丸いおなか・ほお。0〜1） */
  youth: number
}

export type StudioBodyKey = keyof StudioBodyShape

/** スライダーの範囲 */
export const studioBodyRanges: Record<
  StudioBodyKey,
  { min: number; max: number; label: MessageDescriptor }
> = {
  headSize: { min: 0.75, max: 1.6, label: msg`頭の大きさ` },
  neckLength: { min: 0.5, max: 1.6, label: msg`首の長さ` },
  shoulderWidth: { min: 0.7, max: 1.4, label: msg`肩幅` },
  bust: { min: 0, max: 1, label: msg`胸の大きさ` },
  waist: { min: 0.7, max: 1.6, label: msg`ウエスト` },
  hipWidth: { min: 0.75, max: 1.5, label: msg`腰・お尻の幅` },
  armLength: { min: 0.8, max: 1.2, label: msg`腕の長さ` },
  armThickness: { min: 0.6, max: 1.8, label: msg`腕の太さ` },
  legLength: { min: 0.8, max: 1.25, label: msg`脚の長さ` },
  legThickness: { min: 0.6, max: 1.8, label: msg`脚の太さ` },
  masculine: { min: -1, max: 1, label: msg`体つき（女性 ↔ 男性）` },
  muscle: { min: 0, max: 1, label: msg`筋肉` },
  fat: { min: 0, max: 1, label: msg`肉づき` },
  youth: { min: 0, max: 1, label: msg`幼さ` },
}

export const studioBodyKeys = Object.keys(studioBodyRanges) as StudioBodyKey[]

export const createStandardBody = (): StudioBodyShape => ({
  headSize: 1,
  neckLength: 1,
  shoulderWidth: 1,
  bust: 0.35,
  waist: 1,
  hipWidth: 1,
  armLength: 1,
  armThickness: 1,
  legLength: 1,
  legThickness: 1,
  masculine: 0,
  muscle: 0,
  fat: 0,
  youth: 0,
})

export type StudioBodyPreset = {
  id: string
  label: MessageDescriptor
  /** 身長（m） */
  height: number
  body: StudioBodyShape
  gender: "girl" | "boy" | null
}

const body = (patch: Partial<StudioBodyShape>): StudioBodyShape => ({
  ...createStandardBody(),
  ...patch,
})

export const studioBodyPresets: StudioBodyPreset[] = [
  {
    id: "standard",
    label: msg`標準`,
    height: 1.6,
    body: body({}),
    gender: null,
  },
  {
    id: "child",
    label: msg`子ども`,
    height: 1.15,
    gender: null,
    body: body({
      headSize: 1.5,
      neckLength: 0.7,
      shoulderWidth: 0.85,
      bust: 0,
      waist: 1.15,
      hipWidth: 0.85,
      armLength: 0.9,
      legLength: 0.85,
      legThickness: 1.05,
      youth: 0.9,
      fat: 0.15,
    }),
  },
  {
    id: "girl",
    label: msg`少女`,
    height: 1.52,
    gender: "girl",
    body: body({
      headSize: 1.2,
      neckLength: 0.9,
      shoulderWidth: 0.86,
      bust: 0.3,
      waist: 0.85,
      hipWidth: 0.95,
      armThickness: 0.85,
      legLength: 1.05,
      legThickness: 0.9,
      masculine: -0.5,
      youth: 0.3,
    }),
  },
  {
    id: "woman",
    label: msg`成人女性`,
    height: 1.62,
    gender: "girl",
    body: body({
      headSize: 0.95,
      neckLength: 1.05,
      shoulderWidth: 0.92,
      bust: 0.6,
      waist: 0.82,
      hipWidth: 1.12,
      armThickness: 0.9,
      legLength: 1.08,
      masculine: -0.8,
    }),
  },
  {
    id: "man",
    label: msg`成人男性`,
    height: 1.75,
    gender: "boy",
    body: body({
      headSize: 0.9,
      neckLength: 1.05,
      shoulderWidth: 1.22,
      bust: 0,
      waist: 1.1,
      hipWidth: 0.92,
      armThickness: 1.2,
      legThickness: 1.15,
      masculine: 0.8,
      muscle: 0.3,
    }),
  },
  {
    id: "chubby",
    label: msg`ぽっちゃり`,
    height: 1.58,
    gender: null,
    body: body({
      headSize: 1.05,
      neckLength: 0.75,
      shoulderWidth: 1.08,
      bust: 0.75,
      waist: 1.55,
      hipWidth: 1.35,
      armThickness: 1.6,
      legThickness: 1.6,
      legLength: 0.92,
      fat: 0.9,
    }),
  },
  {
    id: "muscular",
    label: msg`筋肉質`,
    height: 1.8,
    gender: "boy",
    body: body({
      headSize: 0.85,
      neckLength: 0.9,
      shoulderWidth: 1.3,
      bust: 0.1,
      waist: 1.0,
      hipWidth: 0.95,
      armThickness: 1.45,
      legThickness: 1.35,
      masculine: 0.9,
      muscle: 1,
    }),
  },
]

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : min))

/** 保存した値を範囲に収める（足りない項目は標準） */
export const normalizeBody = (value: unknown): StudioBodyShape => {
  const base = createStandardBody()
  if (typeof value !== "object" || value === null) return base
  const record = value as Record<string, unknown>
  for (const key of studioBodyKeys) {
    const item = record[key]
    if (typeof item === "number") {
      const range = studioBodyRanges[key]
      base[key] = clamp(item, range.min, range.max)
    }
  }
  return base
}

/** 人形の部位の長さ・太さ（m） */
export type StudioDollDimensions = {
  headRadius: number
  neckLength: number
  neckRadius: number
  chestHeight: number
  /** 胸の幅の半分・厚みの半分 */
  chestHalfWidth: number
  chestHalfDepth: number
  bustRadius: number
  waistHeight: number
  waistHalfWidth: number
  pelvisHeight: number
  hipHalfWidth: number
  shoulderHalfWidth: number
  upperArm: number
  lowerArm: number
  hand: number
  upperArmRadius: number
  lowerArmRadius: number
  upperLeg: number
  lowerLeg: number
  upperLegRadius: number
  lowerLegRadius: number
  /** 足首の高さ・足の長さ */
  ankleHeight: number
  footLength: number
  /** 脚の付け根の左右の間（半分） */
  legHalfSpacing: number
  /** ボーンの位置（立った T ポーズ、足元が 0） */
  legY: number
  hipsY: number
  spineY: number
  chestY: number
  neckY: number
  headY: number
  shoulderY: number
}

/**
 * 体型と身長から部位の長さを出す（縦の長さの合計が身長になるように割り振る）
 * 標準でおよそ 7.5 頭身
 */
export const toDollDimensions = (
  shape: StudioBodyShape,
  height: number,
): StudioDollDimensions => {
  const s = normalizeBody(shape)
  const head = 0.13 * s.headSize
  const neck = 0.04 * s.neckLength
  const chest = 0.165
  const waist = 0.085
  const pelvis = 0.07
  const upperLeg = 0.24 * s.legLength
  const lowerLeg = 0.23 * s.legLength
  const ankle = 0.04
  const total =
    head + neck + chest + waist + pelvis + upperLeg + lowerLeg + ankle
  const k = height / total
  // 太さ・幅は身長に比例させる（頭身を変えても体の太さは変わらない）
  const w = height
  const ankleHeight = ankle * k
  const legY = ankleHeight + (lowerLeg + upperLeg) * k
  const spineY = legY + pelvis * k
  const chestY = spineY + waist * k
  const neckY = chestY + chest * k
  const headRadius = (head * k) / 2
  // 頭のボーンは顎の少し上（頭の真ん中はボーンから半径の 0.82 倍上。VRM の骨格と同じ比）
  const headY = neckY + neck * k + headRadius * 0.18
  return {
    headRadius,
    neckLength: neck * k + headRadius * 0.18,
    neckRadius: 0.028 * w * (0.85 + 0.15 * s.armThickness),
    chestHeight: chest * k,
    chestHalfWidth: 0.085 * w * (0.5 + 0.5 * s.shoulderWidth),
    chestHalfDepth: 0.06 * w * (0.9 + 0.1 * s.waist),
    bustRadius: 0.042 * w * s.bust,
    waistHeight: waist * k,
    waistHalfWidth: 0.07 * w * s.waist,
    pelvisHeight: pelvis * k,
    hipHalfWidth: 0.09 * w * s.hipWidth,
    // 骨格の肩の点の幅。そのまま倍にすると肩パッド・背負い物に描かれたので、効きを半分弱にする
    shoulderHalfWidth: 0.112 * w * (0.55 + 0.45 * s.shoulderWidth),
    upperArm: 0.18 * w * s.armLength,
    lowerArm: 0.155 * w * s.armLength,
    hand: 0.1 * w * s.armLength,
    upperArmRadius: 0.026 * w * s.armThickness,
    lowerArmRadius: 0.021 * w * s.armThickness,
    upperLeg: upperLeg * k,
    lowerLeg: lowerLeg * k,
    upperLegRadius: 0.043 * w * s.legThickness,
    lowerLegRadius: 0.031 * w * s.legThickness,
    ankleHeight,
    footLength: 0.15 * w,
    legHalfSpacing: 0.055 * w * s.hipWidth,
    legY,
    hipsY: legY + pelvis * k * 0.5,
    spineY,
    chestY,
    neckY,
    headY,
    shoulderY: neckY - 0.012 * w,
  }
}

// ---------- 髪 ----------

export type StudioHairStyle =
  | "none"
  | "short"
  | "bob"
  | "long"
  | "ponytail"
  | "twintails"
  | "bun"

export const studioHairStyles: {
  id: StudioHairStyle
  label: MessageDescriptor
}[] = [
  { id: "none", label: msg`なし` },
  { id: "short", label: msg`ショート` },
  { id: "bob", label: msg`ボブ` },
  { id: "long", label: msg`ロング` },
  { id: "ponytail", label: msg`ポニーテール` },
  { id: "twintails", label: msg`ツインテール` },
  { id: "bun", label: msg`お団子` },
]

export type StudioPoint = [number, number, number]

/**
 * 髪の房。頭の表面の根元から、下へ垂れる線を曲げ・ねじりで形にし、
 * 制御点ごとのずらし（offsets）を足す（制御点をドラッグするとずらしが変わる）
 */
export type StudioHairTuft = {
  id: string
  /** 根元の向き（度）。azimuth 0 で正面、90 で人物の左。elevation 90 で頭頂 */
  azimuth: number
  elevation: number
  /** 長さ（頭の半径に対する倍率） */
  length: number
  /** 太さ（頭の半径に対する倍率） */
  width: number
  /** 前後の曲げ（度、+ で前へ） */
  bend: number
  /** 左右の曲げ（度、+ で人物の左へ） */
  sway: number
  /** ねじり（度、房の線のまわりに巻く） */
  twist: number
  /** 制御点ごとのずらし（頭の座標）。制御点の数は tuftControlCount */
  offsets: StudioPoint[]
}

export type StudioHair = {
  style: StudioHairStyle
  /** 長さ（1 が標準） */
  length: number
  /** ボリューム（1 が標準） */
  volume: number
  hasBangs: boolean
  /** 自分で足した房 */
  tufts: StudioHairTuft[]
}

/** 房の制御点の数（根元を含む） */
export const tuftControlCount = 5

export const createDefaultHair = (): StudioHair => ({
  style: "none",
  length: 1,
  volume: 1,
  hasBangs: true,
  tufts: [],
})

export const createHairTuft = (id: string): StudioHairTuft => ({
  id,
  azimuth: 30,
  elevation: 10,
  length: 3,
  width: 0.35,
  bend: 0,
  sway: 0,
  twist: 0,
  offsets: Array.from({ length: tuftControlCount }, () => [0, 0, 0]),
})

const isPoint = (value: unknown): value is StudioPoint =>
  Array.isArray(value) &&
  value.length === 3 &&
  value.every((item) => typeof item === "number" && Number.isFinite(item))

const styleIds = new Set(studioHairStyles.map((style) => style.id))

/** 保存した髪を確かめて直す */
export const normalizeHair = (value: unknown): StudioHair => {
  const base = createDefaultHair()
  if (typeof value !== "object" || value === null) return base
  const record = value as Record<string, unknown>
  const num = (item: unknown, fallback: number, min: number, max: number) =>
    typeof item === "number" ? clamp(item, min, max) : fallback
  const tufts = Array.isArray(record.tufts) ? record.tufts : []
  return {
    style: styleIds.has(record.style as StudioHairStyle)
      ? (record.style as StudioHairStyle)
      : "none",
    length: num(record.length, 1, 0.3, 2.5),
    volume: num(record.volume, 1, 0.6, 1.6),
    hasBangs: record.hasBangs !== false,
    tufts: tufts
      .filter(
        (tuft): tuft is Record<string, unknown> =>
          typeof tuft === "object" &&
          tuft !== null &&
          typeof tuft.id === "string",
      )
      .slice(0, maxHairTufts)
      .map((tuft) => {
        const fallback = createHairTuft(tuft.id as string)
        const offsets = Array.isArray(tuft.offsets) ? tuft.offsets : []
        return {
          id: tuft.id as string,
          azimuth: num(tuft.azimuth, fallback.azimuth, -180, 180),
          elevation: num(tuft.elevation, fallback.elevation, -60, 90),
          length: num(tuft.length, fallback.length, 0.3, 8),
          width: num(tuft.width, fallback.width, 0.05, 1.2),
          bend: num(tuft.bend, 0, -180, 180),
          sway: num(tuft.sway, 0, -180, 180),
          twist: num(tuft.twist, 0, -720, 720),
          offsets: fallback.offsets.map((zero, index) => {
            const item = offsets[index]
            return isPoint(item) ? item : zero
          }),
        }
      }),
  }
}

/** 自分で足せる房の数 */
export const maxHairTufts = 12

const deg = Math.PI / 180

const rotateAround = (
  point: StudioPoint,
  axis: StudioPoint,
  angle: number,
): StudioPoint => {
  // ロドリゲスの回転（axis は長さ 1）
  const [x, y, z] = point
  const [u, v, w] = axis
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const dot = u * x + v * y + w * z
  return [
    u * dot * (1 - c) + x * c + (-w * y + v * z) * s,
    v * dot * (1 - c) + y * c + (w * x - u * z) * s,
    w * dot * (1 - c) + z * c + (-v * x + u * y) * s,
  ]
}

const add = (a: StudioPoint, b: StudioPoint): StudioPoint => [
  a[0] + b[0],
  a[1] + b[1],
  a[2] + b[2],
]

const scale = (a: StudioPoint, k: number): StudioPoint => [
  a[0] * k,
  a[1] * k,
  a[2] * k,
]

const normalize = (a: StudioPoint): StudioPoint => {
  const length = Math.hypot(a[0], a[1], a[2]) || 1
  return scale(a, 1 / length)
}

/** 根元（頭の表面。少し外へ出す） */
export const toTuftRoot = (tuft: StudioHairTuft): StudioPoint => {
  const a = tuft.azimuth * deg
  const e = tuft.elevation * deg
  return scale(
    [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)],
    1.04,
  )
}

/**
 * 房の制御点（ずらしを足す前）。根元から外へ少し出てから、下へ垂れる。
 * 曲げは先へ行くほど強くかかる（毛先がなびく）
 */
export const toTuftBasePoints = (tuft: StudioHairTuft): StudioPoint[] => {
  const root = toTuftRoot(tuft)
  const outward = normalize(root)
  const segment = tuft.length / (tuftControlCount - 1)
  // 根元のすぐ外の向き（外向きと下向きの間）。頭頂の房は外へ寄せる
  let direction = normalize(add(scale(outward, 0.45), [0, -1, 0]))
  const points: StudioPoint[] = [root]
  // 曲げの軸: 前後の曲げは横（X）まわり、左右の曲げは前後（Z）まわり
  for (let i = 1; i < tuftControlCount; i += 1) {
    const t = i / (tuftControlCount - 1)
    // 下へ寄せる（重さ）
    direction = normalize(add(direction, [0, -0.6 * t, 0]))
    let d = rotateAround(direction, [1, 0, 0], (-tuft.bend * deg * t) / 1.5)
    d = rotateAround(d, [0, 0, 1], (tuft.sway * deg * t) / 1.5)
    const previous = points[i - 1]
    points.push(add(previous, scale(d, segment)))
  }
  // 頭にめり込まないように、頭の外へ押し出す（髪が頭に沿って垂れる）
  for (let i = 1; i < points.length; i += 1) {
    const distance = Math.hypot(...points[i])
    if (distance < 1.08)
      points[i] = scale(points[i], 1.08 / Math.max(0.001, distance))
  }
  if (tuft.twist !== 0) {
    // ねじり: 根元から先への線のまわりに、先へ行くほど回す
    const axis = normalize(add(points[points.length - 1], scale(root, -1)))
    for (let i = 1; i < points.length; i += 1) {
      const t = i / (points.length - 1)
      const relative = add(points[i], scale(root, -1))
      points[i] = add(
        root,
        rotateAround(relative, axis, tuft.twist * deg * t * 0.5),
      )
    }
  }
  return points
}

/** 房の制御点（ずらしを足したもの。根元は動かさない） */
export const toTuftPoints = (tuft: StudioHairTuft): StudioPoint[] =>
  toTuftBasePoints(tuft).map((point, index) =>
    index === 0 ? point : add(point, tuft.offsets[index] ?? [0, 0, 0]),
  )

/**
 * 制御点を動かした（頭の座標の位置）→ ずらしにする。
 * 先の点は一緒に付いてくるように、動かした分を先の点にも足す
 */
export const moveTuftPoint = (
  tuft: StudioHairTuft,
  index: number,
  point: StudioPoint,
): StudioHairTuft => {
  if (index <= 0 || index >= tuftControlCount) return tuft
  const current = toTuftPoints(tuft)[index]
  const delta: StudioPoint = [
    point[0] - current[0],
    point[1] - current[1],
    point[2] - current[2],
  ]
  const round = (value: number) => Math.round(value * 1000) / 1000
  return {
    ...tuft,
    offsets: tuft.offsets.map((offset, i) => {
      if (i < index) return offset
      // 動かした点はそのまま、先の点は少し弱めに付いてくる
      const k = i === index ? 1 : 0.85
      return [
        round(offset[0] + delta[0] * k),
        round(offset[1] + delta[1] * k),
        round(offset[2] + delta[2] * k),
      ]
    }),
  }
}

/**
 * 頭を覆う髪の殻（頭の座標）。上は頭に沿い、下はまっすぐ垂れる。
 * 下の端の高さは向きごとに変える（前は額、横・後ろは髪の長さ）
 */
export type StudioHairShell = {
  /** 頭の真ん中からの半径（頭の半径 1 に対する倍率） */
  radius: number
  /** 下の端の高さ（頭の真ん中が 0、顎がおよそ -1）: 前・横・後ろ */
  front: number
  side: number
  back: number
  /** 下へ行くほど広がる（- で内へ巻く） */
  flare: number
  /** 後ろの髪が肩・背中を越えるように、下へ行くほど後ろへ出す量 */
  backShift: number
}

/**
 * 殻の、向き（度。0 が正面、90 が人物の左）での下の端の高さ
 */
export const toShellBottom = (shell: StudioHairShell, azimuth: number) => {
  const a = Math.abs(((((azimuth + 180) % 360) + 360) % 360) - 180)
  const smooth = (x: number) => x * x * (3 - 2 * x)
  if (a <= 90) {
    const t = smooth(Math.min(1, Math.max(0, (a - 45) / 45)))
    return shell.front + (shell.side - shell.front) * t
  }
  const t = smooth(Math.min(1, Math.max(0, (a - 90) / 60)))
  return shell.side + (shell.back - shell.side) * t
}

/**
 * 殻の上の点（向き azimuth 度、下の端までの割合 t は 0 が頭頂、1 が下の端）
 */
export const toShellPoint = (
  shell: StudioHairShell,
  azimuth: number,
  t: number,
): StudioPoint => {
  const r = shell.radius
  const bottom = toShellBottom(shell, azimuth)
  // 頭に沿う弧（頭頂から、下の端か頭の真ん中の高さまで）と、その下のまっすぐな部分
  const endElevation = bottom > 0 ? Math.asin(Math.min(0.99, bottom / r)) : 0
  const arc = r * (Math.PI / 2 - endElevation)
  const straight = bottom < 0 ? -bottom : 0
  const distance = t * (arc + straight)
  const a = azimuth * deg
  const dirX = Math.sin(a)
  const dirZ = Math.cos(a)
  if (distance <= arc) {
    const e = Math.PI / 2 - distance / r
    return [dirX * Math.cos(e) * r, Math.sin(e) * r, dirZ * Math.cos(e) * r]
  }
  const y = -(distance - arc)
  const depth = -y / Math.max(1, straight)
  const radius = r * (1 + shell.flare * depth)
  // 顎より下は後ろへ出す（後ろの髪だけ。横は少し）
  const shift = shell.backShift * Math.min(1, Math.max(0, (-y - 0.6) / 1.2))
  const backness = Math.max(0, -dirZ)
  return [dirX * radius, y, dirZ * radius - shift * (0.35 + 0.65 * backness)]
}

/**
 * 髪型から作る形（保存はしない。髪型・長さ・ボリューム・前髪から毎回作る）
 * @returns 頭を覆う殻・房・お団子
 */
export const toHairStyleShape = (
  hair: StudioHair,
): {
  shell: StudioHairShell | null
  tufts: StudioHairTuft[]
  /** お団子（頭の座標の真ん中と半径） */
  buns: { center: StudioPoint; radius: number }[]
} => {
  const v = hair.volume
  const len = hair.length
  const tufts: StudioHairTuft[] = []
  const buns: { center: StudioPoint; radius: number }[] = []
  if (hair.style === "none") return { shell: null, tufts, buns }
  const make = (
    id: string,
    patch: Partial<StudioHairTuft>,
  ): StudioHairTuft => ({
    ...createHairTuft(id),
    ...patch,
  })
  const radius = 1.06 + 0.08 * (v - 1)
  // 前の端: 前髪があれば前髪が額を隠すので、殻は生え際まで
  const front = 0.55
  let shell: StudioHairShell
  if (hair.style === "short") {
    shell = {
      radius,
      front,
      side: -0.35 * len,
      back: -0.75 * len,
      flare: -0.05,
      backShift: 0,
    }
  } else if (hair.style === "bob") {
    shell = {
      radius,
      front,
      side: -1.05 * len,
      back: -1.15 * len,
      flare: 0.1 * v - 0.12,
      backShift: 0,
    }
  } else if (hair.style === "long") {
    shell = {
      radius,
      front,
      side: -2.6 * len,
      back: -4.6 * len,
      flare: 0.12 * v,
      backShift: 0.55,
    }
  } else {
    // まとめ髪（ポニーテール・ツインテール・お団子）: 頭にぴったり
    shell = {
      radius: 1.05,
      front,
      side: -0.2,
      back: -0.55,
      flare: -0.05,
      backShift: 0,
    }
  }
  if (hair.style === "ponytail") {
    tufts.push(
      make("tail", {
        azimuth: 180,
        elevation: 35,
        length: 4.5 * len,
        width: 0.8 * v,
        bend: -25,
      }),
    )
  }
  if (hair.style === "twintails") {
    for (const side of [1, -1]) {
      tufts.push(
        make(`twin-${side}`, {
          azimuth: 115 * side,
          elevation: 40,
          length: 4.2 * len,
          width: 0.65 * v,
          sway: 25 * side,
        }),
      )
    }
  }
  if (hair.style === "bun") {
    buns.push({ center: [0, 0.75, -0.8], radius: 0.45 * v })
  }
  if (hair.hasBangs) {
    for (let i = 0; i < 7; i += 1) {
      tufts.push(
        make(`bang-${i}`, {
          azimuth: -48 + 16 * i,
          elevation: 62,
          length: 0.95,
          width: 0.42 * v,
          bend: 50,
        }),
      )
    }
  } else {
    // 前髪なし: 額を出す（殻の前の端を上げる）
    shell = { ...shell, front: 0.75 }
  }
  return { shell, tufts, buns }
}

/** 髪の房の、骨格・範囲の画像の外になりうる点（頭の座標）。範囲に入れる */
export const toHairExtentPoints = (hair: StudioHair): StudioPoint[] => {
  const shape = toHairStyleShape(hair)
  const shell = shape.shell
  const shellPoints =
    shell === null
      ? []
      : [90, 135, 180, -135, -90].map((azimuth) =>
          toShellPoint(shell, azimuth, 1),
        )
  return [
    ...shellPoints,
    ...[...shape.tufts, ...hair.tufts].flatMap((tuft) => {
      const points = toTuftPoints(tuft)
      return [points[Math.floor(points.length / 2)], points[points.length - 1]]
    }),
  ]
}
