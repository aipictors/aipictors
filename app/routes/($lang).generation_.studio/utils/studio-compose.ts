import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { computeSkeleton } from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  createSceneFromPreset,
  findStudioObject,
  studioObjects,
  studioScenePresets,
  toStudioObjectName,
} from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import {
  createStandardBody,
  studioDollHeights,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import {
  isComposePersonAirborne,
  measureStudioPoseGround,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-ground"
import { applyStudioLibraryPose } from "~/routes/($lang).generation_.studio/utils/studio-pose-library-apply"
import type { StudioLibraryPose } from "~/routes/($lang).generation_.studio/utils/studio-pose-library-data"
import { studioPosePresets } from "~/routes/($lang).generation_.studio/utils/studio-pose-presets"
import { applyPosePreset } from "~/routes/($lang).generation_.studio/utils/studio-random"
import {
  applySeatedFit,
  hasLegShapeWords,
  hasLegSpreadWords,
  widenSeatedLegs,
  limitSeatedLegSpread,
  findStudioSeatSpec,
  fitSeatedPerson,
} from "~/routes/($lang).generation_.studio/utils/studio-seat"
import {
  addLayer,
  createBackgroundLayer,
  createDefaultCamera,
  createDefaultGrid,
  createObjectLayer,
  createPersonLayer,
  type StudioCamera,
  type StudioDollCharacterId,
  type StudioObjectLayer,
  type StudioPersonLayer,
  type StudioScene,
  type StudioVector,
  toFov,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

/**
 * 「AIで構図」: 文章から AI（aipictors-api の /internal/studio/compose、Gemini Flash-Lite）が作った
 * 構図の設計図を、3Dスタジオのシーンに組み立てる（描画はしない純関数）。
 * 設計図は信用しない: 知らない id は落とし、範囲外は丸め、座る人は座面に合わせ、カメラは人物と物が収まるように合わせる
 */

/** 入力の文字数（aipictors-api と同じ） */
export const studioComposeMaxText = 300

/** /generation の入口からスタジオへ設計図を渡す（sessionStorage） */
export const studioComposeBlueprintKey = "aipictors:studio:ai-compose-blueprint"

export type StudioComposeAngle = "eye" | "high" | "low" | "top"
export type StudioComposeShot = "full" | "knee" | "waist" | "face"

export type StudioComposeBlueprint = {
  template: string
  sceneTags: string
  sceneJa: string
  objects: {
    id: string
    x: number
    y: number
    z: number
    rotation: number
    scale: number
    inFrame: boolean
  }[]
  people: {
    model: string
    gender: "girl" | "boy"
    pose: string
    x: number
    z: number
    facing: number
    lift: number
    sitOn: number
    tags: string
    /** ポーズの説明タグ（ポーズ集から一番合うポーズを選ぶ。前の設計図には無い） */
    poseTags?: string
  }[]
  camera: {
    angle: StudioComposeAngle
    shot: StudioComposeShot
    azimuth: number
    subject: number
  }
}

export type StudioComposeCatalogItem = { id: string; note: string }

export type StudioComposeCatalog = {
  characters: StudioComposeCatalogItem[]
  poses: StudioComposeCatalogItem[]
  objects: StudioComposeCatalogItem[]
  templates: StudioComposeCatalogItem[]
}

/** AI に選ばせる人物（重い VRM は使わず、デッサン人形だけ） */
const characterNotes: Record<StudioDollCharacterId, string> = {
  doll: "female mannequin, 1.6m (default for a girl or woman)",
  "doll-male": "male mannequin, 1.75m (boy or man)",
  "doll-semi": "slightly stylized young female, 1.5m (teen girl)",
  "doll-chibi": "chibi / super-deformed or small child, 0.95m",
}

/** ポーズの説明（AI 向け、英語）。全年齢のポーズはすべて書く（テストで確かめる） */
export const studioComposePoseNotes: Record<string, string> = {
  stand: "standing naturally",
  walk: "walking",
  run: "running",
  chair: "sitting on a chair/sofa/bed edge (use with sitOn)",
  knees: "sitting on the floor hugging knees",
  seiza: "kneeling seiza on the floor",
  lie: "lying on the back (floor, or on a bed with lift)",
  wave: "standing, waving one hand",
  "arms-crossed": "standing with arms crossed",
  think: "standing, hand on chin thinking",
  peace: "standing, peace sign",
  "look-back":
    "looking back over the shoulder (back toward the camera, face turned to the camera)",
  jump: "jumping in the air",
  "chin-rest":
    "sitting, resting chin on hand (use with sitOn and a desk/table)",
  lean: "standing, leaning forward / bending toward something",
  raise: "standing, one hand raised",
  banzai: "standing, both arms up",
  hips: "standing, hands on hips",
  kneel: "kneeling upright on the floor",
  crouch: "crouching / squatting",
  "side-sit": "sitting on the floor with legs to the side",
  "cross-legged": "sitting cross-legged on the floor",
  "heart-hands": "standing, making a heart with both hands",
  salute: "standing, saluting",
  "blow-kiss": "standing, blowing a kiss",
  stretch: "standing, stretching arms up",
  selfie: "standing, taking a selfie with a phone",
}

/** 物の補足（AI 向け）。無ければ言葉・大きさから作る */
const objectNotes: Record<string, string> = {
  window:
    "wall segment with a window, 2m wide; put on the back wall (z -2.2) or the left wall (x -2.6, rotation 90)",
  wall: "plain wall segment 2m wide (back wall z -2.2, left wall x -2.6 rotation 90)",
  door: "doorway in a wall",
  rug: "flat rug on the floor, 2m",
  curtain: "curtain hanging in front of a window",
  box: "box 0.5m; also a stand-in for a small animal or prop on the floor",
  cylinder: "pillar 1m tall",
  desk: "desk 1.0m wide, 0.72m tall (front toward +z)",
  "table-round": "round table 0.9m, 0.72m tall",
  cup: "cup; put on a table (y 0.72)",
  laptop: "laptop; put on a desk (y 0.72)",
  books: "a few books; put on a desk or shelf",
  "lamp-table": "desk lamp; put on a desk or side table",
  monitor: "computer monitor; put on a desk (y 0.72)",
  tv: "flat TV 1.2m wide; put on a stand or wall (y ~0.6)",
}

/** シーンのテンプレートの説明（AI 向け） */
const templateNotes: Record<string, string> = {
  classroom:
    "school classroom: windows on the back/left walls, school desks with chairs, bookshelf",
  bedroom: "bedroom: bed, side table with lamp, rug, plant, window and curtain",
  cafe: "cafe: round tables, chairs, cup, plants, floor lamp, windows",
  living: "living room: sofa, rug, side table, floor lamp, TV, plant",
  park: "outdoor park: trees, bushes, rock, flowers, grass",
}

const objectNote = (id: string) => {
  const object = findStudioObject(id)
  if (object === null) return ""
  const size = `${object.fit.size}m ${object.fit.axis === "y" ? "tall" : "long"}`
  const seat =
    findStudioSeatSpec(id) !== null ? ", seat (people can sit on it)" : ""
  return `${objectNotes[id] ?? object.tag}, ${size}${seat}`
}

/**
 * AI に送る一覧（サイトのサーバーで作って aipictors-api に送る。素材を足しても一覧がずれない）
 */
export const createStudioComposeCatalog = (): StudioComposeCatalog => ({
  characters: Object.entries(characterNotes).map(([id, note]) => ({
    id,
    note,
  })),
  poses: studioPosePresets
    .filter((preset) => preset.rating !== "r18")
    .map((preset) => ({
      id: preset.id,
      note: studioComposePoseNotes[preset.id] ?? preset.id,
    })),
  objects: findComposeObjectIds().map((id) => ({ id, note: objectNote(id) })),
  templates: studioScenePresets
    .filter((preset) => preset.id !== "empty")
    .map((preset) => ({
      id: preset.id,
      note: templateNotes[preset.id] ?? preset.prompt,
    })),
})

const findComposeObjectIds = () => studioObjects.map((object) => object.id)

// ---------- 組み立て ----------

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0))

const round = (value: number) => Math.round(value * 1000) / 1000

const deg = Math.PI / 180

const normalizeAngle = (value: number) => {
  const angle = (((value % 360) + 540) % 360) - 180
  return angle === -180 ? 180 : angle
}

const floorPoses = new Set([
  "knees",
  "seiza",
  "lie",
  "kneel",
  "crouch",
  "side-sit",
  "cross-legged",
])

/** 座面に座らせるポーズ（脚は座面に合わせて直す） */
const seatedPoses = new Set(["chair", "chin-rest"])

/** 椅子・ソファなどに腰かける（床に座らない）プリセットのポーズか */
export const isComposeSeatedPose = (poseId: string) => seatedPoses.has(poseId)

const lyingPoses = new Set(["lie"])

/** 座っても腕・上体はそのままにするポーズ（脚だけ座らせる） */
const upperBodyPoses = new Set([
  "wave",
  "arms-crossed",
  "think",
  "peace",
  "look-back",
  "raise",
  "banzai",
  "hips",
  "heart-hands",
  "salute",
  "blow-kiss",
  "stretch",
  "selfie",
])

export type StudioComposeLibraryPose = Pick<
  StudioLibraryPose,
  "id" | "pose" | "liftY" | "isFist" | "isSeated" | "isLying" | "isFloor"
>

/**
 * ポーズ集のポーズが、プリセットのポーズと同じ形（椅子に座る・床・寝る・立つ・ジャンプ）か
 */
export const isComposeLibraryPoseFit = (
  poseId: string,
  item: Pick<StudioLibraryPose, "liftY" | "isSeated" | "isLying" | "isFloor">,
) => {
  if (seatedPoses.has(poseId)) return item.isSeated
  if (lyingPoses.has(poseId)) return item.isLying
  if (floorPoses.has(poseId)) return item.isFloor && !item.isLying
  if (item.isSeated || item.isLying || item.isFloor) return false
  return poseId === "jump" ? item.liftY > 0 : item.liftY === 0
}

/** 座る家具の前に置く机・テーブル */
const tableIds = new Set(["desk", "table-round", "side-table"])

/** 座る人が向き合う物か（机・テーブルのほか、ピアノ・こたつ・学校の机などの追加の素材） */
const isFacingTarget = (objectId: string) => {
  if (tableIds.has(objectId)) return true
  const object = findStudioObject(objectId)
  if (!object?.names || object.seat) return false
  if (objectId === "music/grand-piano" || objectId === "japanese/kotatsu") {
    return true
  }
  const height = object.surfaceHeight ?? 0
  return (
    height >= 0.3 &&
    height <= 1.0 &&
    ["furniture", "school", "office", "living", "kitchen"].includes(
      object.category,
    )
  )
}

/**
 * 座る家具の向きを直す（AI は机と椅子の向きを間違えやすい）。
 * - 机・テーブルが 1.1m 以内にあれば、家具の正面を机へ向ける。背中を見せたい（facing がカメラと反対）のに机がカメラ側なら、椅子を机の反対側へ回す
 * - 机が無い椅子は facing の向きへ。ソファ・ベッドは facing と 60° 以上違うときだけ回す
 */
const orientSeat = (props: {
  seat: StudioObjectLayer
  objects: (StudioObjectLayer | null)[]
  facing: number
  azimuth: number
  wantsBack: boolean
  notes: string[]
}) => {
  const { seat } = props
  let p = seat.transform.position
  const rad = props.azimuth * deg
  const toCamera = { x: Math.sin(rad), z: Math.cos(rad) }
  const facingRad = props.facing * deg
  const facingToCamera =
    Math.sin(facingRad) * toCamera.x + Math.cos(facingRad) * toCamera.z
  const wantsBack = props.wantsBack || facingToCamera < -0.2
  let table: StudioObjectLayer | null = null
  let best = 1.1
  for (const layer of props.objects) {
    if (layer === null || !isFacingTarget(layer.objectId)) continue
    const d = Math.hypot(
      layer.transform.position.x - p.x,
      layer.transform.position.z - p.z,
    )
    if (d < best) {
      best = d
      table = layer
    }
  }
  // 椅子と机が同じ所に重なっていたら、椅子を facing の向きで机の手前（座る人が机を向く側）へ出す
  if (table !== null && best < 0.35) {
    const t = table.transform.position
    const gap = table.objectId === "desk" ? 0.6 : 0.65
    p = {
      ...p,
      x: round(t.x - Math.sin(facingRad) * gap),
      z: round(t.z - Math.cos(facingRad) * gap),
    }
    seat.transform.position = p
    best = gap
    props.notes.push(`seat ${seat.objectId} overlapped the table`)
  }
  if (table !== null) {
    const t = table.transform.position
    let dx = (t.x - p.x) / best
    let dz = (t.z - p.z) / best
    const towardCamera = dx * toCamera.x + dz * toCamera.z
    // 机がカメラ側にある（座る人がこちらを向く）のに背中を見せたい、またはその逆なら、椅子を机の反対側へ
    if (
      (wantsBack && towardCamera > 0.3) ||
      (!wantsBack && towardCamera < -0.3)
    ) {
      seat.transform.position = {
        ...p,
        x: round(t.x + (t.x - p.x)),
        z: round(t.z + (t.z - p.z)),
      }
      dx = -dx
      dz = -dz
      props.notes.push(
        `seat ${seat.objectId} moved to the other side of the table`,
      )
    }
    // 椅子の正面を机へ向ける
    seat.transform.rotation = {
      x: 0,
      y: round(normalizeAngle(Math.atan2(dx, dz) / deg)),
      z: 0,
    }
    // 机は座る人から見て向こうへ向ける（プリセットの教室と同じ: 机の正面 +z の反対側に椅子）
    if (table.objectId === "desk") {
      table.transform.rotation = {
        x: 0,
        y: round(normalizeAngle(Math.atan2(dx, dz) / deg)),
        z: 0,
      }
    }
    return
  }
  const isBig = seat.objectId === "sofa" || seat.objectId.startsWith("bed")
  const diff = Math.abs(
    normalizeAngle(props.facing - seat.transform.rotation.y),
  )
  if (!isBig || diff > 60) {
    seat.transform.rotation = {
      x: 0,
      y: round(normalizeAngle(props.facing)),
      z: 0,
    }
  }
}

const isDollId = (id: string): id is StudioDollCharacterId =>
  id in studioDollHeights

/** 説明タグの「振り返る」（英語） */
const lookBackPattern =
  /look(?:ing)? back|over (?:the |her |his |their )?shoulder|turn(?:ing|ed)? (?:her |his |their )?(?:head |body )?(?:back|around)|glanc\w* back/i

/** 部屋のテンプレートの壁の内側に収める範囲 */
const roomBounds = { minX: -2.4, maxX: 2.4, minZ: -2.0, maxZ: 1.8 }

/** 置いたときの物の大きさ（おおよその箱、m）。カメラを合わせるときに使う */
const findObjectBox = (layer: StudioObjectLayer) => {
  const object = findStudioObject(layer.objectId)
  const s = layer.transform.scale.x
  if (object === null) return { halfX: 0.25, halfZ: 0.25, height: 0.5 }
  // 追加の素材は実寸（manifest）がある。向きを回した外側の箱にする
  if (object.dims) {
    const [x, y, z] = object.dims.map((value) => value * s)
    const rad = (layer.transform.rotation.y * Math.PI) / 180
    const cos = Math.abs(Math.cos(rad))
    const sin = Math.abs(Math.sin(rad))
    return {
      halfX: (x * cos + z * sin) / 2,
      halfZ: (x * sin + z * cos) / 2,
      height: y,
    }
  }
  const size = object.fit.size * s
  const width =
    object.fit.width !== undefined ? object.fit.width * s : size * 0.5
  if (object.fit.axis === "y") {
    return { halfX: width / 2, halfZ: width / 2.5, height: size }
  }
  return { halfX: size / 2, halfZ: size / 3, height: Math.min(size, 1) * 0.6 }
}

/** 人物の点（骨格の 18 点 + 頭のてっぺん）。カメラを合わせるのに使う */
const findPersonPoints = (person: StudioPersonLayer) => {
  const skeleton = computeSkeleton({
    id: person.id,
    x: person.transform.position.x,
    z: person.transform.position.z,
    yaw: person.transform.rotation.y,
    height: person.height * person.transform.scale.y,
    pose: person.pose,
    lift: person.transform.position.y,
  })
  const top = skeleton.headCenter.clone()
  top.y += skeleton.headRadius
  const toVector = (point: { x: number; y: number; z: number }) => ({
    x: point.x,
    y: point.y,
    z: point.z,
  })
  return {
    keypoints: skeleton.keypoints.map(toVector),
    headTop: toVector(top),
    headCenter: toVector(skeleton.headCenter),
    headRadius: skeleton.headRadius,
    toes: [toVector(skeleton.rightToe), toVector(skeleton.leftToe)],
    headForward: toVector(skeleton.headForward),
  }
}

/** 映すところ（カメラの画角）に入れる骨格の点の番号（openposeKeypointNames の順） */
const shotKeypoints: Record<StudioComposeShot, number[] | null> = {
  full: null,
  // 足首から下を外す
  knee: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 14, 15, 16, 17],
  // 腰から上
  waist: [0, 1, 2, 3, 5, 6, 8, 11, 14, 15, 16, 17],
  face: [0, 1, 14, 15, 16, 17],
}

