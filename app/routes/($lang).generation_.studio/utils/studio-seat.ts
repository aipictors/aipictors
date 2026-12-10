import {
  computeSkeleton,
  type Pose,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  normalizeBody,
  type StudioBodyShape,
  toDollDimensions,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import { findStudioObject } from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import type {
  StudioObjectLayer,
  StudioPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

/**
 * 座れる家具の座面（素材を置いた大きさに合わせた、家具の向き 0° のときの座標。メートル）。
 * GLB の実寸から取った値（scripts は無く、three.js で面の高さ・範囲を測った）。
 * 家具の正面は +z、背もたれは -z 側。
 */
export type StudioSeatSpec = {
  /** 座面の高さ */
  seatY: number
  /** 背もたれの前の面（z）。無ければ null（ベッドなど。前の縁に腰かける） */
  backZ: number | null
  /** 座面の前の縁（z） */
  frontZ: number
  /** 座面の範囲（家具の向き 0° の x の半分の幅と、後ろの縁の z）。近くの座れる家具を探すのに使う */
  halfX: number
  minZ: number
}

export const studioSeatSpecs: Record<string, StudioSeatSpec> = {
  chair: { seatY: 0.43, backZ: -0.11, frontZ: 0.18, halfX: 0.18, minZ: -0.18 },
  "desk-chair": {
    seatY: 0.37,
    backZ: -0.17,
    frontZ: 0.25,
    halfX: 0.26,
    minZ: -0.25,
  },
  "lounge-chair": {
    seatY: 0.42,
    backZ: -0.21,
    frontZ: 0.38,
    halfX: 0.45,
    minZ: -0.38,
  },
  sofa: { seatY: 0.45, backZ: -0.22, frontZ: 0.4, halfX: 0.95, minZ: -0.4 },
  bed: { seatY: 0.44, backZ: null, frontZ: 0.96, halfX: 0.5, minZ: -0.78 },
  // ブランコ（座板 1 枚。フレームの奥行きではなく座板の位置で座る）
  "town/swing": {
    seatY: 0.48,
    backZ: null,
    frontZ: 0.1,
    halfX: 0.25,
    minZ: -0.1,
  },
  "bed-double": {
    seatY: 0.46,
    backZ: null,
    frontZ: 0.98,
    halfX: 0.85,
    minZ: -0.8,
  },
}

/**
 * 座面（前からの家具は実測の値、追加の素材は manifest の座面の高さと大きさから作る。背もたれは無い扱いで前の縁に座る）
 */
export const findStudioSeatSpec = (objectId: string): StudioSeatSpec | null => {
  const own = studioSeatSpecs[objectId]
  if (own) return own
  const object = findStudioObject(objectId)
  if (!object?.seat || !object.dims) return null
  const [x, y, z] = object.dims
  return {
    seatY:
      object.surfaceHeight && object.surfaceHeight > 0
        ? object.surfaceHeight
        : Math.min(0.45, y),
    backZ: null,
    frontZ: z / 2,
    halfX: x / 2,
    minZ: -z / 2,
  }
}

export const isStudioSeat = (objectId: string) =>
  findStudioSeatSpec(objectId) !== null

const deg = Math.PI / 180

/**
 * 座った人形の腰・脚の寸法（身長 1.6m 換算。デッサン人形を実測して toDollDimensions との差を取った）
 * - 股関節 = legY + 0.045、膝 = legY - upperLeg + 0.079
 * - 太ももの下の面は、太ももを水平に近づけた（88°）とき股関節より 1.48 × 太ももの半径だけ下。
 *   太ももを上げるほど（角度が大きいほど）0.00058m/° ずつ上がる
 * - 座ったときのお尻の後ろは腰の中心より 0.094 後ろ（腰幅が広いほど深い）
 * - 男性・セミリアルの人形は腰が少し厚い（下の面がその分低い）
 */
const characterThickness: Record<string, number> = {
  "doll-male": 0.036,
  "doll-semi": 0.006,
}

const sittingLegs = (
  body: StudioBodyShape | undefined,
  height: number,
  characterId: string,
) => {
  const shape = normalizeBody(body)
  const d = toDollDimensions(shape, 1.6)
  const s = height / 1.6
  const hipY = (d.legY + 0.045) * s
  const kneeY = (d.legY - d.upperLeg + 0.079) * s
  return {
    hipY,
    kneeY,
    thigh: hipY - kneeY,
    underside:
      (1.48 * d.upperLegRadius + (characterThickness[characterId] ?? 0)) * s,
    slope: 0.00058 * s,
    buttockBack: 0.094 * s * (1 + 0.55 * (shape.hipWidth - 1)),
  }
}

export type StudioSeatedFit = {
  x: number
  y: number
  z: number
  yaw: number
  /** 太ももの前への上げ角（度）。すねは垂直にする（膝の曲げ = 同じ角度） */
  thighPitch: number
  /** 上体を後ろへ倒す角度（度）。奥行きのある座面で前に腰かけたとき、背もたれにもたれる */
  lean: number
}

/**
 * 座る人物の位置・向き・脚の角度を、家具の座面に合わせて決める。
 * 骨盤が座面の中央（背もたれの前）、太ももの下の面が座面、足が床、向きは家具の正面。
 */
export const fitSeatedPerson = (
  person: Pick<StudioPersonLayer, "height" | "body" | "characterId">,
  object: Pick<StudioObjectLayer, "objectId" | "transform">,
): StudioSeatedFit | null => {
  const spec = findStudioSeatSpec(object.objectId)
  if (spec === null) return null
  const t = object.transform
  const seatY = t.position.y + spec.seatY * t.scale.y
  const legs = sittingLegs(person.body, person.height, person.characterId)
  // 腰の前後（家具の向き 0° の z）。背もたれの前に背中、無ければ膝が前の縁から少し出るように
  // 腰の前後（家具の向き 0° の z）。背もたれがあれば背中をつけるが、座面が太ももより深いと膝が座面の中に入る
  // （すねが座面に刺さる）ので、膝が前の縁から少し出る位置まで前に出る
  const backLimit =
    spec.backZ === null
      ? Number.NEGATIVE_INFINITY
      : (spec.backZ + 0.015) * t.scale.z + legs.buttockBack
  const hipZ = (pitch: number) =>
    Math.max(
      backLimit,
      spec.frontZ * t.scale.z + 0.09 - legs.thigh * Math.sin(pitch * deg),
    )
  const solve = (pitch: number) =>
    seatY + legs.underside - legs.slope * (pitch - 88) - 0.01
  // すねは垂直。太ももの下の面が座面に乗る角度を求める（下の面の高さが角度で少し変わるので数回回す）
  let pitch = 88
  for (let i = 0; i < 4; i++) {
    const cos = (solve(pitch) - legs.kneeY) / legs.thigh
    pitch = Math.acos(Math.max(Math.cos(125 * deg), Math.min(1, cos))) / deg
  }
  // 座面が高くて脚が届かない（子ども・ちびなど）ときは、太ももを水平にして足を浮かせる
  if (pitch < 70) pitch = 90
  const target = solve(pitch)
  const hipY = legs.kneeY + legs.thigh * Math.cos(pitch * deg)
  const lift = Math.max(0, target - hipY)
  const yaw = t.rotation.y
  const rad = yaw * deg
  const localZ = hipZ(pitch)
  // 前に腰かけて背もたれまで離れたぶん、上体を倒してもたれる（背中の接する高さは腰の 0.4 上）
  const gap = spec.backZ === null ? 0 : localZ - backLimit
  const lean = Math.asin(Math.min(1, gap / (0.4 * (person.height / 1.6)))) / deg
  return {
    x: t.position.x + localZ * Math.sin(rad),
    z: t.position.z + localZ * Math.cos(rad),
    y: lift,
    yaw,
    thighPitch: pitch,
    lean: Math.min(lean, 38),
  }
}

/** 座る人物に当てる（座った脚・位置・向き）。ほかの関節（腕など）はそのまま */
export const applySeatedFit = (
  person: StudioPersonLayer,
  fit: StudioSeatedFit,
): StudioPersonLayer => {
  const pose = structuredClone(person.pose)
  for (const side of ["right", "left"] as const) {
    pose[`${side}UpperLeg`] = {
      ...pose[`${side}UpperLeg`],
      pitch: fit.thighPitch,
      yaw: 0,
    }
    pose[`${side}LowerLeg`] = {
      ...pose[`${side}LowerLeg`],
      pitch: -fit.thighPitch,
      yaw: 0,
    }
  }
  // 上体を倒したぶん腕も後ろへ回るので、手が膝の上に残るよう上げ直す（「座る」ポーズの腕は前へ 25°）
  for (const side of ["right", "left"] as const) {
    pose[`${side}UpperArm`] = {
      ...pose[`${side}UpperArm`],
      pitch: 25 - fit.lean * 0.9,
    }
  }
  pose.torso = { ...pose.torso, pitch: -fit.lean }
  pose.head = { ...pose.head, pitch: fit.lean * 0.6 }
  return {
    ...person,
    pose,
    transform: {
      ...person.transform,
      position: { x: fit.x, y: fit.y, z: fit.z },
      rotation: { ...person.transform.rotation, y: fit.yaw },
    },
  }
}

/** 人物の近くにある座れる家具（座面の範囲までの水平の距離が maxDistance 以内でいちばん近いもの） */
export const findNearestSeat = (
  person: Pick<StudioPersonLayer, "transform">,
  objects: StudioObjectLayer[],
  maxDistance = 0.5,
): StudioObjectLayer | null => {
  let best: StudioObjectLayer | null = null
  let bestDistance = maxDistance
  for (const object of objects) {
    const spec = findStudioSeatSpec(object.objectId)
    if (spec === null || !object.isVisible) continue
    const t = object.transform
    const dx = person.transform.position.x - t.position.x
    const dz = person.transform.position.z - t.position.z
    // 家具の向きを戻して、座面の長方形までの距離を測る
    const rad = t.rotation.y * deg
    const lx = (dx * Math.cos(rad) - dz * Math.sin(rad)) / t.scale.x
    const lz = (dx * Math.sin(rad) + dz * Math.cos(rad)) / t.scale.z
    const ox = Math.max(Math.abs(lx) - spec.halfX, 0) * t.scale.x
    const oz = Math.max(spec.minZ - lz, lz - spec.frontZ, 0) * t.scale.z
    const distance = Math.hypot(ox, oz)
    if (distance < bestDistance) {
      best = object
      bestDistance = distance
    }
  }
  return best
}

/**
 * 「座る」ポーズを当てた人物が座れる家具の近く（座面から 0.5m 以内）にいたら、座面に合わせて座らせる。
 * 近くに無ければそのまま
 */
export const snapSeatedPerson = (
  person: StudioPersonLayer,
  objects: StudioObjectLayer[],
): StudioPersonLayer => {
  const seat = findNearestSeat(person, objects)
  if (seat === null) return person
  const fit = fitSeatedPerson(person, seat)
  return fit === null ? person : applySeatedFit(person, fit)
}

/**
 * 座ったときの脚の開き。ポーズ集のポーズは、モーキャプのしゃがみ・相撲・ダンスなど脚を大きく開いた形も「座る」に入っている。
 * 座らせたあと（ももは前へ 90°・すねは垂直・もものひねりなし）と同じ形にして、ひざと足首の左右の間隔（m、身長 1.6m の人形）を測る
 */
export const measureSeatedLegSpread = (pose: Pose) => {
  const seated = structuredClone(pose)
  for (const side of ["right", "left"] as const) {
    seated[`${side}UpperLeg`] = {
      ...seated[`${side}UpperLeg`],
      pitch: 90,
      yaw: 0,
    }
    seated[`${side}LowerLeg`] = {
      ...seated[`${side}LowerLeg`],
      pitch: -90,
      yaw: 0,
    }
  }
  const k = computeSkeleton({
    id: "seat",
    x: 0,
    z: 0,
    yaw: 0,
    height: 1.6,
    pose: seated,
  }).keypoints
  return {
    knee: Math.abs(k[9].x - k[12].x),
    ankle: Math.abs(k[10].x - k[13].x),
  }
}

/** 座ったときのひざの間隔の上限（m、身長 1.6m）。肩幅（0.32）程度。女性は脚をそろえぎみ */
export const seatedKneeLimit = { girl: 0.3, boy: 0.36 } as const

/** ひざを閉じて座る形か（ひざの間隔が上限以内、足首は上限の 1.2 倍まで） */
export const isSeatedLegsClosed = (pose: Pose, gender: "girl" | "boy") => {
  const spread = measureSeatedLegSpread(pose)
  const limit = seatedKneeLimit[gender]
  return spread.knee <= limit && spread.ankle <= limit * 1.2
}

/** 文章が脚を開く・組むなど脚の形を指定しているか（あれば脚の開きを抑えない） */
const legShapeWords = new RegExp(
  [
    "脚を?広げ|足を?広げ|開脚|ガニ股|がに股|大股|股を?開|股開|あぐら|胡座|胡坐|足を?組|脚を?組|足組|脚組|正座|横座り|体育座り|ひざを?開|膝を?開",
    "\\b(legs?|knees?|feet)\\s+(spread|apart|open|wide)|spread(ing)?\\s+(his|her|their)?\\s*legs|\\b(manspread\\w*|straddl\\w*|cross(ed)?[- ]?legged|legs? crossed|crossing (his|her|their) legs|wide[- ]legged)\\b",
  ].join("|"),
  "i",
)

/** 文章が脚を開く（広げる）ことを指定しているか */
const legSpreadWords = new RegExp(
  [
    "脚を?広げ|足を?広げ|開脚|ガニ股|がに股|大股|股を?開|股開|ひざを?開|膝を?開",
    "\\b(legs?|knees?|feet)\\s+(spread|apart|open|wide)|spread(ing)?\\s+(his|her|their)?\\s*legs|\\b(manspread\\w*|wide[- ]legged)\\b",
  ].join("|"),
  "i",
)

export const hasLegSpreadWords = (text: string) => legSpreadWords.test(text)

/** 脚を開く指定のとき、ももを外へ開く角度（度）。プリセットの座るは 6° */
export const seatedWideRoll = 24

export const hasLegShapeWords = (text: string) => legShapeWords.test(text)

/** 座る人物の、ももとすねの外開きの上限（度）。女性は脚をそろえぎみ */
const seatedRollLimit = { girl: 3, boy: 10 } as const

/**
 * 椅子・ソファ・ベンチ・ベッドの縁に座る人物の、ももの外開き（roll）を上限まで丸める（ポーズ集のポーズの安全策）。
 * 内向きは少しだけ許す
 */
export const limitSeatedLegSpread = (
  person: StudioPersonLayer,
  gender: "girl" | "boy",
): StudioPersonLayer => {
  const max = seatedRollLimit[gender]
  const pose = structuredClone(person.pose)
  const clampRoll = (roll: number) => Math.max(-4, Math.min(max, roll))
  for (const side of ["right", "left"] as const) {
    pose[`${side}UpperLeg`] = {
      ...pose[`${side}UpperLeg`],
      roll: clampRoll(pose[`${side}UpperLeg`].roll),
    }
    pose[`${side}LowerLeg`] = {
      ...pose[`${side}LowerLeg`],
      roll: clampRoll(pose[`${side}LowerLeg`].roll),
    }
  }
  return { ...person, pose }
}

/** 脚を開く指定があるとき、ももの外開きを seatedWideRoll まで広げる（今より狭いときだけ） */
export const widenSeatedLegs = (
  person: StudioPersonLayer,
): StudioPersonLayer => {
  const pose = structuredClone(person.pose)
  for (const side of ["right", "left"] as const) {
    const upper = pose[`${side}UpperLeg`]
    pose[`${side}UpperLeg`] = {
      ...upper,
      roll: Math.max(upper.roll, seatedWideRoll),
    }
  }
  return { ...person, pose }
}
