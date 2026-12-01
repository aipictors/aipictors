import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Skeleton,
  SkinnedMesh,
  SphereGeometry,
  Uint16BufferAttribute,
  Vector3,
} from "three"
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js"
import {
  createStandardBody,
  normalizeBody,
  normalizeHair,
  type StudioBodyShape,
  type StudioDollDimensions,
  type StudioHair,
  type StudioHairTuft,
  type StudioPoint,
  toDollDimensions,
  toHairStyleShape,
  toShellPoint,
  toTuftPoints,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import {
  isExpressionMorph,
  type StudioFaceRig,
} from "~/routes/($lang).generation_.studio/utils/studio-expression"
import type { StudioVrmBoneName } from "~/routes/($lang).generation_.studio/utils/studio-vrm-pose"

/**
 * デッサン人形（なめらかな一体の体）。
 *
 * 形は Tripo で作った人形を scripts/studio/tripo-doll-prep.py・tripo-doll-build.py（Blender）で
 * 整えた GLB（assets.aipictors.com）。前の自作の人形（doll-sdf.py・doll-build.py）も同じ形式で読める。
 * ボーンは VRM 1.0 と同じ名前（指も）で、T ポーズで回転 0・軸は世界の軸（+Z が正面、人物の左が +X）。
 *
 * 体型は 2 つで作る:
 * - モーフ（GLB の shape key）: 胸・女性寄り・男性寄り・筋肉・肉づき・幼さ
 * - ボーンごとの伸び縮み: toDollDimensions の長さ・幅に合わせて、各ボーンの範囲の点を
 *   動かし・伸ばす（身長・頭・首・肩幅・ウエスト・腰・腕脚の長さ太さ）。GLB の骨の位置を
 *   標準の体型とみなし、標準からの差だけ動かす（GLB ごとの体の比率はそのまま残る）
 * どちらも T ポーズの形に焼きこんでから（CPU で一度だけ）、新しいボーンでスキンする。
 * 体型・髪を変えたら作り直す（7 千点なので一瞬）
 */

export type StudioDoll = {
  root: Group
  bones: Record<StudioVrmBoneName, Object3D>
  /** 名前 → ボーン（指・肩・つま先も） */
  allBones: Map<string, Bone>
  /** 指のボーンの T ポーズでの向き（次の関節へ） */
  fingerDirections: Map<string, Vector3>
  /** つま先（骨格の足先に使う） */
  leftToes: Object3D
  rightToes: Object3D
  /** 頭の半径（髪の座標 → m） */
  headRadius: number
  /** 頭の真ん中（頭のボーンから見た位置）。髪はここを原点に付ける */
  hairOrigin: Object3D
  /** 体の形（床に着けるときに使う。髪は入れない） */
  bodyMeshes: Mesh[]
  materials: Material[]
  /**
   * ガイドライン（体の表面に沿った薄い紫の線。編集の目安で、生成の画像には描かない）。
   * モデルとは別の物なので、エンジンが生成用に描くときは隠す
   */
  guides: LineSegments
  /** ガイドラインを今のポーズに合わせる（見えているときだけ呼ぶ） */
  updateGuides: () => void
  /**
   * 表情のモーフの重み（名前 → 0〜1。無い名前は 0）と、目・舌の骨の動き（骨の無い人形では無視）
   */
  setExpression: (weights: Map<string, number>, rig?: StudioFaceRig) => void
  dispose: () => void
}

/** 標準の女性の人形（studio-doll-v3-female）の頭の大きさ（GLB の studioHeadSize） */
const standardHeadSize = 0.1094

/** GLB から取り出した元の形（体型ごとに作り直すときの元） */
export type StudioDollTemplate = {
  positions: Float32Array
  index: ArrayLike<number> | null
  /** 点ごとの 4 つのボーン（names の番号）と重み */
  skinIndex: ArrayLike<number>
  skinWeight: ArrayLike<number>
  /** モーフの名前 → 点の動き */
  morphs: Map<string, Float32Array>
  /** GLB の形にもう入っている胸の大きさ（胸のモーフは体型の胸との差で掛ける） */
  bustOffset: number
  /** 頭の大きさ（額より上の前後の半径、m。頭身の違う人形で髪を頭に合わせる） */
  headSize: number
  /** ボーンの名前・親・T ポーズの位置（足元が原点） */
  names: string[]
  parents: (number | null)[]
  rest: Vector3[]
  /** 点のつながり（法線をならすのに使う）。neighbors[offsets[i]..offsets[i+1]] */
  offsets: Uint32Array
  neighbors: Uint32Array
  /** ガイドラインの線分の端（2 点の間の位置: a・b の点の番号と割合 t）。2 つで 1 本 */
  guide: { a: Uint32Array; b: Uint32Array; t: Float32Array }
  /** 点の色（顔の v3 の人形: 白目・瞳・まつ毛・口の中・舌。肌も肌の色）。無ければ null */
  colors: Float32Array | null
}

/**
 * ガイドラインを作る: 体の面を平面で切った線（頭と体の中心線・目の高さ・首・胸・腰・骨盤・
 * 肩・肘・手首・脚の付け根・膝・足首）。端を「三角形の辺の 2 点の間」で持つので、ポーズ・体型を
 * 変えても面に乗ったまま動く
 */
const toGuideSegments = (
  positions: Float32Array,
  index: ArrayLike<number>,
  names: string[],
  rest: Vector3[],
) => {
  const at = (name: string) => {
    const i = names.indexOf(name)
    return i < 0 ? null : rest[i]
  }
  type Cut = {
    origin: Vector3
    normal: Vector3
    /** 線を残す範囲（三角形の真ん中で判定） */
    keep: (p: Vector3) => boolean
  }
  const cuts: Cut[] = []
  const nearSegment = (
    a: Vector3,
    b: Vector3,
    radius: number,
    extend = 0.3,
  ) => {
    const ab = b.clone().sub(a)
    const length2 = ab.lengthSq()
    return (p: Vector3) => {
      const t = p.clone().sub(a).dot(ab) / length2
      if (t < -extend || t > 1 + extend) return false
      return (
        p.distanceTo(
          a.clone().addScaledVector(ab, Math.min(1, Math.max(0, t))),
        ) < radius
      )
    }
  }
  const head = at("head")
  const headTop = at("headTop")
  const neck = at("neck")
  const hips = at("hips")
  const spine = at("spine")
  const upperChest = at("upperChest") ?? at("chest")
  if (head && headTop && neck) {
    const height = headTop.y - head.y
    // 頭・顔の中心線、目の高さ
    cuts.push({
      origin: head,
      normal: new Vector3(1, 0, 0),
      keep: (p) => p.y > head.y - height * 0.25,
    })
    const eye = head.clone().setY(head.y + height * 0.37)
    cuts.push({
      origin: eye,
      normal: new Vector3(0, 1, 0),
      keep: (p) => p.distanceTo(eye) < height * 0.75,
    })
    // 首の付け根
    const base = neck.clone().lerp(head, 0.15)
    cuts.push({
      origin: base,
      normal: head.clone().sub(neck).normalize(),
      keep: (p) => p.distanceTo(base) < height * 0.45,
    })
  }
  if (hips && neck && spine && upperChest) {
    const torsoX = Math.abs((at("leftUpperArm") ?? new Vector3(0.15)).x) * 0.95
    // 体の中心線（前と後ろ）
    cuts.push({
      origin: hips,
      normal: new Vector3(1, 0, 0),
      keep: (p) => p.y > hips.y - 0.08 && p.y < neck.y,
    })
    // 胸・腰・骨盤の横線
    for (const [point, y] of [
      [upperChest, upperChest.y],
      [spine, spine.y + (upperChest.y - spine.y) * 0.1],
      [hips, hips.y],
    ] as const) {
      cuts.push({
        origin: point.clone().setY(y),
        normal: new Vector3(0, 1, 0),
        keep: (p) => Math.abs(p.x) < torsoX && Math.abs(p.z) < 0.25,
      })
    }
  }
  // 手足の関節（肩・肘・手首・脚の付け根・膝・足首）
  for (const side of ["left", "right"]) {
    for (const [joint, parent, child, radius] of [
      ["UpperArm", "Shoulder", "LowerArm", 0.075],
      ["LowerArm", "UpperArm", "Hand", 0.06],
      ["Hand", "LowerArm", "MiddleProximal", 0.045],
      ["UpperLeg", "hips", "LowerLeg", 0.13],
      ["LowerLeg", "UpperLeg", "Foot", 0.08],
      ["Foot", "LowerLeg", "Toes", 0.07],
    ] as const) {
      const j = at(`${side}${joint}`)
      const c = at(`${side}${child}`)
      const pa = parent === "hips" ? hips : at(`${side}${parent}`)
      if (!j || !c || !pa) continue
      const normal =
        joint === "Foot"
          ? j
              .clone()
              .sub(at(`${side}LowerLeg`) ?? pa)
              .normalize()
          : c.clone().sub(j).normalize()
      const keepLimb = nearSegment(
        j.clone().lerp(pa, 0.5),
        j.clone().lerp(c, 0.5),
        radius,
        0,
      )
      cuts.push({
        origin: j,
        normal,
        keep: (p) =>
          keepLimb(p) && (joint !== "UpperLeg" || Math.abs(p.x) > 0.01),
      })
    }
  }
  const a: number[] = []
  const b: number[] = []
  const t: number[] = []
  const p = [new Vector3(), new Vector3(), new Vector3()]
  const center = new Vector3()
  const d = [0, 0, 0]
  for (const cut of cuts) {
    for (let k = 0; k < index.length; k += 3) {
      const ids = [index[k], index[k + 1], index[k + 2]]
      for (let m = 0; m < 3; m += 1) {
        p[m].fromArray(positions, ids[m] * 3)
        d[m] = p[m].clone().sub(cut.origin).dot(cut.normal)
      }
      const above = d.filter((v) => v > 0).length
      if (above === 0 || above === 3) continue
      center
        .copy(p[0])
        .add(p[1])
        .add(p[2])
        .multiplyScalar(1 / 3)
      if (!cut.keep(center)) continue
      for (let m = 0; m < 3; m += 1) {
        const n = (m + 1) % 3
        if (d[m] > 0 === d[n] > 0) continue
        a.push(ids[m])
        b.push(ids[n])
        t.push(d[m] / (d[m] - d[n]))
      }
    }
  }
  return {
    a: Uint32Array.from(a),
    b: Uint32Array.from(b),
    t: Float32Array.from(t),
  }
}

/** 三角形から点のつながりを作る */
const toNeighbors = (count: number, index: ArrayLike<number>) => {
  const sets = Array.from({ length: count }, () => new Set<number>())
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i]
    const b = index[i + 1]
    const c = index[i + 2]
    sets[a].add(b).add(c)
    sets[b].add(a).add(c)
    sets[c].add(a).add(b)
  }
  const offsets = new Uint32Array(count + 1)
  for (let i = 0; i < count; i += 1) offsets[i + 1] = offsets[i] + sets[i].size
  const neighbors = new Uint32Array(offsets[count])
  sets.forEach((set, i) => neighbors.set([...set], offsets[i]))
  return { offsets, neighbors }
}