const angleElevation: Record<StudioComposeAngle, number> = {
  eye: 5,
  high: 35,
  low: -18,
  // 真上（ちょうど 90° だと向きが決まらないので 89°）
  top: 89,
}

/** 映すところに合う焦点距離（mm） */
const shotFocalLength: Record<StudioComposeShot, number> = {
  full: 35,
  knee: 50,
  waist: 50,
  face: 85,
}

/**
 * 点がすべて画面に収まるカメラ（注視点・距離）。透視の式で、手前に出た点ほど距離を足す
 * @param aspect 画面の幅 / 高さ
 */
export const fitStudioCameraToPoints = (props: {
  points: StudioVector[]
  azimuth: number
  elevation: number
  fov: number
  aspect: number
  margin?: number
}): { target: StudioVector; distance: number } => {
  const { points } = props
  if (points.length === 0) {
    return { target: { x: 0, y: 0.85, z: 0 }, distance: 4 }
  }
  const min = {
    x: Number.POSITIVE_INFINITY,
    y: Number.POSITIVE_INFINITY,
    z: Number.POSITIVE_INFINITY,
  }
  const max = {
    x: Number.NEGATIVE_INFINITY,
    y: Number.NEGATIVE_INFINITY,
    z: Number.NEGATIVE_INFINITY,
  }
  for (const point of points) {
    min.x = Math.min(min.x, point.x)
    min.y = Math.min(min.y, point.y)
    min.z = Math.min(min.z, point.z)
    max.x = Math.max(max.x, point.x)
    max.y = Math.max(max.y, point.y)
    max.z = Math.max(max.z, point.z)
  }
  const target = {
    x: (min.x + max.x) / 2,
    y: (min.y + max.y) / 2,
    z: (min.z + max.z) / 2,
  }
  const e = props.elevation * deg
  const a = props.azimuth * deg
  // カメラへ向かう向き・画面の右・画面の上
  const back = {
    x: Math.cos(e) * Math.sin(a),
    y: Math.sin(e),
    z: Math.cos(e) * Math.cos(a),
  }
  const right = { x: Math.cos(a), y: 0, z: -Math.sin(a) }
  const up = {
    x: back.y * right.z - back.z * right.y,
    y: back.z * right.x - back.x * right.z,
    z: back.x * right.y - back.y * right.x,
  }
  const dot = (p: StudioVector, q: StudioVector) =>
    p.x * q.x + p.y * q.y + p.z * q.z
  const margin = props.margin ?? 1.1
  const tanV = Math.tan((props.fov * deg) / 2)
  const tanH = tanV * props.aspect
  // 画面の上下・左右の偏りを注視点でならす（2 回）
  let center = target
  let distance = 0
  for (let pass = 0; pass < 2; pass++) {
    distance = 0.8
    let minU = Number.POSITIVE_INFINITY
    let maxU = Number.NEGATIVE_INFINITY
    let minR = Number.POSITIVE_INFINITY
    let maxR = Number.NEGATIVE_INFINITY
    for (const point of points) {
      const rel = {
        x: point.x - center.x,
        y: point.y - center.y,
        z: point.z - center.z,
      }
      const f = dot(rel, back)
      const u = dot(rel, up)
      const r = dot(rel, right)
      distance = Math.max(
        distance,
        f + (Math.abs(u) * margin) / tanV,
        f + (Math.abs(r) * margin) / tanH,
      )
      minU = Math.min(minU, u)
      maxU = Math.max(maxU, u)
      minR = Math.min(minR, r)
      maxR = Math.max(maxR, r)
    }
    if (pass === 0) {
      const du = (minU + maxU) / 2
      const dr = (minR + maxR) / 2
      center = {
        x: center.x + up.x * du + right.x * dr,
        y: center.y + up.y * du + right.y * dr,
        z: center.z + up.z * du + right.z * dr,
      }
    }
  }
  return {
    target: {
      x: round(center.x),
      y: round(Math.max(0.05, center.y)),
      z: round(center.z),
    },
    distance: round(clamp(distance, 0.6, 14)),
  }
}

