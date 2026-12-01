import {
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  type Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  Vector3,
} from "three"
import {
  normalizeBody,
  normalizeHair,
  type StudioBodyShape,
  type StudioHair,
  type StudioHairTuft,
  type StudioPoint,
  toDollDimensions,
  toHairStyleShape,
  toShellPoint,
  toTuftPoints,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import type { StudioVrmBoneName } from "~/routes/($lang).generation_.studio/utils/studio-vrm-pose"

/**
 * デッサン人形（自前の球体関節人形）を three.js で作る。
 *
 * ボーンは VRM の正規化したボーンと同じ名前・同じ向き（T ポーズで回転 0、軸は世界の軸）。
 * 部位はボーンに付けた硬い形（カプセル・球）なので、スキンは要らない。
 * 体型・髪を変えたら作り直す（形は軽いので、作り直しても一瞬）
 */

export type StudioDoll = {
  root: Group
  bones: Record<StudioVrmBoneName, Object3D>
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
  dispose: () => void
}

const bodyColor = "#e9dcc9"
const jointColor = "#cdbca6"
const hairColor = "#5a4636"

/** a から b へ伸びるカプセル（親の座標で） */
const capsule = (
  parent: Object3D,
  from: Vector3,
  to: Vector3,
  radiusFrom: number,
  radiusTo: number,
  material: Material,
  meshes: Mesh[],
  depthScale = 1,
) => {
  const direction = to.clone().sub(from)
  const length = direction.length()
  const radius = (radiusFrom + radiusTo) / 2
  const geometry = new CapsuleGeometry(
    radius,
    Math.max(0.001, length - radius),
    6,
    16,
  )
  // 先へ行くほど細くする（カプセルの上下で太さを変える）
  const position = geometry.attributes.position
  const half = Math.max(0.001, length / 2)
  for (let i = 0; i < position.count; i += 1) {
    const y = position.getY(i)
    const t = Math.min(1, Math.max(0, (y + half) / (2 * half)))
    const k = (radiusFrom + (radiusTo - radiusFrom) * t) / radius
    position.setX(i, position.getX(i) * k)
    position.setZ(i, position.getZ(i) * k * depthScale)
  }
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, material)
  mesh.position.copy(from).lerp(to, 0.5)
  mesh.quaternion.setFromUnitVectors(
    new Vector3(0, 1, 0),
    direction.normalize(),
  )
  parent.add(mesh)
  meshes.push(mesh)
  return mesh
}