const bodyColor = "#d6cfe0"
const hairColor = "#5a4636"
const guideColor = "#a78bfa"

/** GLB を読んで、形・重み・モーフ・ボーンを取り出す */
export const toStudioDollTemplate = (gltf: GLTF): StudioDollTemplate => {
  gltf.scene.updateMatrixWorld(true)
  let mesh: SkinnedMesh | null = null
  gltf.scene.traverse((child) => {
    if (mesh === null && child instanceof SkinnedMesh) mesh = child
  })
  if (mesh === null) throw new Error("no skinned mesh")
  const skinned: SkinnedMesh = mesh
  const geometry = skinned.geometry
  const meshInverse = skinned.matrixWorld.clone().invert()
  const position = geometry.attributes.position
  const positions = new Float32Array(position.count * 3)
  const point = new Vector3()
  for (let i = 0; i < position.count; i += 1) {
    point.fromBufferAttribute(position, i)
    positions.set([point.x, point.y, point.z], i * 3)
  }
  // ボーン: スキンの骨（重みの番号）を先に、その他（指先など）を後に
  const nodes: Object3D[] = [...skinned.skeleton.bones]
  gltf.scene.traverse((child) => {
    if (child instanceof Bone && !nodes.includes(child)) nodes.push(child)
  })
  const names = nodes.map((node) => node.name)
  const rest = nodes.map((node, i) => {
    const inverse = skinned.skeleton.boneInverses[i]
    if (inverse !== undefined) {
      // 骨の T ポーズの位置（メッシュの座標）= bindMatrix⁻¹ × boneInverse⁻¹
      const world = inverse.clone().invert()
      return new Vector3()
        .setFromMatrixPosition(world)
        .applyMatrix4(skinned.bindMatrixInverse)
    }
    return node.getWorldPosition(new Vector3()).applyMatrix4(meshInverse)
  })
  const parents = nodes.map((node) => {
    const index = nodes.indexOf(node.parent as Object3D)
    return index < 0 ? null : index
  })
  const morphs = new Map<string, Float32Array>()
  const dictionary = skinned.morphTargetDictionary ?? {}
  const targets = geometry.morphAttributes.position ?? []
  for (const [name, index] of Object.entries(dictionary)) {
    const target = targets[index]
    if (target === undefined) continue
    const delta = new Float32Array(target.count * 3)
    for (let i = 0; i < target.count; i += 1) {
      delta[i * 3] = target.getX(i)
      delta[i * 3 + 1] = target.getY(i)
      delta[i * 3 + 2] = target.getZ(i)
    }
    if (!geometry.morphTargetsRelative) {
      for (let i = 0; i < delta.length; i += 1) delta[i] -= positions[i]
    }
    morphs.set(name, delta)
  }
  const bustOffset = Number(skinned.userData.studioBustOffset ?? 0)
  const headSize = Number(skinned.userData.studioHeadSize ?? standardHeadSize)
  const index = geometry.index ? geometry.index.array : null
  const triangles = index ?? Array.from({ length: position.count }, (_, i) => i)
  const { offsets, neighbors } = toNeighbors(position.count, triangles)
  const colorAttribute = geometry.attributes.color
  let colors: Float32Array | null = null
  let guideTriangles: ArrayLike<number> = triangles
  if (colorAttribute !== undefined) {
    const read = new Float32Array(position.count * 3)
    colors = read
    for (let i = 0; i < position.count; i += 1) {
      read.set(
        [
          colorAttribute.getX(i),
          colorAttribute.getY(i),
          colorAttribute.getZ(i),
        ],
        i * 3,
      )
    }
    // ガイドラインは肌だけに引く（眼球・口の中・舌・眉は除く）。肌の色 = 最初の点（体）の色
    const isSkin = (i: number) =>
      Math.abs(read[i * 3] - read[0]) < 0.01 &&
      Math.abs(read[i * 3 + 2] - read[2]) < 0.01
    const kept: number[] = []
    for (let k = 0; k + 2 < triangles.length; k += 3) {
      const a = triangles[k]
      const b = triangles[k + 1]
      const c = triangles[k + 2]
      if (isSkin(a) && isSkin(b) && isSkin(c)) kept.push(a, b, c)
    }
    guideTriangles = kept
  }
  return {
    guide: toGuideSegments(positions, guideTriangles, names, rest),
    colors,
    offsets,
    neighbors,
    positions,
    index,
    skinIndex: geometry.attributes.skinIndex.array,
    skinWeight: geometry.attributes.skinWeight.array,
    morphs,
    bustOffset: Number.isFinite(bustOffset) ? bustOffset : 0,
    headSize:
      Number.isFinite(headSize) && headSize > 0 ? headSize : standardHeadSize,
    names,
    parents,
    rest,
  }
}

