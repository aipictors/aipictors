import {
  AmbientLight,
  CylinderGeometry,
  DirectionalLight,
  GridHelper,
  Group,
  HemisphereLight,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three"
import {
  computeSkeleton,
  drawOpenpose,
  findVisibleKeypoints,
  normalizeDegrees,
  type PersonSkeleton,
  type PoseJoint,
  type ProjectedKeypoint,
  type ScenePerson,
  scenePersonColors,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  type SceneBox,
  toSceneBox,
} from "~/routes/($lang).generation._index/utils/scene-3d-character"
import type { CameraAngle } from "~/routes/($lang).generation._index/utils/scene-3d-prompt"
import type { SceneLight } from "~/routes/($lang).generation._index/utils/scene-light"
import {
  createLightRig,
  type RigLight,
} from "~/routes/($lang).generation._index/utils/scene-light-rig.client"

/**
 * 3D で構図を作る画面の three.js 部分。人形を並べ、カメラを回し、
 * 生成に使うポーズ（OpenPose）・奥行きの画像を描く。three.js ごと、開いたときに読み込む
 */

export type SceneCamera = {
  /** 水平の角度（度）。0 で +Z 側（人形の正面）から見る */
  azimuth: number
  /** 高さの角度（度）。+ で見下ろす */
  elevation: number
  /** 注視点からの距離（メートル） */
  distance: number
  /** 縦の画角（度） */
  fov: number
  /** 傾き（度） */
  roll: number
  target: { x: number; y: number; z: number }
}

export type SceneViewMode = "model" | "pose" | "depth"

export type SceneEngineCallbacks = {
  onSelectPerson: (id: string | null) => void
  /** 光源をタップした・ドラッグで動かした */
  onSelectLight?: (id: string) => void
  onLightChange?: (id: string, light: SceneLight, isEnd: boolean) => void
  onMovePerson: (id: string, x: number, z: number) => void
  onChangeCamera: (camera: SceneCamera) => void
  /** ポーズを付けるとき: 手足をタップして選んだ */
  onSelectJoint: (personId: string, joint: PoseJoint) => void
  /** ポーズを付けるとき: 選んだ手足をドラッグして曲げた（度。今の角度に足す） */
  onRotateJoint: (
    personId: string,
    joint: PoseJoint,
    delta: { pitch: number; roll: number },
  ) => void
}

export type SceneEngine = {
  setPeople: (people: ScenePerson[], selectedId: string | null) => void
  /** 光源（見た目の陰影・影。骨格・奥行きの画像には入らない） */
  setLights: (lights: RigLight[], selectedId: string | null) => void
  setCamera: (camera: SceneCamera) => void
  setViewMode: (mode: SceneViewMode) => void
  /** 生成のサイズの縦横比（幅 / 高さ） */
  setAspect: (aspect: number) => void
  /**
   * 3D の画面の後ろに背景の画像を出すか（出すときは画面の地を透かす。出力の骨格・奥行きの画像には入らない）。
   * isComposite のときは合成の見た目どおりにするため、地を全部透かす
   */
  setBackdrop: (hasBackdrop: boolean, isComposite?: boolean) => void
  renderPoseImage: (width: number, height: number) => string
  renderDepthImage: (width: number, height: number) => string
  /** 人形だけを肌に近い色で描いた透明な画像（背景の絵と合成して「画像から生成」に使う） */
  renderFigureImage: (width: number, height: number) => string
  /** 画面のこの位置にいる人形（当たらなければ近くの人形。いなければ null） */
  findPersonAt: (clientX: number, clientY: number) => string | null
  findCameraAngle: (personId: string | null) => CameraAngle | null
  /** 画面の左から順の人形の ID（キャラをプロンプトに並べる順） */
  findScreenOrder: () => string[]
  /** 人形の画面の上の範囲（幅・高さに対する 0〜1。キャラを描く範囲に使う） */
  findScreenBoxes: () => Map<string, SceneBox>
  /** 人形ごとの骨格の点（画面の左上 0・右下 1、画面の外もそのままの値。カメラの後ろの点は除く） */
  findScreenKeypoints: () => { x: number; y: number }[][]
  /** 人形の骨格がある範囲（床の上の座標、m）。人形がいなければ null */
  findWorldBounds: () => {
    min: { x: number; y: number; z: number }
    max: { x: number; y: number; z: number }
  } | null
  /** 奥行きの画像の描き方（人形の奥の余白 farMargin・床の明るさ floorScale） */
  setDepthOptions: (options: {
    farMargin?: number
    floorScale?: number
  }) => void
  /** 人形の頭の上の位置（画面の幅・高さに対する 0〜1。キャラの画像を出す） */
  findHeadPositions: () => { id: string; x: number; y: number }[]
  /** ポーズを付ける操作にする（手足のドラッグで曲げる。人形は動かさない） */
  setJointMode: (isJointMode: boolean, selectedJoint: PoseJoint | null) => void
  dispose: () => void
}

const personColors = scenePersonColors.map((color) =>
  Number.parseInt(color.slice(1), 16),
)

/** 合成用に人形を描く色（人の形があることだけ伝わればよいので、肌と服の間くらいの明るい色） */
const figureMaterial = new MeshStandardMaterial({
  color: 0xd8c4b6,
  roughness: 0.85,
})

const unitCylinder = new CylinderGeometry(1, 1, 1, 14)
const unitSphere = new SphereGeometry(1, 18, 14)
const up = new Vector3(0, 1, 0)

const depthMaterial = new ShaderMaterial({
  uniforms: {
    uNear: { value: 1 },
    uFar: { value: 10 },
    uFloorScale: { value: 1 },
  },
  vertexShader: `
    varying float vViewZ;
    varying float vWorldY;
    void main() {
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldY = worldPosition.y;
      vec4 viewPosition = viewMatrix * worldPosition;
      vViewZ = -viewPosition.z;
      gl_Position = projectionMatrix * viewPosition;
    }
  `,
  fragmentShader: `
    uniform float uNear;
    uniform float uFar;
    uniform float uFloorScale;
    varying float vViewZ;
    varying float vWorldY;
    void main() {
      float d = clamp((vViewZ - uNear) / (uFar - uNear), 0.0, 1.0);
      float v = pow(1.0 - d, 1.4);
      // 床（高さ 0 の面）は人形より暗く描き、人形を際立たせる
      if (vWorldY < 0.002) v *= uFloorScale;
      gl_FragColor = vec4(vec3(v), 1.0);
    }
  `,
})

/** 関節を曲げたときに動く先（指で付いてくる点） */
const jointTip = (skeleton: PersonSkeleton, joint: PoseJoint): Vector3 => {
  const k = skeleton.keypoints
  switch (joint) {
    case "body":
    case "torso":
      return k[1]
    case "head":
      return skeleton.headCenter
    case "rightUpperArm":
      return k[3]
    case "rightLowerArm":
      return skeleton.rightHandTip
    case "leftUpperArm":
      return k[6]
    case "leftLowerArm":
      return skeleton.leftHandTip
    case "rightUpperLeg":
      return k[9]
    case "rightLowerLeg":
      return k[10]
    case "leftUpperLeg":
      return k[12]
    case "leftLowerLeg":
      return k[13]
  }
}

/** タップで選びやすいように、手足ごとの真ん中の点 */
const jointHandles = (skeleton: PersonSkeleton) => {
  const k = skeleton.keypoints
  const mid = (a: Vector3, b: Vector3) => a.clone().lerp(b, 0.5)
  return [
    { joint: "head" as const, point: skeleton.headCenter },
    { joint: "torso" as const, point: mid(k[1], skeleton.pelvis) },
    { joint: "body" as const, point: skeleton.pelvis },
    { joint: "rightUpperArm" as const, point: mid(k[2], k[3]) },
    { joint: "rightLowerArm" as const, point: mid(k[3], k[4]) },
    { joint: "leftUpperArm" as const, point: mid(k[5], k[6]) },
    { joint: "leftLowerArm" as const, point: mid(k[6], k[7]) },
    { joint: "rightUpperLeg" as const, point: mid(k[8], k[9]) },
    { joint: "rightLowerLeg" as const, point: mid(k[9], k[10]) },
    { joint: "leftUpperLeg" as const, point: mid(k[11], k[12]) },
    { joint: "leftLowerLeg" as const, point: mid(k[12], k[13]) },
  ]
}

export const createSceneEngine = (
  container: HTMLElement,
  callbacks: SceneEngineCallbacks,
): SceneEngine => {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = SRGBColorSpace
  renderer.domElement.style.display = "block"
  renderer.domElement.style.width = "100%"
  renderer.domElement.style.height = "100%"
  renderer.domElement.style.touchAction = "none"
  container.appendChild(renderer.domElement)

  // ポーズの見え方は 2D で重ねて描く
  const overlay = document.createElement("canvas")
  Object.assign(overlay.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    display: "none",
  })
  container.appendChild(overlay)

  const scene = new Scene()
  const backgroundColor = 0x1f2430
  renderer.setClearColor(backgroundColor, 1)

  const hemisphere = new HemisphereLight(0xffffff, 0x445066, 1.6)
  scene.add(hemisphere)
  const ambientBase = new AmbientLight(0xffffff, 0.35)
  scene.add(ambientBase)
  const sun = new DirectionalLight(0xffffff, 1.6)
  sun.position.set(3, 6, 4)
  scene.add(sun)

  const grid = new GridHelper(12, 24, 0x7a8499, 0x3a4152)
  scene.add(grid)

  // 奥行きの画像にだけ出す床
  const floor = new Mesh(
    new PlaneGeometry(60, 60),
    new MeshBasicMaterial({ color: 0x000000 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.visible = false
  scene.add(floor)

  const peopleGroup = new Group()
  scene.add(peopleGroup)

  // 影だけを受ける床（光源があるときだけ、見た目の画面に出す）
  const shadowFloor = new Mesh(
    new PlaneGeometry(60, 60),
    new ShadowMaterial({ opacity: 0.4 }),
  )
  shadowFloor.rotation.x = -Math.PI / 2
  shadowFloor.position.y = 0.001
  shadowFloor.receiveShadow = true
  shadowFloor.visible = false
  scene.add(shadowFloor)

  const camera = new PerspectiveCamera(35, 1, 0.05, 200)
  const lightRig = createLightRig({
    scene,
    camera,
    renderer,
    base: {
      items: [
        [hemisphere, 1.6, 0.7],
        [ambientBase, 0.35, 0.2],
        [sun, 1.6, 0],
      ],
    },
    onChange: (id, light, isEnd) => callbacks.onLightChange?.(id, light, isEnd),
    requestRender: () => requestRender(),
  })
  // 光源の目印は見た目の画面だけ（画像を描くときは隠す）
  lightRig.group.visible = false

  let cameraState: SceneCamera = {
    azimuth: 0,
    elevation: 5,
    distance: 4.2,
    fov: 35,
    roll: 0,
    target: { x: 0, y: 0.85, z: 0 },
  }
  let people: ScenePerson[] = []
  let skeletons = new Map<string, PersonSkeleton>()
  let selectedId: string | null = null
  let viewMode: SceneViewMode = "model"
  let isJointMode = false
  let selectedJoint: PoseJoint | null = null
  let aspect = 1
  let hasBackdrop = false
  let isFigureRender = false
  let isCompositeBackdrop = false
  let isDisposed = false
  let frame = 0

  const materials: Material[] = []

  const applyCamera = () => {
    const e = (cameraState.elevation * Math.PI) / 180
    const a = (cameraState.azimuth * Math.PI) / 180
    const t = cameraState.target
    camera.position.set(
      t.x + cameraState.distance * Math.cos(e) * Math.sin(a),
      t.y + cameraState.distance * Math.sin(e),
      t.z + cameraState.distance * Math.cos(e) * Math.cos(a),
    )
    camera.up.set(0, 1, 0)
    camera.lookAt(t.x, t.y, t.z)
    camera.rotateZ((-cameraState.roll * Math.PI) / 180)
    camera.fov = cameraState.fov
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  const segment = (
    from: Vector3,
    to: Vector3,
    radius: number,
    material: Material,
  ) => {
    const length = from.distanceTo(to)
    const mesh = new Mesh(unitCylinder, material)
    mesh.position.copy(from).add(to).multiplyScalar(0.5)
    mesh.scale.set(radius, Math.max(length, 0.0001), radius)
    mesh.quaternion.copy(
      new Quaternion().setFromUnitVectors(up, to.clone().sub(from).normalize()),
    )
    return mesh
  }

  const ball = (center: Vector3, radius: number, material: Material) => {
    const mesh = new Mesh(unitSphere, material)
    mesh.position.copy(center)
    mesh.scale.setScalar(radius)
    return mesh
  }

  const rebuildPeople = () => {
    for (const material of materials) material.dispose()
    materials.length = 0
    peopleGroup.clear()
    skeletons = new Map()

    people.forEach((person, index) => {
      const skeleton = computeSkeleton(person)
      skeletons.set(person.id, skeleton)
      const isSelected = person.id === selectedId
      const material = new MeshStandardMaterial({
        color: personColors[index % personColors.length],
        roughness: 0.6,
        emissive: isSelected ? 0x553344 : 0x000000,
      })
      const accent = new MeshStandardMaterial({
        color: isSelected ? 0xff5c8a : 0x333844,
        roughness: 0.5,
      })
      materials.push(material, accent)

      const group = new Group()
      group.userData.personId = person.id
      const k = skeleton.keypoints
      const s = skeleton.scale
      const jointMaterial = new MeshStandardMaterial({
        color: 0xffd23f,
        roughness: 0.5,
        emissive: 0x664400,
      })
      materials.push(jointMaterial)
      const add = (mesh: Mesh, joint?: PoseJoint) => {
        mesh.userData.personId = person.id
        if (joint !== undefined) {
          mesh.userData.joint = joint
          if (isJointMode && isSelected && joint === selectedJoint) {
            mesh.material = jointMaterial
          }
        }
        group.add(mesh)
      }
      // 胴体
      const chest = k[1].clone().lerp(skeleton.pelvis, 0.12)
      add(segment(skeleton.pelvis, chest, 0.1 * s, material), "torso")
      add(segment(k[2], k[5], 0.055 * s, material), "torso")
      add(segment(k[8], k[11], 0.075 * s, material), "body")
      add(ball(skeleton.pelvis, 0.11 * s, material), "body")
      add(segment(k[1], skeleton.headCenter, 0.04 * s, material), "head")
      // 頭と、向きが分かるように鼻
      add(ball(skeleton.headCenter, skeleton.headRadius, material), "head")
      add(ball(k[0], 0.028 * s, accent))
      // 腕
      for (const [shoulder, elbow, wrist, tip, upper, lower] of [
        [
          k[2],
          k[3],
          k[4],
          skeleton.rightHandTip,
          "rightUpperArm",
          "rightLowerArm",
        ],
        [
          k[5],
          k[6],
          k[7],
          skeleton.leftHandTip,
          "leftUpperArm",
          "leftLowerArm",
        ],
      ] as const) {
        add(ball(shoulder, 0.055 * s, material), upper)
        add(segment(shoulder, elbow, 0.042 * s, material), upper)
        add(ball(elbow, 0.04 * s, material), lower)
        add(segment(elbow, wrist, 0.036 * s, material), lower)
        add(ball(tip, 0.042 * s, material), lower)
        add(segment(wrist, tip, 0.032 * s, material), lower)
      }
      // 脚
      for (const [hip, knee, ankle, toe, upper, lower] of [
        [
          k[8],
          k[9],
          k[10],
          skeleton.rightToe,
          "rightUpperLeg",
          "rightLowerLeg",
        ],
        [k[11], k[12], k[13], skeleton.leftToe, "leftUpperLeg", "leftLowerLeg"],
      ] as const) {
        add(segment(hip, knee, 0.065 * s, material), upper)
        add(ball(knee, 0.058 * s, material), lower)
        add(segment(knee, ankle, 0.05 * s, material), lower)
        add(ball(ankle, 0.045 * s, material), lower)
        add(segment(ankle, toe, 0.04 * s, accent), lower)
      }
      peopleGroup.add(group)
    })
  }

  const project = (point: Vector3, width: number, height: number) => {
    const p = point.clone().project(camera)
    return {
      x: ((p.x + 1) / 2) * width,
      y: ((1 - p.y) / 2) * height,
      isBehind: p.z > 1,
    }
  }

  const projectPeople = (width: number, height: number) => {
    const result: ProjectedKeypoint[][] = []
    for (const person of people) {
      const skeleton = skeletons.get(person.id)
      if (skeleton === undefined) continue
      const visible = findVisibleKeypoints(skeleton, camera.position)
      result.push(
        skeleton.keypoints.map((point, index) => {
          if (!visible[index]) return null
          const p = project(point, width, height)
          if (p.isBehind) return null
          return { x: p.x, y: p.y }
        }),
      )
    }
    return result
  }

  const drawOverlay = () => {
    if (viewMode !== "pose") {
      overlay.style.display = "none"
      return
    }
    overlay.style.display = "block"
    const width = overlay.clientWidth
    const height = overlay.clientHeight
    const ratio = Math.min(window.devicePixelRatio, 2)
    overlay.width = Math.max(1, Math.round(width * ratio))
    overlay.height = Math.max(1, Math.round(height * ratio))
    const ctx = overlay.getContext("2d")
    if (ctx === null) return
    drawOpenpose(
      ctx,
      overlay.width,
      overlay.height,
      projectPeople(overlay.width, overlay.height),
    )
  }

  /** 奥行きの画像の描き方（scene3dDepthStyles。モデルの種類で変える） */
  let depthOptions = { farMargin: 2.5, floorScale: 1 }

  /** 奥行きの近い・遠いを人形に合わせる */
  const fitDepthRange = () => {
    const forward = new Vector3()
    camera.getWorldDirection(forward)
    let near = Number.POSITIVE_INFINITY
    let far = 0
    for (const skeleton of skeletons.values()) {
      for (const point of [...skeleton.keypoints, skeleton.headCenter]) {
        const d = point.clone().sub(camera.position).dot(forward)
        near = Math.min(near, d)
        far = Math.max(far, d)
      }
    }
    if (!Number.isFinite(near)) {
      near = 1
      far = 5
    }
    depthMaterial.uniforms.uNear.value = Math.max(0.01, near - 0.35)
    depthMaterial.uniforms.uFar.value =
      far + Math.max(depthOptions.farMargin, far - near)
    depthMaterial.uniforms.uFloorScale.value = depthOptions.floorScale
  }

  const renderScene = () => {
    applyCamera()
    if (isFigureRender) {
      scene.overrideMaterial = figureMaterial
      grid.visible = false
      floor.visible = false
      renderer.setClearColor(0x000000, 0)
    } else if (viewMode === "depth") {
      fitDepthRange()
      scene.overrideMaterial = depthMaterial
      grid.visible = false
      floor.visible = true
      renderer.setClearColor(0x000000, 1)
    } else {
      scene.overrideMaterial = null
      grid.visible = true
      floor.visible = false
      // 背景の画像があるときは地を透かして、後ろの画像を見せる（骨格の見え方は 2D で上に重ねるのでそのまま）
      renderer.setClearColor(
        backgroundColor,
        hasBackdrop && viewMode === "model"
          ? isCompositeBackdrop
            ? 0
            : 0.25
          : 1,
      )
    }
    const isView =
      !isFigureRender && viewMode === "model" && lightRig.hasLights()
    if (lightRig.hasLights()) {
      lightRig.markShadowCasters([peopleGroup], [])
    }
    shadowFloor.visible = isView
    lightRig.group.visible = !isFigureRender && viewMode === "model"
    renderer.render(scene, camera)
    shadowFloor.visible = false
    lightRig.group.visible = false
    drawOverlay()
  }

  const requestRender = () => {
    if (frame !== 0 || isDisposed) return
    frame = requestAnimationFrame(() => {
      frame = 0
      renderScene()
    })
  }

  const resize = () => {
    const width = container.clientWidth
    const height = container.clientHeight
    if (width === 0 || height === 0) return
    renderer.setSize(width, height, false)
    requestRender()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(container)

  // ---------- 操作（ドラッグで回す・人形を動かす、ホイール / ピンチで寄る） ----------

  const raycaster = new Raycaster()
  const floorPlane = new Plane(new Vector3(0, 1, 0), 0)
  const pointers = new Map<number, { x: number; y: number }>()
  let drag:
    | { kind: "orbit"; x: number; y: number }
    | { kind: "pan"; x: number; y: number }
    | { kind: "move"; id: string; offsetX: number; offsetZ: number }
    | { kind: "bend"; id: string; joint: PoseJoint; x: number; y: number }
    | { kind: "pinch"; distance: number; midX: number; midY: number }
    | null = null

  const toNdc = (clientX: number, clientY: number) => {
    const rect = renderer.domElement.getBoundingClientRect()
    return new Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )
  }

  const floorPoint = (clientX: number, clientY: number) => {
    raycaster.setFromCamera(toNdc(clientX, clientY), camera)
    const point = new Vector3()
    return raycaster.ray.intersectPlane(floorPlane, point) ? point : null
  }

  const pickPerson = (clientX: number, clientY: number) => {
    raycaster.setFromCamera(toNdc(clientX, clientY), camera)
    const hit = raycaster.intersectObjects(peopleGroup.children, true)[0]
    const id = hit?.object.userData.personId
    return typeof id === "string" ? id : null
  }

  /**
   * 指の下の手足。細い手足は指で当てにくいので、当たらなければ近くの関節（画面で 28px 以内）を選ぶ
   */
  const pickJoint = (clientX: number, clientY: number) => {
    raycaster.setFromCamera(toNdc(clientX, clientY), camera)
    const hit = raycaster.intersectObjects(peopleGroup.children, true)[0]
    const personId = hit?.object.userData.personId
    const joint = hit?.object.userData.joint
    if (typeof personId === "string" && typeof joint === "string") {
      return { personId, joint: joint as PoseJoint }
    }
    const rect = renderer.domElement.getBoundingClientRect()
    let best: { personId: string; joint: PoseJoint; d: number } | null = null
    for (const person of people) {
      const skeleton = skeletons.get(person.id)
      if (skeleton === undefined) continue
      for (const item of jointHandles(skeleton)) {
        const p = project(item.point, rect.width, rect.height)
        if (p.isBehind) continue
        const d = Math.hypot(
          p.x - (clientX - rect.left),
          p.y - (clientY - rect.top),
        )
        if (d < 28 && (best === null || d < best.d)) {
          best = { personId: person.id, joint: item.joint, d }
        }
      }
    }
    return best ? { personId: best.personId, joint: best.joint } : null
  }

  /**
   * 指の動きに手足の先が付いてくるように曲げる角度。
   * 前後（pitch）・横（roll）を少し動かしたときに先が画面でどちらへ動くかを測り、指の動きに近くなる組み合わせを解く
   */
  const findBendDelta = (
    person: ScenePerson,
    joint: PoseJoint,
    dx: number,
    dy: number,
  ) => {
    const rect = renderer.domElement.getBoundingClientRect()
    const tipOf = (target: ScenePerson) => {
      const point = jointTip(computeSkeleton(target), joint)
      return project(point, rect.width, rect.height)
    }
    const step = 4
    const base = tipOf(person)
    const moved = (axis: "pitch" | "roll") => {
      const rotation = person.pose[joint]
      const p = tipOf({
        ...person,
        pose: {
          ...person.pose,
          [joint]: { ...rotation, [axis]: rotation[axis] + step },
        },
      })
      return { x: (p.x - base.x) / step, y: (p.y - base.y) / step }
    }
    const a = moved("pitch")
    const b = moved("roll")
    // [a b] [pitch roll]^T = [dx dy] を、動きにくい向きで暴れないよう少しだけ抑えて解く
    const damping = 0.5
    const m11 = a.x * a.x + a.y * a.y + damping
    const m12 = a.x * b.x + a.y * b.y
    const m22 = b.x * b.x + b.y * b.y + damping
    const r1 = a.x * dx + a.y * dy
    const r2 = b.x * dx + b.y * dy
    const det = m11 * m22 - m12 * m12
    if (Math.abs(det) < 1e-9) return { pitch: 0, roll: 0 }
    const clamp = (value: number) => Math.max(-25, Math.min(25, value))
    return {
      pitch: clamp((m22 * r1 - m12 * r2) / det),
      roll: clamp((m11 * r2 - m12 * r1) / det),
    }
  }

  const emitCamera = () => {
    callbacks.onChangeCamera({
      ...cameraState,
      target: { ...cameraState.target },
    })
  }

  const pan = (dx: number, dy: number) => {
    const height = renderer.domElement.clientHeight || 1
    const perPixel =
      (2 * cameraState.distance * Math.tan((cameraState.fov * Math.PI) / 360)) /
      height
    const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
    const cameraUp = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1)
    const move = right
      .multiplyScalar(-dx * perPixel)
      .add(cameraUp.multiplyScalar(dy * perPixel))
    cameraState.target = {
      x: cameraState.target.x + move.x,
      y: Math.max(0, cameraState.target.y + move.y),
      z: cameraState.target.z + move.z,
    }
  }

  const zoom = (factor: number) => {
    cameraState.distance = Math.min(
      20,
      Math.max(0.4, cameraState.distance * factor),
    )
  }

  const onPointerDown = (event: PointerEvent) => {
    // 光源のギズモをつかんだ（TransformControls が先に受け取っている）
    if (lightRig.isDragging()) {
      drag = null
      return
    }
    renderer.domElement.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()]
      drag = {
        kind: "pinch",
        distance: Math.hypot(a.x - b.x, a.y - b.y),
        midX: (a.x + b.x) / 2,
        midY: (a.y + b.y) / 2,
      }
      return
    }
    if (event.button === 2 || event.shiftKey) {
      drag = { kind: "pan", x: event.clientX, y: event.clientY }
      return
    }
    if (isJointMode) {
      const picked = pickJoint(event.clientX, event.clientY)
      if (picked !== null) {
        callbacks.onSelectPerson(picked.personId)
        callbacks.onSelectJoint(picked.personId, picked.joint)
        drag = {
          kind: "bend",
          id: picked.personId,
          joint: picked.joint,
          x: event.clientX,
          y: event.clientY,
        }
        return
      }
      drag = { kind: "orbit", x: event.clientX, y: event.clientY }
      return
    }
    if (viewMode === "model") {
      raycaster.setFromCamera(toNdc(event.clientX, event.clientY), camera)
      const lightId = lightRig.pick(raycaster)
      if (lightId !== null) {
        callbacks.onSelectLight?.(lightId)
        drag = null
        return
      }
    }
    const id = pickPerson(event.clientX, event.clientY)
    if (id !== null) {
      callbacks.onSelectPerson(id)
      const person = people.find((item) => item.id === id)
      const point = floorPoint(event.clientX, event.clientY)
      if (person && point) {
        drag = {
          kind: "move",
          id,
          offsetX: person.x - point.x,
          offsetZ: person.z - point.z,
        }
        return
      }
    }
    drag = { kind: "orbit", x: event.clientX, y: event.clientY }
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!pointers.has(event.pointerId)) return
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (drag === null) return
    if (drag.kind === "pinch" && pointers.size >= 2) {
      const [a, b] = [...pointers.values()]
      const distance = Math.hypot(a.x - b.x, a.y - b.y)
      const midX = (a.x + b.x) / 2
      const midY = (a.y + b.y) / 2
      if (distance > 0 && drag.distance > 0) zoom(drag.distance / distance)
      pan(midX - drag.midX, midY - drag.midY)
      drag = { kind: "pinch", distance, midX, midY }
      emitCamera()
      requestRender()
      return
    }
    if (drag.kind === "orbit") {
      const dx = event.clientX - drag.x
      const dy = event.clientY - drag.y
      cameraState.azimuth = normalizeDegrees(cameraState.azimuth - dx * 0.4)
      cameraState.elevation = Math.min(
        89,
        Math.max(-60, cameraState.elevation + dy * 0.3),
      )
      drag = { kind: "orbit", x: event.clientX, y: event.clientY }
      emitCamera()
      requestRender()
      return
    }
    if (drag.kind === "pan") {
      pan(event.clientX - drag.x, event.clientY - drag.y)
      drag = { kind: "pan", x: event.clientX, y: event.clientY }
      emitCamera()
      requestRender()
      return
    }
    if (drag.kind === "bend") {
      const bendId = drag.id
      const person = people.find((item) => item.id === bendId)
      if (person === undefined) return
      const delta = findBendDelta(
        person,
        drag.joint,
        event.clientX - drag.x,
        event.clientY - drag.y,
      )
      drag = { ...drag, x: event.clientX, y: event.clientY }
      if (delta.pitch !== 0 || delta.roll !== 0) {
        callbacks.onRotateJoint(person.id, drag.joint, delta)
      }
      return
    }
    if (drag.kind === "move") {
      const point = floorPoint(event.clientX, event.clientY)
      if (point === null) return
      const x = Math.min(5.5, Math.max(-5.5, point.x + drag.offsetX))
      const z = Math.min(5.5, Math.max(-5.5, point.z + drag.offsetZ))
      callbacks.onMovePerson(drag.id, x, z)
    }
  }

  const onPointerUp = (event: PointerEvent) => {
    pointers.delete(event.pointerId)
    if (pointers.size === 0) {
      drag = null
      return
    }
    // ピンチの片方を離したら、残った指で回す
    const [rest] = [...pointers.values()]
    drag = { kind: "orbit", x: rest.x, y: rest.y }
  }

  const onWheel = (event: WheelEvent) => {
    event.preventDefault()
    zoom(Math.exp(event.deltaY * 0.0015))
    emitCamera()
    requestRender()
  }

  const onContextMenu = (event: Event) => event.preventDefault()

  const element = renderer.domElement
  element.addEventListener("pointerdown", onPointerDown)
  element.addEventListener("pointermove", onPointerMove)
  element.addEventListener("pointerup", onPointerUp)
  element.addEventListener("pointercancel", onPointerUp)
  element.addEventListener("wheel", onWheel, { passive: false })
  element.addEventListener("contextmenu", onContextMenu)

  /** 生成のサイズで 1 回だけ描いて画像にする */
  const renderAtSize = (
    width: number,
    height: number,
    draw: () => string,
  ): string => {
    const previousAspect = aspect
    aspect = width / height
    applyCamera()
    const result = draw()
    aspect = previousAspect
    applyCamera()
    return result
  }

  resize()
  applyCamera()

  return {
    setPeople: (next, nextSelectedId) => {
      people = next
      selectedId = nextSelectedId
      rebuildPeople()
      requestRender()
    },
    setLights: (lights, lightSelectedId) => {
      lightRig.sync({
        lights,
        selectedId: lightSelectedId,
        canEdit: viewMode === "model" && !isJointMode,
      })
      requestRender()
    },
    setCamera: (next) => {
      cameraState = { ...next, target: { ...next.target } }
      requestRender()
    },
    setViewMode: (mode) => {
      viewMode = mode
      requestRender()
    },
    setAspect: (next) => {
      aspect = next
      requestRender()
    },
    setBackdrop: (next, nextIsComposite = false) => {
      if (hasBackdrop === next && isCompositeBackdrop === nextIsComposite) {
        return
      }
      hasBackdrop = next
      isCompositeBackdrop = nextIsComposite
      requestRender()
    },
    setJointMode: (nextIsJointMode, nextSelectedJoint) => {
      if (
        isJointMode === nextIsJointMode &&
        selectedJoint === nextSelectedJoint
      ) {
        return
      }
      isJointMode = nextIsJointMode
      selectedJoint = nextSelectedJoint
      rebuildPeople()
      requestRender()
    },
    renderPoseImage: (width, height) =>
      renderAtSize(width, height, () => {
        const canvas = document.createElement("canvas")
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext("2d")
        if (ctx === null) return ""
        drawOpenpose(ctx, width, height, projectPeople(width, height))
        return canvas.toDataURL("image/png")
      }),
    renderDepthImage: (width, height) =>
      renderAtSize(width, height, () => {
        const previousMode = viewMode
        const previousSize = new Vector2()
        renderer.getSize(previousSize)
        const previousRatio = renderer.getPixelRatio()
        renderer.setPixelRatio(1)
        renderer.setSize(width, height, false)
        viewMode = "depth"
        renderScene()
        // 描いた直後（同じタスクの中）なら preserveDrawingBuffer 無しで読める
        const dataUrl = renderer.domElement.toDataURL("image/png")
        viewMode = previousMode
        renderer.setPixelRatio(previousRatio)
        renderer.setSize(previousSize.x, previousSize.y, false)
        renderScene()
        return dataUrl
      }),
    renderFigureImage: (width, height) =>
      renderAtSize(width, height, () => {
        const previousSize = new Vector2()
        renderer.getSize(previousSize)
        const previousRatio = renderer.getPixelRatio()
        renderer.setPixelRatio(1)
        renderer.setSize(width, height, false)
        isFigureRender = true
        renderScene()
        const dataUrl = renderer.domElement.toDataURL("image/png")
        isFigureRender = false
        renderer.setPixelRatio(previousRatio)
        renderer.setSize(previousSize.x, previousSize.y, false)
        renderScene()
        return dataUrl
      }),
    findPersonAt: (clientX, clientY) => {
      applyCamera()
      const hit = pickPerson(clientX, clientY)
      if (hit !== null) return hit
      // 細い手足の間に落としたときも、近く（画面で 40px 以内）の人形にする
      const rect = renderer.domElement.getBoundingClientRect()
      let best: { id: string; d: number } | null = null
      for (const person of people) {
        const skeleton = skeletons.get(person.id)
        if (skeleton === undefined) continue
        for (const point of [...skeleton.keypoints, skeleton.headCenter]) {
          const p = project(point, rect.width, rect.height)
          if (p.isBehind) continue
          const d = Math.hypot(
            p.x - (clientX - rect.left),
            p.y - (clientY - rect.top),
          )
          if (d < 40 && (best === null || d < best.d)) {
            best = { id: person.id, d }
          }
        }
      }
      return best?.id ?? null
    },
    findHeadPositions: () => {
      applyCamera()
      return people.flatMap((person) => {
        const skeleton = skeletons.get(person.id)
        if (skeleton === undefined) return []
        const point = skeleton.headCenter
          .clone()
          .add(new Vector3(0, skeleton.headRadius * 2.2, 0))
          .project(camera)
        if (point.z > 1) return []
        return [{ id: person.id, x: (point.x + 1) / 2, y: (1 - point.y) / 2 }]
      })
    },
    findScreenBoxes: () => {
      applyCamera()
      const boxes = new Map<string, SceneBox>()
      for (const person of people) {
        const skeleton = skeletons.get(person.id)
        if (skeleton === undefined) continue
        // 見えない点（後ろ向きの顔など）も範囲には入れる。カメラの後ろの点だけ外す
        const points = skeleton.keypoints
          .map((point) => project(point, 1, 1))
          .filter((p) => !p.isBehind)
        const box = toSceneBox(points)
        if (box !== null) boxes.set(person.id, box)
      }
      return boxes
    },
    findWorldBounds: () => {
      const points = [...skeletons.values()].flatMap((skeleton) => [
        ...skeleton.keypoints,
        skeleton.headCenter,
      ])
      if (points.length === 0) return null
      const pick = (axis: "x" | "y" | "z", f: (...v: number[]) => number) =>
        f(...points.map((p) => p[axis]))
      return {
        min: {
          x: pick("x", Math.min),
          y: pick("y", Math.min),
          z: pick("z", Math.min),
        },
        max: {
          x: pick("x", Math.max),
          y: pick("y", Math.max),
          z: pick("z", Math.max),
        },
      }
    },
    setDepthOptions: (options: Partial<typeof depthOptions>) => {
      depthOptions = { ...depthOptions, ...options }
    },
    findScreenKeypoints: () => {
      applyCamera()
      return people.flatMap((person) => {
        const skeleton = skeletons.get(person.id)
        if (skeleton === undefined) return []
        return [
          skeleton.keypoints
            .map((point) => project(point, 1, 1))
            .filter((p) => !p.isBehind)
            .map((p) => ({ x: p.x, y: p.y })),
        ]
      })
    },
    findScreenOrder: () => {
      applyCamera()
      return people
        .map((person) => {
          const skeleton = skeletons.get(person.id)
          const point = skeleton
            ? skeleton.pelvis.clone()
            : new Vector3(person.x, person.height * 0.5, person.z)
          return { id: person.id, x: point.project(camera).x }
        })
        .sort((a, b) => a.x - b.x)
        .map((item) => item.id)
    },
    findCameraAngle: (personId) => {
      applyCamera()
      const person =
        people.find((item) => item.id === personId) ?? people[0] ?? null
      const skeleton = person ? skeletons.get(person.id) : undefined
      if (!person || skeleton === undefined) return null
      const facing = Math.atan2(
        skeleton.torsoForward.x,
        skeleton.torsoForward.z,
      )
      const toCamera = Math.atan2(
        camera.position.x - skeleton.pelvis.x,
        camera.position.z - skeleton.pelvis.z,
      )
      const points = [
        ...skeleton.keypoints,
        skeleton.headCenter.clone().add(new Vector3(0, skeleton.headRadius, 0)),
        skeleton.rightToe,
        skeleton.leftToe,
      ].map((point) => point.clone().project(camera))
      const ys = points.map((point) => point.y)
      const framing = (Math.max(...ys) - Math.min(...ys)) / 2
      return {
        relativeAzimuth: normalizeDegrees(
          ((toCamera - facing) * 180) / Math.PI,
        ),
        elevation: cameraState.elevation,
        roll: cameraState.roll,
        framing,
        fov: cameraState.fov,
      }
    },
    dispose: () => {
      isDisposed = true
      lightRig.dispose()
      if (frame !== 0) cancelAnimationFrame(frame)
      observer.disconnect()
      element.removeEventListener("pointerdown", onPointerDown)
      element.removeEventListener("pointermove", onPointerMove)
      element.removeEventListener("pointerup", onPointerUp)
      element.removeEventListener("pointercancel", onPointerUp)
      element.removeEventListener("wheel", onWheel)
      element.removeEventListener("contextmenu", onContextMenu)
      for (const material of materials) material.dispose()
      floor.geometry.dispose()
      grid.dispose()
      renderer.dispose()
      element.remove()
      overlay.remove()
    },
  }
}
