import {
  CapsuleGeometry,
  ConeGeometry,
  CatmullRomCurve3,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three"

/**
 * 動物のポーズ（猫・犬 × 立つ・座る・伏せる）。ボーンのある GLB が無いので、ポーズごとに別の形を
 * 簡単な立体（楕円体・カプセル・円すい）から作る（自作なので権利の問題は無い）。
 * 顔・つま先は +Z（人物と同じ前）、床（y=0）に着く
 */
export type StudioAnimalKind = "cat" | "dog"
export type StudioAnimalPose = "stand" | "sit" | "lie"

export const studioAnimalShapes = [
  "cat-stand",
  "cat-sit",
  "cat-lie",
  "dog-stand",
  "dog-sit",
  "dog-lie",
] as const

export type StudioAnimalShape = (typeof studioAnimalShapes)[number]

export const isAnimalShape = (
  value: string | null,
): value is StudioAnimalShape =>
  value !== null && (studioAnimalShapes as readonly string[]).includes(value)

export const parseAnimalShape = (
  shape: StudioAnimalShape,
): { kind: StudioAnimalKind; pose: StudioAnimalPose } => {
  const [kind, pose] = shape.split("-")
  return { kind: kind as StudioAnimalKind, pose: pose as StudioAnimalPose }
}

/** 体の寸法（メートル）。犬は猫の倍ほど */
const sizes = {
  cat: {
    body: { length: 0.34, height: 0.15, width: 0.13 },
    head: 0.065,
    leg: { radius: 0.025, length: 0.17 },
    tail: { length: 0.3, radius: 0.015 },
    ear: { radius: 0.03, height: 0.06, spread: 0.045 },
    snout: 0.04,
  },
  dog: {
    body: { length: 0.62, height: 0.26, width: 0.22 },
    head: 0.11,
    leg: { radius: 0.04, length: 0.3 },
    tail: { length: 0.35, radius: 0.025 },
    ear: { radius: 0.045, height: 0.1, spread: 0.075 },
    snout: 0.08,
  },
} as const

const ellipsoid = (
  radii: [number, number, number],
  material: MeshStandardMaterial,
) => {
  const mesh = new Mesh(new SphereGeometry(1, 20, 14), material)
  mesh.scale.set(...radii)
  return mesh
}

const limb = (
  radius: number,
  length: number,
  material: MeshStandardMaterial,
) => {
  // 上端が原点・下へ伸びるカプセル
  const mesh = new Mesh(
    new CapsuleGeometry(radius, Math.max(0.001, length - radius * 2), 4, 10),
    material,
  )
  mesh.position.y = -length / 2
  const holder = new Group()
  holder.add(mesh)
  return holder
}

/** 床（y=0）に着いた猫・犬を作る */
export const createAnimalMesh = (
  shape: StudioAnimalShape,
  color = "#c9a27a",
): Group => {
  const { kind, pose } = parseAnimalShape(shape)
  const s = sizes[kind]
  const material = new MeshStandardMaterial({ color, roughness: 0.85 })
  const dark = new MeshStandardMaterial({ color: "#2b2420", roughness: 0.6 })
  const root = new Group()
  const body = new Group()
  root.add(body)

  const halfLength = s.body.length / 2
  const legLength = s.leg.length

  // 体: 楕円体（長さは z）。座るときは後ろを下げて起こす
  const torso = ellipsoid(
    [s.body.width / 2, s.body.height / 2, halfLength],
    material,
  )
  body.add(torso)

  const head = new Group()
  const skull = ellipsoid([s.head, s.head * 0.92, s.head * 0.95], material)
  head.add(skull)
  const snout = ellipsoid([s.snout * 0.75, s.snout * 0.6, s.snout], material)
  snout.position.set(0, -s.head * 0.25, s.head * 0.85)
  head.add(snout)
  const nose = ellipsoid([s.snout * 0.25, s.snout * 0.2, s.snout * 0.2], dark)
  nose.position.set(0, -s.head * 0.1, s.head * 0.85 + s.snout * 0.95)
  head.add(nose)
  for (const side of [-1, 1]) {
    const ear = new Mesh(
      new ConeGeometry(s.ear.radius, s.ear.height, 12),
      material,
    )
    ear.position.set(side * s.ear.spread, s.head * 0.85, -s.head * 0.1)
    ear.rotation.z = -side * (kind === "dog" ? 0.5 : 0.18)
    if (kind === "dog") ear.scale.set(1, 1.1, 0.5)
    head.add(ear)
    const eye = ellipsoid([s.head * 0.12, s.head * 0.14, s.head * 0.1], dark)
    eye.position.set(side * s.head * 0.42, s.head * 0.2, s.head * 0.8)
    head.add(eye)
  }

  const tailCurve = (points: [number, number, number][]) => {
    const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)))
    return new Mesh(new TubeGeometry(curve, 16, s.tail.radius, 8), material)
  }

  const frontLeg = (side: number, length: number) => {
    const leg = limb(s.leg.radius, length, material)
    leg.position.set(side * s.body.width * 0.32, 0, halfLength * 0.62)
    return leg
  }
  const hindLeg = (side: number, length: number) => {
    const leg = limb(s.leg.radius * 1.05, length, material)
    leg.position.set(side * s.body.width * 0.32, 0, -halfLength * 0.62)
    return leg
  }

  if (pose === "stand") {
    body.position.y = legLength + s.body.height * 0.4
    for (const side of [-1, 1]) {
      body.add(frontLeg(side, legLength + s.body.height * 0.3))
      body.add(hindLeg(side, legLength + s.body.height * 0.3))
    }
    head.position.set(0, s.body.height * 0.35, halfLength + s.head * 0.55)
    body.add(head)
    const tail = tailCurve([
      [0, 0, 0],
      [0, s.tail.length * 0.25, -s.tail.length * 0.3],
      [0, s.tail.length * 0.6, -s.tail.length * 0.45],
      [0, s.tail.length * 0.85, -s.tail.length * 0.35],
    ])
    tail.position.set(0, s.body.height * 0.2, -halfLength * 0.92)
    body.add(tail)
  } else if (pose === "sit") {
    // 後ろ足をたたんで腰を床に着け、体を起こす。前足はまっすぐ
    const tilt = 1.0
    body.rotation.x = -tilt
    const bodyHeight = Math.sin(tilt) * halfLength + s.body.height * 0.5
    body.position.set(0, bodyHeight * 0.95, -halfLength * 0.25)
    const front = legLength + s.body.height * 0.2
    for (const side of [-1, 1]) {
      const leg = frontLeg(side, front)
      // 体を起こした分だけ前足を床へ向け直す
      leg.rotation.x = tilt
      body.add(leg)
      const thigh = ellipsoid(
        [s.leg.radius * 2, s.body.height * 0.45, s.body.height * 0.6],
        material,
      )
      thigh.position.set(
        side * s.body.width * 0.5,
        -s.body.height * 0.2,
        -halfLength * 0.55,
      )
      body.add(thigh)
    }
    head.position.set(0, s.body.height * 0.4, halfLength + s.head * 0.4)
    head.rotation.x = tilt
    body.add(head)
    const tail = tailCurve([
      [0, 0, 0],
      [0, -s.tail.length * 0.1, -s.tail.length * 0.4],
      [s.tail.length * 0.25, -s.tail.length * 0.1, -s.tail.length * 0.6],
      [s.tail.length * 0.5, 0, -s.tail.length * 0.45],
    ])
    tail.position.set(0, -s.body.height * 0.2, -halfLength * 0.85)
    body.add(tail)
  } else {
    // 伏せ: 体を床に着け、前足を前へ伸ばして頭をのせる
    body.position.y = s.body.height * 0.5
    for (const side of [-1, 1]) {
      const front = limb(s.leg.radius, legLength * 0.9, material)
      front.rotation.x = -Math.PI / 2
      front.position.set(
        side * s.body.width * 0.3,
        -s.body.height * 0.25,
        halfLength * 0.55,
      )
      body.add(front)
      const thigh = ellipsoid(
        [s.leg.radius * 2, s.body.height * 0.4, s.body.height * 0.6],
        material,
      )
      thigh.position.set(
        side * s.body.width * 0.5,
        -s.body.height * 0.15,
        -halfLength * 0.5,
      )
      body.add(thigh)
    }
    head.position.set(0, -s.body.height * 0.05, halfLength + s.head * 0.5)
    body.add(head)
    const tail = tailCurve([
      [0, 0, 0],
      [s.tail.length * 0.1, -s.body.height * 0.1, -s.tail.length * 0.4],
      [s.tail.length * 0.35, -s.body.height * 0.2, -s.tail.length * 0.6],
      [s.tail.length * 0.6, -s.body.height * 0.2, -s.tail.length * 0.5],
    ])
    tail.position.set(0, -s.body.height * 0.1, -halfLength * 0.9)
    body.add(tail)
  }

  // 床に着ける（いちばん低い点を y=0 にそろえる）
  const box = new Vector3()
  root.updateMatrixWorld(true)
  let lowest = Number.POSITIVE_INFINITY
  root.traverse((child) => {
    const mesh = child as Mesh
    if (!mesh.isMesh) return
    mesh.geometry.computeBoundingBox()
    const bounds = mesh.geometry.boundingBox
    if (bounds === null) return
    for (const x of [bounds.min.x, bounds.max.x]) {
      for (const y of [bounds.min.y, bounds.max.y]) {
        for (const z of [bounds.min.z, bounds.max.z]) {
          lowest = Math.min(
            lowest,
            box.set(x, y, z).applyMatrix4(mesh.matrixWorld).y,
          )
        }
      }
    }
  })
  if (Number.isFinite(lowest)) root.position.y -= lowest
  return root
}