/** 法線を隣の点とならす（間引いた面の小さなでこぼこを、光で目立たせない） */
const smoothNormals = (
  geometry: BufferGeometry,
  template: StudioDollTemplate,
  iterations: number,
) => {
  const normal = geometry.attributes.normal as BufferAttribute
  let current = Float32Array.from(normal.array as ArrayLike<number>)
  const count = current.length / 3
  for (let step = 0; step < iterations; step += 1) {
    const next = new Float32Array(current.length)
    for (let i = 0; i < count; i += 1) {
      let x = current[i * 3] * 2
      let y = current[i * 3 + 1] * 2
      let z = current[i * 3 + 2] * 2
      for (let k = template.offsets[i]; k < template.offsets[i + 1]; k += 1) {
        const j = template.neighbors[k]
        x += current[j * 3]
        y += current[j * 3 + 1]
        z += current[j * 3 + 2]
      }
      const length = Math.hypot(x, y, z) || 1
      next[i * 3] = x / length
      next[i * 3 + 1] = y / length
      next[i * 3 + 2] = z / length
    }
    current = next
  }
  normal.array.set(current)
  normal.needsUpdate = true
}

const sideNames = (s: 1 | -1) => (s === 1 ? "left" : "right")

/**
 * 体型に合わせた、主なボーンの T ポーズの位置と伸び（各ボーンの範囲の点を、元の位置から
 * 新しい位置へ動かし、軸ごとに伸ばす）
 */