/** 人物の近くへ寄せてよい物か（持ち物・動物・木など。座る家具・机・壁・建物は動かさない） */
const isPullableObject = (
  layer: StudioObjectLayer,
  objects: (StudioObjectLayer | null)[],
  seatUsers: Map<StudioObjectLayer, number>,
  people: StudioPersonLayer[],
) => {
  const object = findStudioObject(layer.objectId)
  if (object === null) return false
  if (layer.objectId === "wall" || layer.objectId === "window") return false
  if (object.placement === "wall" || object.placement === "ceiling")
    return false
  if (findStudioSeatSpec(layer.objectId) !== null || seatUsers.has(layer)) {
    return false
  }
  if (isFacingTarget(layer.objectId)) return false
  // 建物・橋のような大きな物は動かさない（木・低木・看板・車などは寄せてよい）
  const box = findObjectBox(layer)
  if (Math.max(box.halfX, box.halfZ) > 1.5) return false
  // 人物のすぐ近くの物（座った人の前など）は動かさない。机の上の小物は机と一緒に（机が動かないので）そのまま
  const resting = objects.some(
    (other) =>
      other !== null &&
      other !== layer &&
      !isFindSmall(other) &&
      Math.abs(other.transform.position.x - layer.transform.position.x) < 0.5 &&
      Math.abs(other.transform.position.z - layer.transform.position.z) < 0.5 &&
      layer.transform.position.y > 0.2,
  )
  return !resting && people.length > 0
}