const ball = (
  parent: Object3D,
  at: Vector3,
  radius: number,
  material: Material,
  meshes: Mesh[],
  scale = new Vector3(1, 1, 1),
) => {
  const mesh = new Mesh(new SphereGeometry(radius, 20, 14), material)
  mesh.position.copy(at)
  mesh.scale.copy(scale)
  parent.add(mesh)
  meshes.push(mesh)
  return mesh
}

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
  body: StudioBodyShape | undefined
  hair: StudioHair | undefined
  height: number
}): StudioDoll => {
  const d = toDollDimensions(normalizeBody(props.body), props.height)
  const hair = normalizeHair(props.hair)
  const bodyMaterial = new MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.55,
  })
  const jointMaterial = new MeshStandardMaterial({
    color: jointColor,
    roughness: 0.6,
  })
  const hairMaterial = new MeshStandardMaterial({
    color: hairColor,
    roughness: 0.75,
    side: DoubleSide,
  })
  const materials = [bodyMaterial, jointMaterial, hairMaterial]
  const meshes: Mesh[] = []
  const root = new Group()
  const bone = (name: string, parent: Object3D, worldY: Vector3) => {
    const node = new Object3D()
    node.name = name
    // 親のボーンの世界の位置を引いて、親の座標にする（T ポーズで回転は 0）
    const parentWorld =
      (parent.userData.world as Vector3 | undefined) ?? new Vector3()
    node.position.copy(worldY).sub(parentWorld)
    node.userData.world = worldY.clone()
    parent.add(node)
    return node
  }
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
  const hips = bone("hips", root, v(0, d.hipsY, 0))
  const spine = bone("spine", hips, v(0, d.spineY, 0))
  const chest = bone("chest", spine, v(0, d.chestY, 0))
  const neck = bone("neck", chest, v(0, d.neckY, 0))
  const head = bone("head", neck, v(0, d.headY, 0))
  const armY = d.shoulderY
  const side = (s: 1 | -1) => {
    const x0 = s * d.shoulderHalfWidth
    const upperArm = bone(`${s}UpperArm`, chest, v(x0, armY, 0))
    const lowerArm = bone(
      `${s}LowerArm`,
      upperArm,
      v(x0 + s * d.upperArm, armY, 0),
    )
    const hand = bone(
      `${s}Hand`,
      lowerArm,
      v(x0 + s * (d.upperArm + d.lowerArm), armY, 0),
    )
    const lx = s * d.legHalfSpacing
    const upperLeg = bone(`${s}UpperLeg`, hips, v(lx, d.legY, 0))
    const lowerLeg = bone(
      `${s}LowerLeg`,
      upperLeg,
      v(lx, d.legY - d.upperLeg, 0),
    )
    const foot = bone(`${s}Foot`, lowerLeg, v(lx, d.ankleHeight, 0))
    const toes = bone(
      `${s}Toes`,
      foot,
      v(lx, d.ankleHeight * 0.35, d.footLength * 0.72),
    )
    return { upperArm, lowerArm, hand, upperLeg, lowerLeg, foot, toes }
  }
  const left = side(1)
  const right = side(-1)

  // ---- 形（ボーンの座標で置く） ----
  // 腰（骨盤）: 横に広い楕円
  ball(
    hips,
    v(0, -d.pelvisHeight * 0.05, 0),
    1,
    bodyMaterial,
    meshes,
    v(d.hipHalfWidth, d.pelvisHeight * 0.85, d.chestHalfDepth * 1.05),
  )
  // 胴（ウエスト）
  capsule(
    spine,
    v(0, -d.waistHeight * 0.1, 0),
    v(0, d.waistHeight * 1.05, 0),
    d.waistHalfWidth,
    d.waistHalfWidth * 1.05,
    bodyMaterial,
    meshes,
    0.78,
  )
  ball(
    spine,
    v(0, 0, 0),
    d.waistHalfWidth * 0.95,
    jointMaterial,
    meshes,
    v(1, 0.8, 0.78),
  )
  // 胸（肋骨）: 上が広い卵形
  const ribs = new Mesh(new SphereGeometry(1, 24, 16), bodyMaterial)
  ribs.scale.set(d.chestHalfWidth, d.chestHeight * 0.58, d.chestHalfDepth)
  ribs.position.set(0, d.chestHeight * 0.48, 0)
  const ribPosition = ribs.geometry.attributes.position
  for (let i = 0; i < ribPosition.count; i += 1) {
    const y = ribPosition.getY(i)
    // 下は細く（ウエストへつなぐ）
    const k = y < 0 ? 1 - 0.25 * -y : 1 + 0.05 * y
    ribPosition.setX(i, ribPosition.getX(i) * k)
  }
  ribs.geometry.computeVertexNormals()
  chest.add(ribs)
  meshes.push(ribs)
  // 胸のふくらみ
  if (d.bustRadius > 0.004) {
    for (const s of [1, -1]) {
      ball(
        chest,
        v(
          s * d.chestHalfWidth * 0.42,
          d.chestHeight * 0.52,
          d.chestHalfDepth * 0.72,
        ),
        d.bustRadius,
        bodyMaterial,
        meshes,
        v(1, 0.9, 0.85),
      )
    }
  }
  // 肩の球と鎖骨のつなぎ
  for (const s of [1, -1] as const) {
    const x = s * d.shoulderHalfWidth
    // 首の付け根から肩へ下がる（僧帽筋）。水平だとハンガーのような肩になる
    capsule(
      chest,
      v(
        s * d.neckRadius * 0.8,
        armY - d.chestY + d.chestHeight * 0.12,
        -d.chestHalfDepth * 0.15,
      ),
      v(x * 0.82, armY - d.chestY, 0),
      d.neckRadius * 0.95,
      d.upperArmRadius * 0.95,
      bodyMaterial,
      meshes,
      0.8,
    )
  }
  // 首・頭
  capsule(
    neck,
    v(0, -d.neckRadius * 0.5, 0),
    v(0, d.headY - d.neckY, 0),
    d.neckRadius,
    d.neckRadius * 0.9,
    bodyMaterial,
    meshes,
  )
  ball(neck, v(0, 0, 0), d.neckRadius * 1.15, jointMaterial, meshes)
  const headCenter = v(0, d.headRadius * 0.82, 0)
  // 頭: 下が細い卵（顎へ向かって細く、少し前へ）
  const skull = ball(
    head,
    headCenter,
    d.headRadius,
    bodyMaterial,
    meshes,
    v(0.86, 1, 0.95),
  )
  skull.name = "skull"
  skull.geometry = skull.geometry.clone()
  const skullPosition = skull.geometry.attributes.position
  for (let i = 0; i < skullPosition.count; i += 1) {
    const y = skullPosition.getY(i)
    if (y >= 0) continue
    const k = -y
    skullPosition.setX(i, skullPosition.getX(i) * (1 - 0.38 * k * k))
    skullPosition.setZ(i, skullPosition.getZ(i) * (1 - 0.12 * k) + 0.12 * k)
  }
  skull.geometry.computeVertexNormals()
  // 鼻（顔の向きが分かるように、小さなふくらみ）
  ball(
    head,
    v(0, d.headRadius * 0.72, d.headRadius * 0.93),
    d.headRadius * 0.11,
    bodyMaterial,
    meshes,
  )
  const hairOrigin = new Object3D()
  hairOrigin.position.copy(headCenter)
  head.add(hairOrigin)
  buildHair(hairOrigin, hair, d.headRadius, hairMaterial)

  // 腕・脚
  for (const [s, limb] of [
    [1, left],
    [-1, right],
  ] as const) {
    ball(
      limb.upperArm,
      v(0, 0, 0),
      d.upperArmRadius * 1.08,
      jointMaterial,
      meshes,
    )
    capsule(
      limb.upperArm,
      v(0, 0, 0),
      v(s * d.upperArm, 0, 0),
      d.upperArmRadius,
      d.lowerArmRadius * 1.05,
      bodyMaterial,
      meshes,
    )
    ball(
      limb.lowerArm,
      v(0, 0, 0),
      d.lowerArmRadius * 1.15,
      jointMaterial,
      meshes,
    )
    capsule(
      limb.lowerArm,
      v(0, 0, 0),
      v(s * d.lowerArm, 0, 0),
      d.lowerArmRadius,
      d.lowerArmRadius * 0.75,
      bodyMaterial,
      meshes,
    )
    ball(limb.hand, v(0, 0, 0), d.lowerArmRadius * 0.8, jointMaterial, meshes)
    // 手: 平たいミトン
    ball(
      limb.hand,
      v(s * d.hand * 0.5, 0, 0),
      1,
      bodyMaterial,
      meshes,
      v(d.hand * 0.5, d.lowerArmRadius * 0.55, d.lowerArmRadius * 1.25),
    )
    ball(
      limb.upperLeg,
      v(0, 0, 0),
      d.upperLegRadius * 1.02,
      jointMaterial,
      meshes,
    )
    capsule(
      limb.upperLeg,
      v(0, 0, 0),
      v(0, -d.upperLeg, 0),
      d.upperLegRadius,
      d.lowerLegRadius * 1.1,
      bodyMaterial,
      meshes,
    )
    ball(
      limb.lowerLeg,
      v(0, 0, 0),
      d.lowerLegRadius * 1.15,
      jointMaterial,
      meshes,
    )
    capsule(
      limb.lowerLeg,
      v(0, 0, 0),
      v(0, -(d.legY - d.upperLeg - d.ankleHeight), 0),
      d.lowerLegRadius,
      d.lowerLegRadius * 0.62,
      bodyMaterial,
      meshes,
    )
    ball(limb.foot, v(0, 0, 0), d.lowerLegRadius * 0.7, jointMaterial, meshes)
    // 足: 前へ伸びる平たい形
    const footHeight = d.ankleHeight * 0.75
    ball(
      limb.foot,
      v(0, -d.ankleHeight + footHeight * 0.55, d.footLength * 0.3),
      1,
      bodyMaterial,
      meshes,
      v(d.lowerLegRadius * 0.85, footHeight * 0.6, d.footLength * 0.55),
    )
  }

  root.traverse((child) => {
    child.frustumCulled = false
  })
  const bones = {
    hips,
    spine,
    chest,
    neck,
    head,
    leftUpperArm: left.upperArm,
    leftLowerArm: left.lowerArm,
    leftHand: left.hand,
    rightUpperArm: right.upperArm,
    rightLowerArm: right.lowerArm,
    rightHand: right.hand,
    leftUpperLeg: left.upperLeg,
    leftLowerLeg: left.lowerLeg,
    leftFoot: left.foot,
    rightUpperLeg: right.upperLeg,
    rightLowerLeg: right.lowerLeg,
    rightFoot: right.foot,
  } satisfies Record<StudioVrmBoneName, Object3D>
  return {
    root,
    bones,
    leftToes: left.toes,
    rightToes: right.toes,
    headRadius: d.headRadius,
    hairOrigin,
    bodyMeshes: meshes,
    materials,
    dispose: () => {
      root.traverse((child) => {
        if (child instanceof Mesh) child.geometry.dispose()
      })
      for (const material of materials) material.dispose()
    },
  }
}