const toBoneTargets = (d: StudioDollDimensions) => {
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
  const heads = new Map<string, Vector3>()
  heads.set("hips", v(0, d.hipsY, 0))
  heads.set("spine", v(0, d.spineY, 0))
  heads.set("chest", v(0, d.chestY, 0))
  heads.set("upperChest", v(0, d.chestY + d.chestHeight * 0.53, 0))
  heads.set("neck", v(0, d.neckY, 0))
  heads.set("head", v(0, d.headY, 0))
  for (const s of [1, -1] as const) {
    const side = sideNames(s)
    const x0 = s * d.shoulderHalfWidth
    heads.set(`${side}Shoulder`, v(s * d.neckRadius * 0.67, d.shoulderY, 0))
    heads.set(`${side}UpperArm`, v(x0, d.shoulderY, 0))
    heads.set(`${side}LowerArm`, v(x0 + s * d.upperArm, d.shoulderY, 0))
    heads.set(
      `${side}Hand`,
      v(x0 + s * (d.upperArm + d.lowerArm), d.shoulderY, 0),
    )
    const lx = s * d.legHalfSpacing
    heads.set(`${side}UpperLeg`, v(lx, d.legY, 0))
    heads.set(`${side}LowerLeg`, v(lx, d.legY - d.upperLeg, 0))
    heads.set(`${side}Foot`, v(lx, d.ankleHeight, 0))
    heads.set(`${side}Toes`, v(lx, d.ankleHeight * 0.35, d.footLength * 0.72))
  }
  const depth = d.chestHalfDepth
  const scales = new Map<string, Vector3>()
  scales.set("hips", v(d.hipHalfWidth, d.pelvisHeight, depth))
  scales.set("spine", v(d.waistHalfWidth, d.waistHeight, depth))
  scales.set("chest", v(d.chestHalfWidth, d.chestHeight, depth))
  scales.set(
    "upperChest",
    v((d.chestHalfWidth + d.shoulderHalfWidth) / 2, d.chestHeight, depth),
  )
  scales.set("neck", v(d.neckRadius, d.neckLength, d.neckRadius))
  scales.set("head", v(d.headRadius, d.headRadius, d.headRadius))
  for (const s of [1, -1] as const) {
    const side = sideNames(s)
    // 肩の丸みは腕の太さに少しだけ合わせる（そのままだと肩パッドのように張る）
    const plain = 0.026 * (d.footLength / 0.15)
    const shoulderThickness = plain + (d.upperArmRadius - plain) * 0.35
    scales.set(
      `${side}Shoulder`,
      v(
        d.shoulderHalfWidth - d.neckRadius * 0.67,
        shoulderThickness,
        shoulderThickness,
      ),
    )
    scales.set(
      `${side}UpperArm`,
      v(d.upperArm, d.upperArmRadius, d.upperArmRadius),
    )
    scales.set(
      `${side}LowerArm`,
      v(d.lowerArm, d.lowerArmRadius, d.lowerArmRadius),
    )
    scales.set(`${side}Hand`, v(d.hand, d.hand, d.hand))
    scales.set(
      `${side}UpperLeg`,
      v(d.upperLegRadius, d.upperLeg, d.upperLegRadius),
    )
    scales.set(
      `${side}LowerLeg`,
      v(d.lowerLegRadius, d.lowerLeg, d.lowerLegRadius),
    )
    scales.set(`${side}Foot`, v(d.footLength, d.ankleHeight, d.footLength))
    scales.set(`${side}Toes`, v(d.footLength, d.ankleHeight, d.footLength))
  }
  return { heads, scales }
}