const isFindSmall = (layer: StudioObjectLayer) =>
  findObjectBox(layer).height < 0.3

/** 言及された物が画面に入っているか */
export const isStudioObjectInFrame = (
  camera: StudioCamera,
  aspect: number,
  layer: StudioObjectLayer,
  tallest: number,
) => {
  const e = camera.elevation * deg
  const a = camera.azimuth * deg
  const t = camera.target
  const back = {
    x: Math.cos(e) * Math.sin(a),
    y: Math.sin(e),
    z: Math.cos(e) * Math.cos(a),
  }
  const eye = {
    x: t.x + camera.distance * back.x,
    y: t.y + camera.distance * back.y,
    z: t.z + camera.distance * back.z,
  }
  const right = { x: Math.cos(a), y: 0, z: -Math.sin(a) }
  const up = {
    x: back.y * right.z - back.z * right.y,
    y: back.z * right.x - back.x * right.z,
    z: back.x * right.y - back.y * right.x,
  }
  const tanV = Math.tan((camera.fov * deg) / 2)
  const box = findObjectBox(layer)
  const p = layer.transform.position
  const height = Math.min(box.height, Math.max(tallest, 0.5) * 1.05)
  // 物の上面の真ん中（腰上で机の天板だけ見える・背の高い木は人物の背丈まで、を入っている扱いにする）
  const rel = { x: p.x - eye.x, y: p.y + height - eye.y, z: p.z - eye.z }
  const depth = -(rel.x * back.x + rel.y * back.y + rel.z * back.z)
  if (depth <= 0.05) return false
  const u = rel.x * up.x + rel.y * up.y + rel.z * up.z
  const r = rel.x * right.x + rel.y * right.y + rel.z * right.z
  const sx = 0.5 + r / depth / (tanV * aspect) / 2
  const sy = 0.5 - u / depth / tanV / 2
  return sx >= 0.03 && sx <= 0.97 && sy >= 0.03 && sy <= 0.97
}

/** 2 つの範囲が重なるか（床の上、xz の円で見る） */
const isNear = (
  a: { x: number; z: number },
  b: { x: number; z: number },
  distance: number,
) => Math.hypot(a.x - b.x, a.z - b.z) < distance

export type StudioComposeResult = {
  scene: StudioScene
  /** 直した点（崩れの確認・ログ用） */
  notes: string[]
  /** 文章で言及された物（画面に入れる物）のレイヤー id */
  mentionedIds: string[]
}

/**
 * 設計図からシーンを作る
 * @param aspect 生成する画像の幅 / 高さ（カメラを合わせる）
 */