const baseTargets = toBoneTargets(toDollDimensions(createStandardBody(), 1.6))

/** そのボーンの伸びを決める主なボーン（指は手、指先は先の節の主） */
const ownerOf = (name: string, names: string[], parents: (number | null)[]) => {
  let current: string | null = name
  while (current !== null) {
    if (baseTargets.heads.has(current)) return current
    const index = names.indexOf(current)
    const parent: number | null = index < 0 ? null : parents[index]
    current = parent === null ? null : names[parent]
  }
  return "hips"
}

/** 体型 → モーフの重み */
const toMorphWeights = (body: StudioBodyShape, bustOffset: number) =>
  new Map<string, number>([
    ["bust", body.bust - bustOffset],
    ["female", Math.max(0, -body.masculine)],
    ["male", Math.max(0, body.masculine)],
    ["muscle", body.muscle],
    ["fat", body.fat],
    ["youth", body.youth],
  ])

/**
 * 髪の房の形（平たい管。根元が太く、毛先が細い）
 * @param points 頭の座標の制御点（半径 1）
 */
export const createTuftGeometry = (
  points: StudioPoint[],
  width: number,
  headRadius: number,
) => {
  const curve = new CatmullRomCurve3(
    points.map((point) => new Vector3(...point).multiplyScalar(headRadius)),
  )
  const segments = 18
  const sides = 8
  const frames = curve.computeFrenetFrames(segments, false)
  const vertices: number[] = []
  const indices: number[] = []
  const center = new Vector3()
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments
    curve.getPointAt(t, center)
    const taper = 1 - 0.85 * t ** 1.4
    const w = width * headRadius * 0.5 * taper
    // 平たく（厚みは幅の 0.45）
    const h = w * 0.45
    const normal = frames.normals[i]
    const binormal = frames.binormals[i]
    for (let j = 0; j < sides; j += 1) {
      const a = (j / sides) * Math.PI * 2
      vertices.push(
        center.x + normal.x * Math.cos(a) * h + binormal.x * Math.sin(a) * w,
        center.y + normal.y * Math.cos(a) * h + binormal.y * Math.sin(a) * w,
        center.z + normal.z * Math.cos(a) * h + binormal.z * Math.sin(a) * w,
      )
    }
  }
  for (let i = 0; i < segments; i += 1) {
    for (let j = 0; j < sides; j += 1) {
      const a = i * sides + j
      const b = i * sides + ((j + 1) % sides)
      const c = (i + 1) * sides + j
      const d = (i + 1) * sides + ((j + 1) % sides)
      indices.push(a, c, b, b, c, d)
    }
  }
  // 毛先をふさぐ
  const tip = vertices.length / 3
  curve.getPointAt(1, center)
  vertices.push(center.x, center.y, center.z)
  for (let j = 0; j < sides; j += 1) {
    indices.push(
      segments * sides + j,
      tip,
      segments * sides + ((j + 1) % sides),
    )
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

/** 髪（頭の真ん中を原点にした入れ物に入れる） */
const buildHair = (
  origin: Object3D,
  hair: StudioHair,
  headRadius: number,
  material: Material,
) => {
  const shape = toHairStyleShape(hair)
  if (shape.shell !== null) {
    const shell = shape.shell
    const columns = 48
    const rows = 32
    const vertices: number[] = []
    const indices: number[] = []
    for (let i = 0; i <= columns; i += 1) {
      const azimuth = (360 * i) / columns - 180
      for (let j = 0; j <= rows; j += 1) {
        const point = toShellPoint(shell, azimuth, j / rows)
        vertices.push(
          point[0] * headRadius,
          point[1] * headRadius,
          point[2] * headRadius,
        )
      }
    }
    for (let i = 0; i < columns; i += 1) {
      for (let j = 0; j < rows; j += 1) {
        const a = i * (rows + 1) + j
        const b = (i + 1) * (rows + 1) + j
        indices.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const mesh = new Mesh(geometry, material)
    mesh.userData.isHair = true
    origin.add(mesh)
  }
  for (const bun of shape.buns) {
    const mesh = new Mesh(
      new SphereGeometry(bun.radius * headRadius, 16, 12),
      material,
    )
    mesh.position.set(...bun.center).multiplyScalar(headRadius)
    mesh.userData.isHair = true
    origin.add(mesh)
  }
  const add = (tuft: StudioHairTuft, isCustom: boolean) => {
    const mesh = new Mesh(
      createTuftGeometry(toTuftPoints(tuft), tuft.width, headRadius),
      material,
    )
    mesh.userData.isHair = true
    if (isCustom) mesh.userData.tuftId = tuft.id
    origin.add(mesh)
  }
  for (const tuft of shape.tufts) add(tuft, false)
  for (const tuft of hair.tufts) add(tuft, true)
}

/**
 * デッサン人形を作る（足元が原点、+Z が正面）
 */
export const createStudioDoll = (props: {
  template: StudioDollTemplate
  body: StudioBodyShape | undefined
  hair: StudioHair | undefined
  height: number
}): StudioDoll => {
  const template = props.template
  const body = normalizeBody(props.body)
  // 形は身長 1.6m で作り、身長は全体の拡大で合わせる（頭身の違う人形でも体型の差がずれない）
  const d = toDollDimensions(body, 1.6)
  // 髪の大きさ: 体型の頭の大きさ × この人形の頭の大きさ（標準の女性の人形との比）
  const hairRadius = (d.headRadius * template.headSize) / standardHeadSize
  const hair = normalizeHair(props.hair)
  const targets = toBoneTargets(d)

  // ボーンごとの「元の位置 → 新しい位置」と伸び
  const owners = template.names.map((name) =>
    ownerOf(name, template.names, template.parents),
  )
  const moves = owners.map((owner) => {
    const standard = baseTargets.heads.get(owner) ?? new Vector3()
    const restIndex = template.names.indexOf(owner)
    const baseHead = restIndex < 0 ? standard : template.rest[restIndex].clone()
    const head = baseHead
      .clone()
      .add((targets.heads.get(owner) ?? standard).clone().sub(standard))
    const baseScale = baseTargets.scales.get(owner) ?? new Vector3(1, 1, 1)
    const scale = (targets.scales.get(owner) ?? baseScale)
      .clone()
      .divide(baseScale)
    return { baseHead, head, scale }
  })
  const movePoint = (index: number, point: Vector3, out: Vector3) => {
    const move = moves[index]
    return out
      .copy(point)
      .sub(move.baseHead)
      .multiply(move.scale)
      .add(move.head)
  }
  const rest = template.rest.map((point, i) =>
    movePoint(i, point, new Vector3()),
  )

  // T ポーズの形を焼きこむ（モーフ → ボーンごとの移動・伸びを重みで混ぜる）
  const base = template.positions
  const pointCount = base.length / 3
  const positions = new Float32Array(base)
  for (const [name, weight] of toMorphWeights(body, template.bustOffset)) {
    const delta = template.morphs.get(name)
    if (delta === undefined || weight === 0) continue
    for (let i = 0; i < positions.length; i += 1)
      positions[i] += delta[i] * weight
  }
  const point = new Vector3()
  const moved = new Vector3()
  const sum = new Vector3()
  for (let i = 0; i < pointCount; i += 1) {
    point.fromArray(positions, i * 3)
    sum.set(0, 0, 0)
    let total = 0
    for (let k = 0; k < 4; k += 1) {
      const weight = template.skinWeight[i * 4 + k]
      if (weight <= 0) continue
      movePoint(template.skinIndex[i * 4 + k], point, moved)
      sum.addScaledVector(moved, weight)
      total += weight
    }
    if (total > 0) sum.multiplyScalar(1 / total).toArray(positions, i * 3)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(positions, 3))
  if (template.index !== null) geometry.setIndex(Array.from(template.index))
  geometry.setAttribute(
    "skinIndex",
    new Uint16BufferAttribute(Array.from(template.skinIndex), 4),
  )
  geometry.setAttribute(
    "skinWeight",
    new Float32BufferAttribute(Array.from(template.skinWeight), 4),
  )
  if (template.colors !== null) {
    geometry.setAttribute("color", new BufferAttribute(template.colors, 3))
  }
  geometry.computeVertexNormals()
  smoothNormals(geometry, template, 2)
  // 表情のモーフは焼きこまず、毎回の重みで動かす
  const expressionNames = [...template.morphs.keys()].filter(isExpressionMorph)
  if (expressionNames.length > 0) {
    geometry.morphAttributes.position = expressionNames.map((name) => {
      const attribute = new Float32BufferAttribute(
        template.morphs.get(name) as Float32Array,
        3,
      )
      attribute.name = name
      return attribute
    })
    geometry.morphTargetsRelative = true
  }

  // ボーン（T ポーズで回転 0。位置は親から見た位置）
  const root = new Group()
  const bones = template.names.map((name) => {
    const bone = new Bone()
    bone.name = name
    return bone
  })
  bones.forEach((bone, i) => {
    const parent = template.parents[i]
    if (parent === null) {
      bone.position.copy(rest[i])
      root.add(bone)
    } else {
      bone.position.copy(rest[i]).sub(rest[parent])
      bones[parent].add(bone)
    }
  })
  const inverses = rest.map((point) =>
    new Matrix4().makeTranslation(-point.x, -point.y, -point.z),
  )
  const skeleton = new Skeleton(bones, inverses)
  const bodyMaterial = new MeshStandardMaterial({
    // 点の色がある人形は点の色（肌の色も入っている）で描く
    color: template.colors !== null ? "#ffffff" : bodyColor,
    vertexColors: template.colors !== null,
    roughness: 0.62,
    // ガイドラインを面の上に見せる（体の奥行きを少しだけ奥へ。生成の奥行きは別の材質で描く）
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  })
  const hairMaterial = new MeshStandardMaterial({
    color: hairColor,
    roughness: 0.75,
    side: DoubleSide,
  })
  const guideMaterial = new LineBasicMaterial({
    color: guideColor,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  })
  const materials = [bodyMaterial, hairMaterial, guideMaterial]
  const mesh = new SkinnedMesh(geometry, bodyMaterial)
  mesh.name = "StudioDoll"
  root.add(mesh)
  root.updateMatrixWorld(true)
  mesh.bind(skeleton, new Matrix4())

  // ガイドライン（端は面の 2 点の間。updateGuides でポーズ後の位置へ）
  const guide = template.guide
  const guidePositions = new Float32Array(guide.t.length * 3)
  const guideGeometry = new BufferGeometry()
  guideGeometry.setAttribute("position", new BufferAttribute(guidePositions, 3))
  const guides = new LineSegments(guideGeometry, guideMaterial)
  guides.name = "StudioDollGuides"
  guides.renderOrder = 2
  root.add(guides)
  const guideVertices = [...new Set([...guide.a, ...guide.b])]
  const posed = new Map<number, Vector3>()
  const updateGuides = () => {
    root.updateMatrixWorld(true)
    for (const i of guideVertices) {
      const target = posed.get(i) ?? new Vector3()
      mesh.getVertexPosition(i, target)
      posed.set(i, target)
    }
    const pa = new Vector3()
    for (let k = 0; k < guide.t.length; k += 1) {
      pa.copy(posed.get(guide.a[k]) as Vector3)
        .lerp(posed.get(guide.b[k]) as Vector3, guide.t[k])
        .toArray(guidePositions, k * 3)
    }
    guideGeometry.attributes.position.needsUpdate = true
    guideGeometry.computeBoundingSphere()
  }
  const allBones = new Map(bones.map((bone) => [bone.name, bone]))
  // 目・舌の骨（顔の v3 の人形だけ）。T ポーズで回転 0 なので、角度は体の向きのまま
  const faceBone = (name: string) => {
    const i = template.names.indexOf(name)
    return i < 0 ? null : { bone: bones[i], rest: rest[i].clone(), parent: i }
  }
  const eyeBones = [faceBone("leftEye"), faceBone("rightEye")]
  const tongueBones = [
    faceBone("tongue1"),
    faceBone("tongue2"),
    faceBone("tongue3"),
  ]
  // 舌の長さ（根元 → 先。tongue3 は根元から 74% の所）
  const tongueLength =
    tongueBones[0] && tongueBones[2]
      ? tongueBones[2].rest.distanceTo(tongueBones[0].rest) / 0.74
      : 0
  const deg = Math.PI / 180
  const setExpression = (weights: Map<string, number>, rig?: StudioFaceRig) => {
    const dictionary = mesh.morphTargetDictionary
    const influences = mesh.morphTargetInfluences
    if (dictionary && influences) {
      for (const [name, i] of Object.entries(dictionary)) {
        influences[i] = weights.get(name) ?? 0
      }
    }
    // scripts/studio/doll-face-render.py と同じ動かし方（Blender の確認の絵と合わせる）
    for (const eye of eyeBones) {
      eye?.bone.rotation.set(
        -(rig?.eyePitch ?? 0) * deg,
        (rig?.eyeYaw ?? 0) * deg,
        0,
        "YXZ",
      )
    }
    const [t1, t2, t3] = tongueBones
    if (t1 && t2 && t3) {
      const out = rig?.tongueOut ?? 0
      const pitch = rig?.tonguePitch ?? 0
      const yaw = rig?.tongueYaw ?? 0
      const parent = template.parents[t1.parent]
      const base =
        parent === null ? t1.rest.clone() : t1.rest.clone().sub(rest[parent])
      t1.bone.position
        .copy(base)
        .add(new Vector3(0, 0, tongueLength * out))
      t1.bone.rotation.set(10 * out * deg, 0, 0, "YXZ")
      t2.bone.rotation.set(
        (30 * out - 32 * pitch) * deg,
        22 * yaw * deg,
        0,
        "YXZ",
      )
      t2.bone.scale.set(1, 1, 1 + 0.55 * (rig?.tongueLength ?? 0))
      t3.bone.rotation.set(
        (22 * out - 26 * pitch) * deg,
        18 * yaw * deg,
        0,
        "YXZ",
      )
    }
  }

  const find = (name: string) => {
    const bone = allBones.get(name)
    if (bone === undefined) throw new Error(`no bone ${name}`)
    return bone
  }
  // 指の T ポーズの向き（次の関節へ）
  const fingerDirections = new Map<string, Vector3>()
  bones.forEach((bone, i) => {
    if (
      !/(Thumb|Index|Middle|Ring|Little)(Metacarpal|Proximal|Intermediate|Distal)$/.test(
        bone.name,
      )
    )
      return
    const child = bones.findIndex((_, j) => template.parents[j] === i)
    if (child < 0) return
    fingerDirections.set(
      bone.name,
      rest[child].clone().sub(rest[i]).normalize(),
    )
  })

  const head = find("head")
  const hairOrigin = new Object3D()
  hairOrigin.position.set(0, hairRadius * 0.82, 0)
  head.add(hairOrigin)
  buildHair(hairOrigin, hair, hairRadius, hairMaterial)
  root.scale.setScalar(props.height / 1.6)

  root.traverse((child) => {
    child.frustumCulled = false
  })
  const boneRecord = {
    hips: find("hips"),
    spine: find("spine"),
    chest: find("chest"),
    neck: find("neck"),
    head,
    leftUpperArm: find("leftUpperArm"),
    leftLowerArm: find("leftLowerArm"),
    leftHand: find("leftHand"),
    rightUpperArm: find("rightUpperArm"),
    rightLowerArm: find("rightLowerArm"),
    rightHand: find("rightHand"),
    leftUpperLeg: find("leftUpperLeg"),
    leftLowerLeg: find("leftLowerLeg"),
    leftFoot: find("leftFoot"),
    rightUpperLeg: find("rightUpperLeg"),
    rightLowerLeg: find("rightLowerLeg"),
    rightFoot: find("rightFoot"),
  } satisfies Record<StudioVrmBoneName, Object3D>
  return {
    root,
    bones: boneRecord,
    allBones,
    fingerDirections,
    leftToes: find("leftToes"),
    rightToes: find("rightToes"),
    headRadius: hairRadius,
    hairOrigin,
    bodyMeshes: [mesh],
    materials,
    guides,
    updateGuides,
    setExpression,
    dispose: () => {
      root.traverse((child) => {
        if (child instanceof Mesh) child.geometry.dispose()
      })
      guideGeometry.dispose()
      skeleton.dispose()
      for (const material of materials) material.dispose()
    },
  }
}