export const createSceneFromBlueprint = (props: {
  blueprint: StudioComposeBlueprint
  translate: (descriptor: MessageDescriptor) => string
  aspect: number
  /** 追加の素材の名前の言語（ja 以外は英語） */
  locale?: string
  /** 人物の番号 → ポーズ集から選んだポーズ（studio-compose-poses の resolveComposeLibraryPoses） */
  libraryPoses?: Record<number, StudioComposeLibraryPose>
}): StudioComposeResult => {
  const { blueprint, translate } = props
  const locale = props.locale ?? "ja"
  const aspect = clamp(props.aspect, 0.4, 2.5)
  const notes: string[] = []
  const preset =
    studioScenePresets.find(
      (item) => item.id === blueprint.template && item.id !== "empty",
    ) ?? null
  const isRoom = preset !== null && preset.id !== "park"
  const bounds = isRoom
    ? roomBounds
    : { minX: -4.5, maxX: 4.5, minZ: -4.5, maxZ: 3 }

  // 物（知らない id は落とす。番号は座る家具の参照に使うので付け直す）
  const objectLayers: (StudioObjectLayer | null)[] = []
  const inFrame = new Set<StudioObjectLayer>()
  for (const item of blueprint.objects ?? []) {
    const object = findStudioObject(item.id)
    if (object === null) {
      objectLayers.push(null)
      notes.push(`unknown object ${item.id}`)
      continue
    }
    const layer = createObjectLayer({
      name: toStudioObjectName(object, translate, locale),
      objectId: object.id,
      position: {
        x: round(clamp(item.x, bounds.minX, bounds.maxX)),
        y: round(clamp(item.y, 0, 2.5)),
        z: round(clamp(item.z, bounds.minZ, bounds.maxZ)),
      },
      rotationY: round(normalizeAngle(item.rotation ?? 0)),
      scale: round(clamp(item.scale || 1, 0.5, 2)),
      // 前からの家具の言葉は背景のプロンプトにまとめる。追加の素材（猫・傘など）はその名前を足す
      prompt: object.names ? object.tag : "",
    })
    // 壁・窓は部屋の壁に沿わせる（奥の壁・左の壁の近くなら、壁の位置にそろえる）
    if (isRoom && (item.id === "window" || item.id === "wall")) {
      const p = layer.transform.position
      if (p.z < -1.6) {
        layer.transform.position = { ...p, z: -2.2 }
        layer.transform.rotation = { x: 0, y: 0, z: 0 }
      } else if (p.x < -1.8) {
        layer.transform.position = { ...p, x: -2.6 }
        layer.transform.rotation = { x: 0, y: 90, z: 0 }
      }
    }
    objectLayers.push(layer)
    if (item.inFrame) inFrame.add(layer)
  }

  const camera = blueprint.camera ?? {
    angle: "eye",
    shot: "full",
    azimuth: 0,
    subject: -1,
  }
  const azimuth = round(normalizeAngle(camera.azimuth ?? 0))

  // 人物
  const seatUsers = new Map<StudioObjectLayer, number>()
  const seatFirstUser = new Map<StudioObjectLayer, string>()
  /** 背中をカメラに向けて座っている人 */
  const backSeated = new Set<string>()
  /** 床に座る・しゃがむ・寝ころぶ人（上下に短い） */
  const compactPeople = new Set<string>()
  const poseById = new Map<string, string>()
  const people: StudioPersonLayer[] = []
  ;(blueprint.people ?? []).slice(0, 5).forEach((item, index) => {
    let model: StudioDollCharacterId = isDollId(item.model)
      ? item.model
      : "doll"
    if (item.gender === "boy" && (model === "doll" || model === "doll-semi")) {
      model = "doll-male"
    }
    const gender = model === "doll-male" ? "boy" : (item.gender ?? "girl")
    const seat =
      Number.isInteger(item.sitOn) && item.sitOn >= 0
        ? (objectLayers[item.sitOn] ?? null)
        : null
    const isSeat = seat !== null && findStudioSeatSpec(seat.objectId) !== null
    let poseId = studioComposePoseNotes[item.pose] ? item.pose : "stand"
    // 「振り返る」が説明タグ・外見のタグにあるのに立つ・座るポーズなら、振り返るポーズにする（顔をカメラへ向ける処理が効く）
    if (
      (poseId === "stand" || poseId === "chair" || poseId === "walk") &&
      lookBackPattern.test(`${item.tags ?? ""} ${item.poseTags ?? ""}`)
    ) {
      notes.push(`person ${index + 1}: ${poseId} → look-back (tags)`)
      poseId = "look-back"
    }
    // 座る家具があるのに立ちポーズ・床のポーズなら座るポーズにする（寝ころぶはそのまま）。
    // 上半身のポーズ（振り返る・手を振るなど）は腕・上体をそのままにして脚だけ座らせる
    const isUpper = upperBodyPoses.has(poseId)
    if (
      isSeat &&
      !seatedPoses.has(poseId) &&
      !lyingPoses.has(poseId) &&
      !isUpper
    ) {
      notes.push(`person ${index + 1}: ${poseId} → chair (sitOn)`)
      poseId = "chair"
    }
    // 座るポーズなのに家具が無ければ、近くの座れる家具を探す（無ければ床に座る）
    let seatLayer = isSeat && !lyingPoses.has(poseId) ? seat : null
    if (!isSeat && seatedPoses.has(poseId)) {
      seatLayer =
        objectLayers.find(
          (layer) =>
            layer !== null &&
            findStudioSeatSpec(layer.objectId) !== null &&
            !seatUsers.has(layer) &&
            isNear(layer.transform.position, item, 1.2),
        ) ?? null
      if (seatLayer === null) {
        notes.push(`person ${index + 1}: no seat → knees`)
        poseId = poseId === "chin-rest" ? "side-sit" : "knees"
      }
    }
    let person = createPersonLayer({
      name: `${translate(msg`人物`)} ${index + 1}`,
      characterId: model,
      height: studioDollHeights[model],
      body: createStandardBody(),
      gender,
      position: {
        x: round(clamp(item.x, bounds.minX, bounds.maxX)),
        y: 0,
        z: round(clamp(item.z, bounds.minZ, bounds.maxZ)),
      },
      yaw: round(normalizeAngle(item.facing ?? 0)),
    })
    person = applyPosePreset(person, poseId)
    // ポーズ集のポーズ（説明タグに合うもの）。座る・寝るなどの形がプリセットと同じときだけ（座面・ベッドの合わせはそのまま効く）
    const libraryPose = props.libraryPoses?.[index]
    if (
      libraryPose !== undefined &&
      !(isUpper && seatLayer !== null) &&
      isComposeLibraryPoseFit(poseId, libraryPose)
    ) {
      person = applyStudioLibraryPose(person, libraryPose)
      notes.push(`person ${index + 1}: ${poseId} → library ${libraryPose.id}`)
      // 手や頭のほうが低くて足が床から浮くポーズは、人物を下げて足を着ける（空中の文章のときと座る・寝る・床のポーズは除く）
      if (
        !isComposePersonAirborne(blueprint, index) &&
        !libraryPose.isSeated &&
        !libraryPose.isLying &&
        !libraryPose.isFloor &&
        libraryPose.liftY === 0
      ) {
        const gap = measureStudioPoseGround(libraryPose.pose).gapMin
        if (gap > 0.005) {
          person.transform.position.y = round(-gap)
          notes.push(
            `person ${index + 1}: lowered ${round(gap)} to ground feet`,
          )
        }
      }
    }
    // 男性の人形は、言葉に男性と書いていなければ足す（女性向けのモデルだと女性になりやすい）
    const tags = (item.tags ?? "").slice(0, 300)
    const prompt =
      gender === "boy" && !/\b(boy|man|male|men)\b/i.test(tags)
        ? ["male", tags].filter((tag) => tag !== "").join(", ")
        : tags
    person = { ...person, prompt }
    const lift = clamp(item.lift ?? 0, 0, 2)
    // 浮かせる: ジャンプ・浮遊など。床のポーズは下に物（岩・箱など）があるときだけ（その上に座る）
    const hasSupport = objectLayers.some(
      (layer) =>
        layer !== null &&
        findStudioSeatSpec(layer.objectId) === null &&
        isNear(layer.transform.position, person.transform.position, 0.8),
    )
    if (
      lift > 0 &&
      (isComposePersonAirborne(blueprint, index) || hasSupport) &&
      !seatedPoses.has(poseId) &&
      seatLayer === null &&
      !lyingPoses.has(poseId) &&
      (!floorPoses.has(poseId) || hasSupport)
    ) {
      person.transform.position.y = round(
        Math.max(person.transform.position.y, Math.min(lift, 1.2)),
      )
    }
    // 座る家具の向き: 机・テーブルがあればそちらへ向け、背中を見せたい（カメラと反対を向く）なら机の反対側へ回す
    if (seatLayer !== null && !seatUsers.has(seatLayer)) {
      orientSeat({
        seat: seatLayer,
        objects: objectLayers,
        facing: item.facing ?? 0,
        azimuth,
        wantsBack: poseId === "look-back",
        notes,
      })
      if (poseId === "look-back") {
        // 座って振り返る: 顔がカメラに近づくよう、椅子ごと最大 60° ひねる
        const probe = findPersonPoints({
          ...person,
          transform: {
            ...person.transform,
            rotation: { ...person.transform.rotation, y: 0 },
          },
        })
        const headOffset =
          Math.atan2(probe.headForward.x, probe.headForward.z) / deg
        const desired = azimuth - headOffset - Math.sign(headOffset || 1) * 30
        const delta = clamp(
          normalizeAngle(desired - seatLayer.transform.rotation.y),
          -60,
          60,
        )
        seatLayer.transform.rotation = {
          x: 0,
          y: round(normalizeAngle(seatLayer.transform.rotation.y + delta)),
          z: 0,
        }
      }
    }

    if (lyingPoses.has(poseId)) {
      // 寝ころぶ: 横から見えるように体をカメラに対して横向きにする。ベッドの上ならベッドも合わせる
      const side = normalizeAngle((item.facing ?? 90) - azimuth) >= 0 ? 90 : -90
      const yaw = normalizeAngle(azimuth + side)
      const bed = seat?.objectId.startsWith("bed")
        ? seat
        : (objectLayers.find(
            (layer) =>
              layer?.objectId.startsWith("bed") &&
              isNear(layer.transform.position, item, 1.2),
          ) ?? null)
      person.transform.rotation.y = round(yaw)
      if (bed !== null) {
        // ベッドの長い向き（向き 0° で z）を体の向きにそろえる（寝ころぶポーズは体が前後に伸びる）
        bed.transform.rotation = { x: 0, y: round(yaw), z: 0 }
        person.transform.position = {
          x: bed.transform.position.x,
          y: round(0.5 * bed.transform.scale.y),
          z: bed.transform.position.z,
        }
        seatUsers.set(bed, (seatUsers.get(bed) ?? 0) + 1)
      } else if (seat !== null) {
        // ソファなどに寝る: 座面の高さに上げる
        person.transform.position = {
          x: seat.transform.position.x,
          y: round(
            (findStudioSeatSpec(seat.objectId)?.seatY ?? 0.45) *
              seat.transform.scale.y,
          ),
          z: seat.transform.position.z,
        }
      }
    } else if (seatLayer !== null) {
      const fit = fitSeatedPerson(person, seatLayer)
      if (fit !== null) {
        const upperPose = person.pose
        person = applySeatedFit(person, fit)
        // 脚の形を文章で指定していなければ、ももの外開きを上限まで丸める（がに股に座らせない）。
        // 脚を広げる指定なら、広げる
        if (seatedPoses.has(poseId)) {
          const legText = `${item.tags ?? ""} ${item.poseTags ?? ""} ${
            (blueprint.people ?? []).length === 1
              ? (blueprint.sceneJa ?? "")
              : ""
          }`
          if (hasLegSpreadWords(legText)) {
            person = widenSeatedLegs(person)
          } else if (!hasLegShapeWords(legText)) {
            person = limitSeatedLegSpread(person, gender)
            notes.push(`person ${index + 1}: seated legs limited`)
          }
        }
        if (isUpper) {
          // 上半身のポーズの腕に戻す（座らせると腕は膝の上に置かれる）
          const pose = { ...person.pose }
          for (const joint of [
            "rightUpperArm",
            "rightLowerArm",
            "leftUpperArm",
            "leftLowerArm",
          ] as const) {
            pose[joint] = upperPose[joint]
          }
          person = { ...person, pose }
        }
        // 同じ家具に 2 人目以降が座るときは、座面の横にずらす（ソファ・ベッド）
        const used = seatUsers.get(seatLayer) ?? 0
        const spec = findStudioSeatSpec(seatLayer.objectId) ?? undefined
        if (used > 0 && spec !== undefined && spec.halfX >= 0.45) {
          const offset =
            (used % 2 === 1 ? 1 : -1) * Math.min(0.45, spec.halfX * 0.55)
          const rad = seatLayer.transform.rotation.y * deg
          person.transform.position = {
            ...person.transform.position,
            x: round(person.transform.position.x + offset * Math.cos(rad)),
            z: round(person.transform.position.z - offset * Math.sin(rad)),
          }
          // 1 人目を反対側へ
          const first = people.find(
            (other) => other.id === seatFirstUser.get(seatLayer),
          )
          if (first && used === 1) {
            first.transform.position = {
              ...first.transform.position,
              x: round(first.transform.position.x - offset * Math.cos(rad)),
              z: round(first.transform.position.z + offset * Math.sin(rad)),
            }
          }
        } else if (used === 0) {
          seatFirstUser.set(seatLayer, person.id)
        }
        seatUsers.set(seatLayer, used + 1)
        if (Math.cos((person.transform.rotation.y - azimuth) * deg) < -0.3) {
          backSeated.add(person.id)
        }
      }
    }

    if (poseId === "look-back" && seatLayer === null) {
      // 振り返る: 顔がカメラを向くように体の向きを決める（体は背中をカメラへ、顔はカメラの少し横）
      const probe = findPersonPoints({
        ...person,
        transform: {
          ...person.transform,
          rotation: { ...person.transform.rotation, y: 0 },
        },
      })
      const headOffset =
        Math.atan2(probe.headForward.x, probe.headForward.z) / deg
      person.transform.rotation.y = round(
        normalizeAngle(azimuth - headOffset - Math.sign(headOffset || 1) * 30),
      )
    }
    if (floorPoses.has(poseId)) compactPeople.add(person.id)
    poseById.set(person.id, poseId)
    people.push(person)
  })
  // 座っていない人どうしが重なっていたら、横に離す
  for (let i = 0; i < people.length; i++) {
    for (let j = i + 1; j < people.length; j++) {
      const a = people[i].transform.position
      const b = people[j].transform.position
      const gap = Math.hypot(a.x - b.x, a.z - b.z)
      if (gap < 0.5) {
        const push = (0.55 - gap) / 2 + 0.01
        const rad = azimuth * deg
        people[i].transform.position = {
          ...a,
          x: round(a.x - push * Math.cos(rad)),
          z: round(a.z + push * Math.sin(rad)),
        }
        people[j].transform.position = {
          ...b,
          x: round(b.x + push * Math.cos(rad)),
          z: round(b.z - push * Math.sin(rad)),
        }
        notes.push(`people ${i + 1}/${j + 1} overlapped`)
      }
    }
  }

  // 向き合う 2 人（設計図の向きが互いの方を向いている）: 体を相手の方へ向ける。正面を向いたまま（同じベンチに並んで座る人など）だと向き合って見えない。
  // 相手の方向から 50° 以内で、カメラに近い側へ（顔が見えるように）
  const blueprintPeople = (blueprint.people ?? []).slice(0, 5)
  for (let i = 0; i < people.length; i++) {
    for (let j = i + 1; j < people.length; j++) {
      const a = people[i]
      const b = people[j]
      const distance = Math.hypot(
        a.transform.position.x - b.transform.position.x,
        a.transform.position.z - b.transform.position.z,
      )
      if (distance > 2.2) continue
      const dirAB =
        Math.atan2(
          b.transform.position.x - a.transform.position.x,
          b.transform.position.z - a.transform.position.z,
        ) / deg
      const dirBA = normalizeAngle(dirAB + 180)
      const wantA = blueprintPeople[i]?.facing ?? 0
      const wantB = blueprintPeople[j]?.facing ?? 0
      if (
        Math.abs(normalizeAngle(wantA - dirAB)) > 70 ||
        Math.abs(normalizeAngle(wantB - dirBA)) > 70
      ) {
        continue
      }
      for (const [person, target] of [
        [a, dirAB],
        [b, dirBA],
      ] as const) {
        const pose = poseById.get(person.id) ?? "stand"
        if (
          lyingPoses.has(pose) ||
          floorPoses.has(pose) ||
          pose === "look-back"
        )
          continue
        const current = person.transform.rotation.y
        if (Math.abs(normalizeAngle(target - current)) <= 50) continue
        const candidates = [target - 50, target + 50].map(normalizeAngle)
        const best = candidates.sort(
          (p, q) =>
            Math.abs(normalizeAngle(p - azimuth)) -
            Math.abs(normalizeAngle(q - azimuth)),
        )[0]
        person.transform.rotation = {
          ...person.transform.rotation,
          y: round(best),
        }
        notes.push(`${person.name}: turned toward the partner`)
      }
    }
  }

  // 言及された小さな物（猫・傘・こたつの上のみかんなど）が人物から遠いときは、人物の近くへ寄せる（遠い物のために画角を広げすぎない）
  if (people.length > 0 && inFrame.size > 0) {
    const subjectIndex =
      Number.isInteger(camera.subject) &&
      camera.subject >= 0 &&
      camera.subject < people.length
        ? camera.subject
        : -1
    const targets = subjectIndex === -1 ? people : [people[subjectIndex]]
    // 人物から物までの許す距離（縦長の画面ほど横が狭いので短く）
    const reach =
      (camera.shot === "face" || camera.shot === "waist"
        ? 1.0
        : camera.shot === "knee"
          ? 1.3
          : 1.5) * clamp(aspect / 0.8, 0.7, 1.2)
    for (const layer of inFrame) {
      if (!isPullableObject(layer, objectLayers, seatUsers, people)) continue
      const position = layer.transform.position
      let nearest = targets[0]
      let nearestDistance = Number.POSITIVE_INFINITY
      for (const person of targets) {
        const distance = Math.hypot(
          position.x - person.transform.position.x,
          position.z - person.transform.position.z,
        )
        if (distance < nearestDistance) {
          nearest = person
          nearestDistance = distance
        }
      }
      const box = findObjectBox(layer)
      const limit = reach + Math.max(box.halfX, box.halfZ)
      if (nearestDistance <= limit) continue
      const origin = nearest.transform.position
      const ratio = limit / nearestDistance
      layer.transform.position = {
        ...position,
        x: round(
          clamp(
            origin.x + (position.x - origin.x) * ratio,
            bounds.minX,
            bounds.maxX,
          ),
        ),
        z: round(
          clamp(
            origin.z + (position.z - origin.z) * ratio,
            bounds.minZ,
            bounds.maxZ,
          ),
        ),
      }
      notes.push(`${layer.objectId} pulled toward the person`)
    }
  }

  // シーン（テンプレートの壁・床・家具。置いた物や人物の近くの家具は外す）
  let scene: StudioScene
  const tags = [preset?.prompt ?? "", blueprint.sceneTags ?? ""]
    .flatMap((text) => text.split(/[,，、\n]/))
    .map((tag) => tag.trim())
    .filter((tag) => tag !== "")
  const uniqueTags = Array.from(
    new Map(tags.map((tag) => [tag.toLowerCase(), tag])).values(),
  ).slice(0, 24)
  if (preset !== null) {
    const base = createSceneFromPreset(preset, translate)
    const placed = objectLayers.filter(
      (layer): layer is StudioObjectLayer => layer !== null,
    )
    const keep = base.layers.filter((layer) => {
      if (layer.kind === "person") return false
      if (layer.kind !== "object") return true
      const id = layer.objectId
      // 壁・窓・カーテンは残す（置いた窓と同じ位置なら外す）
      const isShell = id === "wall" || id === "window"
      const position = layer.transform.position
      if (isShell) {
        return !placed.some(
          (other) =>
            (other.objectId === "wall" || other.objectId === "window") &&
            isNear(other.transform.position, position, 0.9),
        )
      }
      const near =
        placed.some((other) =>
          isNear(other.transform.position, position, 0.85),
        ) ||
        people.some((person) =>
          isNear(person.transform.position, position, 0.75),
        )
      return !near
    })
    scene = {
      ...base,
      layers: keep,
      selectedId: null,
    }
    const background = scene.layers.find((layer) => layer.kind === "background")
    if (background) background.prompt = uniqueTags.join(", ")
    for (const layer of placed) scene = addLayer(scene, layer)
  } else {
    scene = {
      version: 1,
      layers: [],
      selectedId: null,
      camera: createDefaultCamera(),
      grid: createDefaultGrid(),
      floorColor: "#3a4152",
      presetId: null,
    }
    scene = addLayer(
      scene,
      createBackgroundLayer({
        name: translate(msg`背景`),
        prompt: uniqueTags.join(", "),
      }),
    )
    for (const layer of objectLayers) {
      if (layer !== null) scene = addLayer(scene, layer)
    }
  }
  for (const person of people) scene = addLayer(scene, person)

  // カメラ
  const subject =
    Number.isInteger(camera.subject) &&
    camera.subject >= 0 &&
    camera.subject < people.length
      ? camera.subject
      : -1
  let shot: StudioComposeShot =
    shotKeypoints[camera.shot] !== undefined ? camera.shot : "full"
  // 背中をカメラに向けて座る人の腰から上は、椅子の背もたれで隠れるので膝上にする
  const main = people[subject === -1 ? 0 : subject]
  if (shot === "waist" && main !== undefined && backSeated.has(main.id)) {
    shot = "knee"
    notes.push("waist → knee (back to the camera on a seat)")
  }
  // 床に座る・しゃがむ・寝ころぶ人は脚を畳んでいて上下に短いので、腰上・膝上でも全身を映す
  if (
    (shot === "waist" || shot === "knee") &&
    main !== undefined &&
    compactPeople.has(main.id)
  ) {
    shot = "full"
    notes.push("waist/knee → full (floor pose)")
  }
  const elevation = angleElevation[camera.angle] ?? angleElevation.eye
  const tallest = people.reduce(
    (max, person) => Math.max(max, person.height),
    0,
  )
  // 言及された物（壁・窓は部屋の飾りなので除く）。画面の外に出ないように画角を広げる
  const mentioned = [...inFrame].filter(
    (layer) => layer.objectId !== "wall" && layer.objectId !== "window",
  )

  /** そのショットのカメラ（人物 + 言及された物がすべて入る距離。物が遠すぎて人物が小さくなるときは 2.4 倍まで） */
  const buildCamera = (current: StudioComposeShot): StudioCamera => {
    const framed =
      current === "full" || subject === -1 ? people : [people[subject]]
    const points: StudioVector[] = []
    for (const person of framed) {
      const body = findPersonPoints(person)
      const indexes = shotKeypoints[current]
      const keypoints =
        indexes === null
          ? body.keypoints
          : indexes.map((index) => body.keypoints[index])
      // 上げた手（手首が腰より上）は腰上・膝上でも入れる
      const hipY = (body.keypoints[8].y + body.keypoints[11].y) / 2
      const raised =
        indexes === null
          ? []
          : [body.keypoints[4], body.keypoints[7]].filter(
              (point) => point.y > hipY,
            )
      // 棒の骨格は人形より頭が低め（座る・床のポーズで 1 割ほど）。頭の上は多めに空ける
      const isChibi = person.characterId === "doll-chibi"
      const headroom = {
        ...body.headTop,
        y:
          body.headTop.y +
          (isChibi ? person.height * 0.06 : body.headRadius * 1.2),
      }
      points.push(...keypoints, ...raised, body.headTop, headroom)
      if (current === "full") points.push(...body.toes)
      if (current === "face") {
        // ちびの人形は頭が大きい（身長の 4 割ほど）ので、頭のてっぺんから下へ測る
        const c = body.headCenter
        const top = isChibi
          ? body.headTop.y + person.height * 0.04
          : c.y + body.headRadius * 1.9
        const chin = isChibi
          ? body.headTop.y - person.height * 0.5
          : c.y - body.headRadius * 2
        points.push({ x: c.x, y: top, z: c.z }, { x: c.x, y: chin, z: c.z })
      }
    }
    const fov = toFov(shotFocalLength[current])
    const margin = current === "face" ? 1.05 : 1.1
    const peopleFit = fitStudioCameraToPoints({
      points,
      azimuth,
      elevation,
      fov,
      aspect,
      margin,
    })
    // 一緒に映す物。高さは人物の背丈まで（木などで人物が小さくなりすぎないように）。腰上は物の上の面だけ（机の上・こたつ・抱えた猫が入る。床まで引かない）
    for (const layer of mentioned) {
      const p = layer.transform.position
      const box = findObjectBox(layer)
      const height = Math.min(box.height, tallest * 1.05)
      const bottom = current === "waist" ? p.y + height : p.y
      for (const dx of [-box.halfX, box.halfX]) {
        for (const dz of [-box.halfZ, box.halfZ]) {
          points.push({ x: p.x + dx, y: bottom, z: p.z + dz })
          points.push({ x: p.x + dx, y: p.y + height, z: p.z + dz })
        }
      }
    }
    const allFit = fitStudioCameraToPoints({
      points,
      azimuth,
      elevation,
      fov,
      aspect,
      margin,
    })
    const fitting =
      allFit.distance > peopleFit.distance * 2.4
        ? {
            target: {
              x: round((peopleFit.target.x + allFit.target.x) / 2),
              y: round((peopleFit.target.y + allFit.target.y) / 2),
              z: round((peopleFit.target.z + allFit.target.z) / 2),
            },
            distance: round(peopleFit.distance * 2.4),
          }
        : allFit
    return {
      azimuth,
      elevation,
      distance: fitting.distance,
      fov,
      roll: 0,
      target: fitting.target,
    }
  }

  // 言及された物が画面に入らないショットは、1 段広げる（顔 → 腰上 → 膝上 → 全身）
  const shotOrder: StudioComposeShot[] = ["face", "waist", "knee", "full"]
  let nextCamera = buildCamera(shot)
  for (
    let index = shotOrder.indexOf(shot) + 1;
    index < shotOrder.length &&
    !mentioned.every((layer) =>
      isStudioObjectInFrame(nextCamera, aspect, layer, tallest),
    );
    index++
  ) {
    notes.push(`${shot} → ${shotOrder[index]} (mentioned object out of frame)`)
    shot = shotOrder[index]
    nextCamera = buildCamera(shot)
  }
  // それでも入らない物（画角を広げる上限に当たった）は、人物のほうへ 3 割ずつ寄せて撮り直す
  for (let attempt = 0; attempt < 3; attempt++) {
    const outside = mentioned.filter(
      (layer) => !isStudioObjectInFrame(nextCamera, aspect, layer, tallest),
    )
    let moved = false
    for (const layer of outside) {
      if (!isPullableObject(layer, objectLayers, seatUsers, people)) continue
      const position = layer.transform.position
      let nearest = people[0]
      let nearestDistance = Number.POSITIVE_INFINITY
      for (const person of people) {
        const distance = Math.hypot(
          position.x - person.transform.position.x,
          position.z - person.transform.position.z,
        )
        if (distance < nearestDistance) {
          nearest = person
          nearestDistance = distance
        }
      }
      const box = findObjectBox(layer)
      const floor = 0.7 + Math.max(box.halfX, box.halfZ) * 0.5
      if (nearestDistance <= floor) continue
      const target = Math.max(floor, nearestDistance * 0.7)
      const ratio = target / nearestDistance
      const origin = nearest.transform.position
      layer.transform.position = {
        ...position,
        x: round(origin.x + (position.x - origin.x) * ratio),
        z: round(origin.z + (position.z - origin.z) * ratio),
      }
      notes.push(`${layer.objectId} pulled closer (out of frame)`)
      moved = true
    }
    if (!moved) break
    nextCamera = buildCamera(shot)
  }
  return {
    scene: {
      ...scene,
      camera: nextCamera,
      // 選んだ状態にすると移動の矢印が人物に重なるので、何も選ばない
      selectedId: null,
      sceneText: (blueprint.sceneJa ?? "").slice(0, 200),
      presetId: preset?.id ?? null,
    },
    notes,
    mentionedIds: mentioned.map((layer) => layer.id),
  }
}
