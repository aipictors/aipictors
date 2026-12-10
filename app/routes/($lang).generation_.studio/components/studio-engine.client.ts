import {
  createAnimalMesh,
  isAnimalShape,
} from "~/routes/($lang).generation_.studio/components/studio-animal-mesh.client"
import { type VRM, VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm"
import {
  AmbientLight,
  Bone,
  Box3,
  Box3Helper,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Euler,
  GridHelper,
  Group,
  HemisphereLight,
  LatheGeometry,
  type LineBasicMaterial,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshNormalMaterial,
  MeshStandardMaterial,
  type Object3D,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SkinnedMesh,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three"
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js"
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import {
  loadStudioLibraryCategory,
  toStudioLibraryCategory,
} from "~/routes/($lang).generation_.studio/utils/studio-object-library"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import {
  computeSkeleton,
  drawOpenpose,
  findVisibleKeypoints,
  normalizeDegrees,
  type PersonSkeleton,
  type PoseJoint,
  type ProjectedKeypoint,
  type ScenePerson,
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
import {
  createStudioDoll,
  type StudioDoll,
  type StudioDollTemplate,
  toStudioDollTemplate,
} from "~/routes/($lang).generation_.studio/components/studio-doll.client"
import {
  findCharacterModel,
  findStudioObject,
  type StudioObject,
} from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import {
  type DepthOverlapMode,
  softenDepthPixels,
} from "~/routes/($lang).generation_.studio/utils/studio-depth-overlap"
import {
  normalizeGuides,
  type StudioPoint,
  studioDollUrls,
  toHairExtentPoints,
  toTuftPoints,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import {
  toExpressionWeights,
  toFaceRig,
} from "~/routes/($lang).generation_.studio/utils/studio-expression"
import {
  findCannyEdges,
  toLinePixels,
} from "~/routes/($lang).generation_.studio/utils/studio-edge-image"
import { loadDrawingImage } from "~/routes/($lang).generation_.studio/utils/studio-scene-store"
import { isDepthLayer } from "~/routes/($lang).generation_.studio/utils/studio-generation"
import {
  drawOpenposeHands,
  normalizeHands,
  studioFingerBoneNames,
  toAnkleRotation,
  toFingerRotations,
  toHandKeypoints,
  toToeRotations,
  toWristRotation,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"
import {
  is3dLayer,
  isDollCharacter,
  type Studio3dLayer,
  type StudioCamera,
  type StudioPersonLayer,
  type StudioScene,
  type StudioTransform,
} from "~/routes/($lang).generation_.studio/utils/studio-state"
import {
  type StudioVrmBoneName,
  toVrmBoneRotations,
  toVrmSkeleton,
} from "~/routes/($lang).generation_.studio/utils/studio-vrm-pose"

/**
 * 3Dスタジオの three.js 部分。人物（VRM）・家具を並べ、ギズモで動かし、
 * 生成に使う骨格（OpenPose）・奥行きの画像を描く。three.js ごと、開いたときに読み込む
 */

export type StudioGizmoMode = "select" | "translate" | "rotate" | "scale"

export type StudioViewMode = "model" | "pose" | "depth" | "region"

/** 生成の枠（3D の画面の中の、生成する画像の範囲。px） */
export type StudioFrameRect = {
  left: number
  top: number
  width: number
  height: number
}

export type StudioEngineCallbacks = {
  onSelect: (layerId: string | null) => void
  /** ギズモ・ドラッグで動かした（isEnd は指を離したとき） */
  onTransform: (
    layerId: string,
    transform: StudioTransform,
    isEnd: boolean,
  ) => void
  onChangeCamera: (camera: StudioCamera) => void
  /** 光源をドラッグで動かした（位置・向く先。isEnd は指を離したとき） */
  onLightChange?: (layerId: string, light: SceneLight, isEnd: boolean) => void
  onSelectJoint: (layerId: string, joint: PoseJoint) => void
  /** 関節の丸いハンドルを、動かさずにタップした */
  onTapHandle?: (layerId: string, joint: PoseJoint) => void
  onRotateJoint: (
    layerId: string,
    joint: PoseJoint,
    delta: { pitch: number; roll: number },
    /** 1 回のドラッグの印（手首・足首で 2 つの関節を曲げても、履歴は 1 回分にまとめる） */
    dragKey?: string,
  ) => void
  /** 腰のハンドルをドラッグした（足は床に付けたまま、腰を世界の向きに delta メートル動かす） */
  onMoveHip?: (
    layerId: string,
    delta: { x: number; y: number; z: number },
    dragKey: string,
  ) => void
  /** 読み込み中の数が変わった */
  onLoadingChange: (count: number) => void
  onFrameChange: (rect: StudioFrameRect) => void
  /** 読み込みに失敗した */
  onError: (message: string) => void
  /** 描き直した（浮かぶツールバーの位置を合わせる） */
  onRender?: () => void
  /** 髪の房の制御点を動かした（頭の座標。isEnd は指を離したとき） */
  onMoveHairPoint?: (
    layerId: string,
    tuftId: string,
    index: number,
    point: StudioPoint,
    isEnd: boolean,
  ) => void
}

export type StudioEngine = {
  setScene: (scene: StudioScene) => void
  setGizmoMode: (mode: StudioGizmoMode) => void
  setViewMode: (mode: StudioViewMode) => void
  /** 生成のサイズの縦横比（幅 / 高さ） */
  setAspect: (aspect: number) => void
  setJointMode: (isJointMode: boolean, joint: PoseJoint | null) => void
  /** デッサン人形の髪の房の制御点を出す（null で消す） */
  setHairEdit: (target: { layerId: string; tuftId: string } | null) => void
  /** 奥行きの画像の描き方（findScene3dDepthStyle） */
  setDepthOptions: (options: { farMargin: number; floorScale: number }) => void
  /** 重なり（貫通）の補正の切り替え（比較用） */
  setOverlapOptions: (options: Partial<OverlapOptions>) => void
  /** ドラッグを人物・物の移動に使わない（描画中） */
  setInteractive: (isInteractive: boolean) => void
  renderPoseImage: (width: number, height: number) => string
  /** 骨格画像に手の 21 点を描くか（既定は描く） */
  setHandKeypoints: (enabled: boolean) => void
  renderDepthImage: (width: number, height: number) => string
  /** 3D の見た目だけ（地は透明）。背景・描画と重ねてプレビューにする */
  renderModelImage: (width: number, height: number) => string
  /** 法線の画像（PNG）。書き出し用 */
  renderNormalImage: (width: number, height: number) => string
  /** 線画（Canny 相当、黒地に白い線）の画像（PNG）。書き出し用 */
  renderLineImage: (width: number, height: number) => string
  /** 画面の左から順の、生成に使う人物の ID */
  findScreenOrder: () => string[]
  /** 人物の画面の上の範囲（生成の枠の幅・高さに対する 0〜1） */
  findScreenBoxes: () => Map<string, SceneBox>
  /** 人物の骨格の点（生成の枠に対する 0〜1） */
  findScreenKeypoints: () => Map<string, { x: number; y: number }[]>
  findCameraAngle: (layerId: string | null) => CameraAngle | null
  /** 人物の骨格がある範囲（床の上の座標、m） */
  findWorldBounds: () => {
    min: { x: number; y: number; z: number }
    max: { x: number; y: number; z: number }
  } | null
  /** 計測用（開発中のみ使う）: 人物ごとの骨のワールド座標と、体の頂点（間引き）・いちばん近い骨の名前 */
  findWorldMesh: (stride?: number) => {
    id: string
    bones: Record<
      string,
      { parent: string | null; p: [number, number, number] }
    >
    verts: number[]
    vertBone: string[]
  }[]
  getFrameRect: () => StudioFrameRect
  /** 人物・物の頭の上（3D の画面の左上からの px）。浮かぶツールバー・吹き出しを置く。見えなければ null */
  findScreenAnchor: (layerId: string) => { x: number; y: number } | null
  /** 選んだ人物の丸いハンドルの位置（3D の画面の左上からの px。確認用） */
  findScreenHandles: () => { joint: PoseJoint; x: number; y: number }[]
  dispose: () => void
}

const deg = Math.PI / 180

const occluderMaterial = new MeshBasicMaterial({ side: DoubleSide })

/** 描いた奥行きの canvas の、重なりの境目を直して PNG にする */
const softenDepthOverlap = (
  source: HTMLCanvasElement,
  width: number,
  height: number,
  mode: DepthOverlapMode,
): string => {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (ctx === null) return source.toDataURL("image/png")
  ctx.drawImage(source, 0, 0)
  const image = ctx.getImageData(0, 0, width, height)
  softenDepthPixels(image.data, width, height, mode)
  ctx.putImageData(image, 0, 0)
  return canvas.toDataURL("image/png")
}

/** 体どうし・体と物が重なっているときの制御画像の補正 */
export type OverlapOptions = {
  /** 骨格: 手前の人物・物に隠れた関節を描かない（off: 全部描く） */
  pose: "off" | "drop"
  /** 隠す相手（people: 人物だけ、all: 人物と物） */
  occluders: "people" | "all"
  /** 奥行き: 前後の差が大きい境目の奥側に隙間を入れる（gap）、境目をぼかす（blur） */
  depth: "off" | DepthOverlapMode
}

/**
 * 比較（人物 2〜3 人が深く重なるシーン・3 つの seed）で、骨格で決めた腕・手が描かれたのは
 * 補正なし 1〜2/6、骨格だけ補正 4/6、骨格＋奥行きのぼかし 5/6。1 人のシーンは変わらなかった。
 * gap（境目を黒くする）は効果が無く、物（椅子・机）まで隠す扱いは膝・腰が消えるので使わない
 */
export const defaultOverlapOptions: OverlapOptions = {
  pose: "drop",
  occluders: "people",
  depth: "blur",
}

const depthMaterial = new ShaderMaterial({
  uniforms: {
    uNear: { value: 1 },
    uFar: { value: 10 },
    uFloorScale: { value: 1 },
  },
  // VRM は骨で曲げるので、skinning の部品を入れる（入れないと T ポーズのまま描かれる）
  vertexShader: `
    #include <common>
    #include <morphtarget_pars_vertex>
    #include <skinning_pars_vertex>
    varying float vViewZ;
    varying float vWorldY;
    void main() {
      #include <skinbase_vertex>
      #include <begin_vertex>
      #include <morphtarget_vertex>
      #include <skinning_vertex>
      vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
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
      if (vWorldY < 0.002) v *= uFloorScale;
      gl_FragColor = vec4(vec3(v), 1.0);
    }
  `,
  side: DoubleSide,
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

/**
 * 人物を選んだときに出す丸いハンドル（手首・足首・肘・膝・頭・腰）。
 * 手首・足首は肩（もも）から 2 本の骨で付いてくる（2 ボーン IK のように、先をつかんで引っ張れる）
 */
type EditHandle = {
  point: Vector3
  /** 曲げる関節（先に動かす順）。tip はその関節を曲げたときに指に付いてくる点の関節 */
  chain: { joint: PoseJoint; tip: PoseJoint; weight: number }[]
  /** タップで開く関節 */
  joint: PoseJoint
  /** 腰のハンドル: ドラッグで腰の位置・高さを動かす（足は床に付けたまま） */
  isHip?: boolean
}

const editHandles = (skeleton: PersonSkeleton): EditHandle[] => {
  const k = skeleton.keypoints
  const arm = (side: "right" | "left"): EditHandle[] => {
    const upper = `${side}UpperArm` as PoseJoint
    const lower = `${side}LowerArm` as PoseJoint
    const elbow = side === "right" ? k[3] : k[6]
    const hand = side === "right" ? skeleton.rightHandTip : skeleton.leftHandTip
    return [
      {
        point: elbow,
        chain: [{ joint: upper, tip: upper, weight: 1 }],
        joint: upper,
      },
      {
        point: hand,
        chain: [
          { joint: upper, tip: lower, weight: 0.5 },
          { joint: lower, tip: lower, weight: 1 },
        ],
        joint: lower,
      },
    ]
  }
  const leg = (side: "right" | "left"): EditHandle[] => {
    const upper = `${side}UpperLeg` as PoseJoint
    const lower = `${side}LowerLeg` as PoseJoint
    const knee = side === "right" ? k[9] : k[12]
    const ankle = side === "right" ? k[10] : k[13]
    return [
      {
        point: knee,
        chain: [{ joint: upper, tip: upper, weight: 1 }],
        joint: upper,
      },
      {
        point: ankle,
        chain: [
          { joint: upper, tip: lower, weight: 0.5 },
          { joint: lower, tip: lower, weight: 1 },
        ],
        joint: lower,
      },
    ]
  }
  return [
    {
      point: skeleton.headCenter,
      chain: [{ joint: "head", tip: "head", weight: 1 }],
      joint: "head",
    },
    {
      // 上半身は背骨の途中、腰（骨盤）は腰のハンドルで別に動かす
      point: k[1].clone().lerp(skeleton.pelvis, 0.5),
      chain: [{ joint: "torso", tip: "torso", weight: 1 }],
      joint: "torso",
    },
    {
      point: skeleton.pelvis,
      chain: [],
      joint: "body",
      isHip: true,
    },
    ...arm("right"),
    ...arm("left"),
    ...leg("right"),
    ...leg("left"),
  ]
}

/** 人物のレイヤーを、骨格の計算（scene-3d の computeSkeleton）に渡す形にする */
const toScenePerson = (layer: StudioPersonLayer): ScenePerson => ({
  id: layer.id,
  x: layer.transform.position.x,
  z: layer.transform.position.z,
  yaw: layer.transform.rotation.y,
  height: layer.height * layer.transform.scale.y,
  pose: layer.pose,
})

/** 形を作る素材（カップ・カーテンなど） */
const createProceduralMesh = (object: StudioObject): Object3D => {
  if (isAnimalShape(object.procedural)) {
    return createAnimalMesh(object.procedural, object.color)
  }
  const material = new MeshStandardMaterial({
    color: object.color ?? "#cccccc",
    roughness: 0.8,
    side: DoubleSide,
  })
  if (object.procedural === "cup") {
    const points = [
      new Vector2(0, 0),
      new Vector2(0.035, 0),
      new Vector2(0.04, 0.09),
      new Vector2(0.037, 0.09),
      new Vector2(0.032, 0.006),
      new Vector2(0, 0.006),
    ]
    return new Mesh(new LatheGeometry(points, 24), material)
  }
  if (object.procedural === "curtain") {
    const geometry = new PlaneGeometry(0.9, 2.2, 36, 1)
    const position = geometry.attributes.position
    for (let i = 0; i < position.count; i += 1) {
      const x = position.getX(i)
      position.setZ(i, Math.sin(x * 28) * 0.03)
      position.setY(i, position.getY(i) + 1.1)
    }
    geometry.computeVertexNormals()
    return new Mesh(geometry, material)
  }
  if (object.procedural === "cylinder") {
    const mesh = new Mesh(new CylinderGeometry(0.2, 0.2, 1, 24), material)
    mesh.position.y = 0.5
    return mesh
  }
  const mesh = new Mesh(new BoxGeometry(0.5, 0.5, 0.5), material)
  mesh.position.y = 0.25
  return mesh
}

/** 作り直しが要る素材の ID（人物のモデル・物の素材） */
const toSourceKey = (layer: Studio3dLayer) =>
  layer.kind === "person"
    ? isDollCharacter(layer.characterId)
      ? layer.characterId
      : `vrm:${layer.characterId}`
    : layer.board
      ? `${layer.objectId}:${layer.board.imageId ?? ""}:${layer.board.aspect}`
      : layer.objectId

type LayerEntry = {
  layer: Studio3dLayer
  root: Group
  /** 素材の大きさを合わせる入れ物（人物は身長、物は fit） */
  fit: Group
  /** 物の素材の ID・人物のモデルの ID（変わったら作り直す） */
  sourceKey: string
  vrm: VRM | null
  /** デッサン人形（体型・髪・身長が変わったら作り直す。dollKey で見分ける） */
  doll: StudioDoll | null
  dollKey: string
  /** 骨格の外にはみ出す点（髪の先）。範囲・奥行きの幅に入れる */
  extraPoints: Vector3[]
  /** OpenPose の手の 21 点（左・右。指のボーンが無いモデルは null） */
  handPoints: [Vector3[] | null, Vector3[] | null]
  /** VRM の T ポーズの高さ */
  modelHeight: number
  skeleton: PersonSkeleton | null
  materials: Material[]
  isLoading: boolean
}

export const createStudioEngine = (
  container: HTMLElement,
  callbacks: StudioEngineCallbacks,
): StudioEngine => {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = SRGBColorSpace
  Object.assign(renderer.domElement.style, {
    display: "block",
    width: "100%",
    height: "100%",
    touchAction: "none",
    position: "absolute",
    inset: "0",
  })
  container.appendChild(renderer.domElement)

  // 骨格・範囲の見え方は 2D で重ねて描く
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
  renderer.setClearColor(0x000000, 0)

  const hemisphere = new HemisphereLight(0xffffff, 0x556070, 1.5)
  scene.add(hemisphere)
  const ambientBase = new AmbientLight(0xffffff, 0.45)
  scene.add(ambientBase)
  const sun = new DirectionalLight(0xffffff, 1.5)
  sun.position.set(3, 6, 4)
  scene.add(sun)

  let grid = new GridHelper(12, 48, 0x7a8499, 0x4a5163)
  scene.add(grid)

  const floorMaterial = new MeshStandardMaterial({
    color: 0x3a4152,
    roughness: 1,
  })
  const floor = new Mesh(new PlaneGeometry(60, 60), floorMaterial)
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.001
  floor.receiveShadow = true
  scene.add(floor)

  // 奥行きの画像にだけ出す床（生成の奥行きは床の明るさを模型の種類で変える）
  const depthFloor = new Mesh(
    new PlaneGeometry(60, 60),
    new MeshBasicMaterial({ color: 0x000000 }),
  )
  depthFloor.rotation.x = -Math.PI / 2
  depthFloor.visible = false
  scene.add(depthFloor)

  const layersGroup = new Group()
  scene.add(layersGroup)

  // 選んでいる物の縁取り（箱）・足元のリング・ホバーの薄い縁取り
  const selectionGroup = new Group()
  scene.add(selectionGroup)
  const selectionBox = new Box3()
  const selectionHelper = new Box3Helper(selectionBox, 0xa78bfa)
  ;(selectionHelper.material as LineBasicMaterial).depthTest = false
  selectionHelper.renderOrder = 9
  selectionHelper.visible = false
  selectionGroup.add(selectionHelper)
  const hoverBox = new Box3()
  const hoverHelper = new Box3Helper(hoverBox, 0xffffff)
  ;(hoverHelper.material as LineBasicMaterial).depthTest = false
  ;(hoverHelper.material as LineBasicMaterial).transparent = true
  ;(hoverHelper.material as LineBasicMaterial).opacity = 0.45
  hoverHelper.renderOrder = 9
  hoverHelper.visible = false
  selectionGroup.add(hoverHelper)
  const selectionRing = new Mesh(
    new RingGeometry(0.9, 1, 48),
    new MeshBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.5,
      side: DoubleSide,
      depthTest: false,
    }),
  )
  selectionRing.rotation.x = -Math.PI / 2
  selectionRing.renderOrder = 9
  selectionRing.visible = false
  selectionGroup.add(selectionRing)
  let hoveredId: string | null = null

  // ポーズを付けるときの関節の印
  const jointGroup = new Group()
  scene.add(jointGroup)
  const jointGeometry = new SphereGeometry(1, 16, 12)
  const editHandleMaterial = new MeshBasicMaterial({
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.5,
    depthTest: false,
  })
  const jointMaterial = new MeshBasicMaterial({
    color: 0xffffff,
    depthTest: false,
    transparent: true,
    opacity: 0.85,
  })
  const jointSelectedMaterial = new MeshBasicMaterial({
    color: 0xff4fa3,
    depthTest: false,
  })

  // 画面の操作用のカメラ（生成の枠が画面に収まるように画角を広げる）と、生成の画像を描くカメラ
  const camera = new PerspectiveCamera(35, 1, 0.05, 200)
  const outputCamera = new PerspectiveCamera(35, 1, 0.05, 200)

  const transform = new TransformControls(camera, renderer.domElement)
  // 指でつかみやすいように大きめ
  transform.setSize(window.matchMedia("(pointer: coarse)").matches ? 1.4 : 1)
  const transformHelper = transform.getHelper()
  scene.add(transformHelper)

  const lightRig = createLightRig({
    scene,
    camera,
    renderer,
    // 光源があるときは元の照明を弱める（光源の陰影を見せる）。太陽は消す
    base: {
      items: [
        [hemisphere, 1.5, 0.6],
        [ambientBase, 0.45, 0.2],
        [sun, 1.5, 0],
      ],
    },
    onChange: (id, light, isEnd) => callbacks.onLightChange?.(id, light, isEnd),
    requestRender: () => requestRender(),
  })

  let current: StudioScene | null = null
  let cameraState: StudioCamera = {
    azimuth: 20,
    elevation: 8,
    distance: 4.2,
    fov: 27,
    roll: 0,
    target: { x: 0, y: 0.85, z: 0 },
  }
  let gizmoMode: StudioGizmoMode = "translate"
  let viewMode: StudioViewMode = "model"
  let isJointMode = false
  /** 髪の房の制御点を出している房 */
  let hairEdit: { layerId: string; tuftId: string } | null = null
  const hairGroup = new Group()
  scene.add(hairGroup)
  const hairHandleMaterial = new MeshBasicMaterial({
    color: 0x38bdf8,
    depthTest: false,
    transparent: true,
    opacity: 0.9,
  })
  let selectedJoint: PoseJoint | null = null
  let aspect = 1
  let isInteractive = true
  let isDisposed = false
  let frame = 0
  let loadingCount = 0
  let frameRect: StudioFrameRect = { left: 0, top: 0, width: 1, height: 1 }
  let depthOptions = { farMargin: 2.5, floorScale: 1 }

  const entries = new Map<string, LayerEntry>()

  const gltfLoader = new GLTFLoader()
  gltfLoader.register((parser) => new VRMLoaderPlugin(parser))
  // 追加の素材（R2）はメッシュを meshopt で縮めてある
  gltfLoader.setMeshoptDecoder(MeshoptDecoder)
  const objectCache = new Map<string, Promise<GLTF>>()
  let isHandKeypoints = true
  /** デッサン人形の元の形（読みこんだら全員で使う） */
  // デッサン人形の GLB ごとの元の形（女性・男性）
  const dollTemplates = new Map<string, StudioDollTemplate>()
  const dollTemplatePromises = new Map<string, Promise<StudioDollTemplate>>()
  const vrmBufferCache = new Map<string, Promise<ArrayBuffer>>()

  const changeLoading = (delta: number) => {
    loadingCount += delta
    callbacks.onLoadingChange(loadingCount)
  }

  // ---------- カメラ ----------

  /** 生成の枠（画面の中に余白を取って、縦横比を合わせる） */
  const findFrameRect = (): StudioFrameRect => {
    const width = container.clientWidth || 1
    const height = container.clientHeight || 1
    const margin = Math.min(width, height) * 0.05
    const availableWidth = Math.max(1, width - margin * 2)
    const availableHeight = Math.max(1, height - margin * 2)
    const frameWidth = Math.min(availableWidth, availableHeight * aspect)
    const frameHeight = frameWidth / aspect
    return {
      left: (width - frameWidth) / 2,
      top: (height - frameHeight) / 2,
      width: frameWidth,
      height: frameHeight,
    }
  }

  const placeCamera = (target: PerspectiveCamera) => {
    const e = cameraState.elevation * deg
    const a = cameraState.azimuth * deg
    const t = cameraState.target
    target.position.set(
      t.x + cameraState.distance * Math.cos(e) * Math.sin(a),
      t.y + cameraState.distance * Math.sin(e),
      t.z + cameraState.distance * Math.cos(e) * Math.cos(a),
    )
    target.up.set(0, 1, 0)
    target.lookAt(t.x, t.y, t.z)
    target.rotateZ(-cameraState.roll * deg)
  }

  const applyCamera = () => {
    placeCamera(outputCamera)
    outputCamera.fov = cameraState.fov
    outputCamera.aspect = aspect
    outputCamera.updateProjectionMatrix()
    outputCamera.updateMatrixWorld()

    placeCamera(camera)
    const width = container.clientWidth || 1
    const height = container.clientHeight || 1
    // 枠の高さが画面の高さの何割かに合わせて、画面のカメラの画角を広げる（枠の中は生成の画像と同じ見え方）
    const ratio = height / frameRect.height
    camera.fov =
      ((2 * Math.atan(Math.tan((cameraState.fov * deg) / 2) * ratio)) / deg) * 1
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  // ---------- 人物・物 ----------

  const disposeEntry = (entry: LayerEntry) => {
    if (transform.object === entry.root) transform.detach()
    for (const material of entry.materials) material.dispose()
    if (entry.vrm !== null) VRMUtils.deepDispose(entry.vrm.scene)
    entry.doll?.dispose()
    entry.root.removeFromParent()
  }

  const loadVrmBuffer = (url: string) => {
    let promise = vrmBufferCache.get(url)
    if (promise === undefined) {
      promise = fetch(url).then((response) => {
        if (!response.ok) throw new Error(`${response.status} ${url}`)
        return response.arrayBuffer()
      })
      vrmBufferCache.set(url, promise)
    }
    return promise
  }

  const loadObject = (url: string) => {
    let promise = objectCache.get(url)
    if (promise === undefined) {
      promise = gltfLoader.loadAsync(url)
      objectCache.set(url, promise)
    }
    return promise
  }

  /** 素材を fit の大きさに合わせ、足元の真ん中を原点にする */
  const fitObject = (object: Object3D, fit: StudioObject["fit"]) => {
    const box = new Box3().setFromObject(object)
    const size = box.getSize(new Vector3())
    const length = size[fit.axis]
    const scale = length > 0 ? fit.size / length : 1
    // 横と奥だけ別に合わせるとき（高さはそのまま）
    const flat =
      fit.width !== undefined && size.x > 0 ? fit.width / (size.x * scale) : 1
    object.scale.set(
      object.scale.x * scale * flat,
      object.scale.y * scale,
      object.scale.z * scale * flat,
    )
    const center = box.getCenter(new Vector3())
    object.position.x -= center.x * scale * flat
    object.position.z -= center.z * scale * flat
    object.position.y -= box.min.y * scale
  }

  /** 物・人物の素材のマテリアルを、そのレイヤー用に分ける（不透明度を個別に変える） */
  const ownMaterials = (entry: LayerEntry, object: Object3D) => {
    object.traverse((child) => {
      if (!(child instanceof Mesh)) return
      child.userData.layerId = entry.layer.id
      const list: Material[] = Array.isArray(child.material)
        ? child.material
        : [child.material]
      // 不透明度を 1 に戻したときに、元の透過の設定（髪など）に戻せるようにしておく
      const own =
        entry.vrm !== null ? list : list.map((material) => material.clone())
      for (const material of own) {
        material.userData.wasTransparent = material.transparent
        material.userData.wasDepthWrite = material.depthWrite
        material.userData.baseOpacity = material.opacity
      }
      if (entry.vrm !== null) return
      entry.materials.push(...own)
      child.material = own.length === 1 ? own[0] : own
    })
  }

  const applyOpacity = (entry: LayerEntry) => {
    const opacity = entry.layer.opacity
    entry.root.traverse((child) => {
      if (!(child instanceof Mesh)) return
      const list: Material[] = Array.isArray(child.material)
        ? child.material
        : [child.material]
      for (const material of list) {
        const isFaded = opacity < 1
        material.transparent =
          isFaded || material.userData.wasTransparent === true
        material.opacity = (material.userData.baseOpacity ?? 1) * opacity
        material.depthWrite = isFaded
          ? false
          : material.userData.wasDepthWrite !== false
        material.needsUpdate = true
      }
    })
  }

  const createObjectEntry = (layer: Studio3dLayer): LayerEntry => {
    const root = new Group()
    root.userData.layerId = layer.id
    const fit = new Group()
    root.add(fit)
    layersGroup.add(root)
    return {
      layer,
      root,
      fit,
      sourceKey: toSourceKey(layer),
      vrm: null,
      doll: null,
      dollKey: "",
      extraPoints: [],
      handPoints: [null, null],
      modelHeight: 1.55,
      skeleton: null,
      materials: [],
      isLoading: false,
    }
  }

  const loadEntry = (entry: LayerEntry) => {
    const layer = entry.layer
    if (layer.kind === "object") {
      const object = findStudioObject(layer.objectId)
      if (object === null) {
        // 追加の素材はカテゴリの一覧を読んでから置く（保存したシーン・AIで構図）
        const category = toStudioLibraryCategory(layer.objectId)
        if (category === null) return
        entry.isLoading = true
        changeLoading(1)
        loadStudioLibraryCategory(category)
          .then(() => {
            if (isDisposed || entries.get(layer.id) !== entry) return
            if (findStudioObject(layer.objectId) !== null) loadEntry(entry)
          })
          .catch(() => callbacks.onError(layer.objectId))
          .finally(() => {
            entry.isLoading = false
            changeLoading(-1)
            requestRender()
          })
        return
      }
      if (object.procedural === "board") {
        const board = layer.board
        const mesh = new Mesh(
          new PlaneGeometry(board?.aspect ?? 1, 1),
          new MeshBasicMaterial({
            color: object.color ?? "#9aa3b2",
            side: DoubleSide,
          }),
        )
        fitObject(mesh, object.fit)
        entry.fit.add(mesh)
        ownMaterials(entry, mesh)
        applyOpacity(entry)
        if (board?.imageId) {
          const imageId = board.imageId
          void loadDrawingImage(imageId).then((src) => {
            if (src === null || isDisposed || entries.get(layer.id) !== entry) {
              return
            }
            new TextureLoader().load(src, (texture) => {
              if (isDisposed || entries.get(layer.id) !== entry) return
              texture.colorSpace = SRGBColorSpace
              const material = mesh.material as MeshBasicMaterial
              material.map = texture
              material.color.set("#ffffff")
              material.needsUpdate = true
              requestRender()
            })
          })
        }
        return
      }
      if (object.file === null) {
        const mesh = createProceduralMesh(object)
        fitObject(mesh, object.fit)
        entry.fit.add(mesh)
        ownMaterials(entry, mesh)
        applyOpacity(entry)
        return
      }
      entry.isLoading = true
      changeLoading(1)
      loadObject(object.file)
        .then((gltf) => {
          if (isDisposed || entries.get(layer.id) !== entry) return
          const instance = gltf.scene.clone(true)
          fitObject(instance, object.fit)
          entry.fit.add(instance)
          ownMaterials(entry, instance)
          applyOpacity(entry)
        })
        .catch(() => callbacks.onError(object.file ?? ""))
        .finally(() => {
          entry.isLoading = false
          changeLoading(-1)
          requestRender()
        })
      return
    }
    if (isDollCharacter(layer.characterId)) {
      const url = studioDollUrls[layer.characterId]
      const finish = () => {
        applyPose(entry)
        applyOpacity(entry)
        updateGizmo()
        requestRender()
      }
      if (dollTemplates.has(url)) {
        finish()
        return
      }
      entry.isLoading = true
      changeLoading(1)
      let promise = dollTemplatePromises.get(url)
      if (promise === undefined) {
        promise = gltfLoader
          .loadAsync(url)
          .then((gltf) => toStudioDollTemplate(gltf))
        dollTemplatePromises.set(url, promise)
      }
      promise
        .then((template) => {
          dollTemplates.set(url, template)
          if (isDisposed || entries.get(layer.id) !== entry) return
          finish()
        })
        .catch(() => {
          dollTemplatePromises.delete(url)
          callbacks.onError(url)
        })
        .finally(() => {
          entry.isLoading = false
          changeLoading(-1)
          requestRender()
        })
      return
    }
    const model = findCharacterModel(layer.characterId)
    entry.isLoading = true
    changeLoading(1)
    loadVrmBuffer(model.url)
      .then((buffer) => gltfLoader.parseAsync(buffer, ""))
      .then((gltf) => {
        const vrm: VRM | undefined = gltf.userData.vrm
        if (vrm === undefined) throw new Error("not vrm")
        if (isDisposed || entries.get(layer.id) !== entry) {
          VRMUtils.deepDispose(vrm.scene)
          return
        }
        VRMUtils.removeUnnecessaryVertices(vrm.scene)
        VRMUtils.combineSkeletons(vrm.scene)
        vrm.scene.traverse((child) => {
          child.frustumCulled = false
        })
        const box = new Box3().setFromObject(vrm.scene)
        entry.modelHeight = Math.max(0.5, box.max.y - box.min.y)
        entry.vrm = vrm
        entry.fit.add(vrm.scene)
        ownMaterials(entry, vrm.scene)
        applyPose(entry)
        applyOpacity(entry)
      })
      .catch(() => callbacks.onError(model.url))
      .finally(() => {
        entry.isLoading = false
        changeLoading(-1)
        updateGizmo()
        requestRender()
      })
  }

  const applyTransform = (entry: LayerEntry) => {
    const { position, rotation, scale } = entry.layer.transform
    entry.root.position.set(position.x, position.y, position.z)
    entry.root.rotation.set(
      rotation.x * deg,
      rotation.y * deg,
      rotation.z * deg,
    )
    if (entry.layer.kind === "person") {
      // 人物はいつも同じ比率で大きくする
      entry.root.scale.setScalar(scale.y)
    } else {
      entry.root.scale.set(scale.x, scale.y, scale.z)
    }
  }

  const boneNames: StudioVrmBoneName[] = [
    "hips",
    "spine",
    "chest",
    "neck",
    "head",
    "leftUpperArm",
    "leftLowerArm",
    "leftHand",
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
    "leftUpperLeg",
    "leftLowerLeg",
    "leftFoot",
    "rightUpperLeg",
    "rightLowerLeg",
    "rightFoot",
  ]

  /** VRM の骨格（OpenPose の点など）を今のボーンの位置から作る */
  const readVrmSkeleton = (entry: LayerEntry): PersonSkeleton | null => {
    const vrm = entry.vrm
    if (vrm === null) return null
    const humanoid = vrm.humanoid
    const position = (name: Parameters<typeof humanoid.getRawBoneNode>[0]) => {
      const node = humanoid.getRawBoneNode(name)
      return node ? node.getWorldPosition(new Vector3()) : null
    }
    const required = (name: Parameters<typeof humanoid.getRawBoneNode>[0]) =>
      position(name) ?? new Vector3()
    const headNode = humanoid.getNormalizedBoneNode("head")
    // 正規化したボーンは T ポーズで回転が 0 なので、世界の回転がそのまま顔の向きになる
    const headQuaternion = headNode
      ? headNode.getWorldQuaternion(new Quaternion())
      : entry.root.quaternion.clone()
    const scale =
      (entry.layer.kind === "person"
        ? entry.layer.height * entry.layer.transform.scale.y
        : 1.6) / 1.6
    return toVrmSkeleton(
      {
        hips: required("hips"),
        neck: required("neck"),
        head: required("head"),
        leftUpperArm: required("leftUpperArm"),
        leftLowerArm: required("leftLowerArm"),
        leftHand: required("leftHand"),
        rightUpperArm: required("rightUpperArm"),
        rightLowerArm: required("rightLowerArm"),
        rightHand: required("rightHand"),
        leftUpperLeg: required("leftUpperLeg"),
        leftLowerLeg: required("leftLowerLeg"),
        leftFoot: required("leftFoot"),
        rightUpperLeg: required("rightUpperLeg"),
        rightLowerLeg: required("rightLowerLeg"),
        rightFoot: required("rightFoot"),
        leftEye: position("leftEye"),
        rightEye: position("rightEye"),
        leftToes: position("leftToes"),
        rightToes: position("rightToes"),
      },
      headQuaternion,
      scale,
    )
  }

  /** 体のいちばん低い所（root から見た高さ）。頂点を間引いて調べる */
  const findLowestPoint = (entry: LayerEntry) => {
    const vrm = entry.vrm
    if (vrm === null) return 0
    let lowest = Number.POSITIVE_INFINITY
    const point = new Vector3()
    const inverse = entry.root.matrixWorld.clone().invert()
    vrm.scene.traverse((child) => {
      if (!(child instanceof SkinnedMesh)) return
      child.skeleton.update()
      const count = child.geometry.attributes.position.count
      const stride = Math.max(1, Math.floor(count / 2500))
      for (let i = 0; i < count; i += stride) {
        child.getVertexPosition(i, point)
        point.applyMatrix4(child.matrixWorld).applyMatrix4(inverse)
        if (point.y < lowest) lowest = point.y
      }
    })
    return Number.isFinite(lowest) ? lowest : 0
  }

  /** 指・手首・足首を回す（デッサン人形と VRM で同じ。ボーンが無ければ飛ばす） */
  const applyHandRotations = (
    layer: StudioPersonLayer,
    node: (name: string) => Object3D | null,
    directions: Map<string, Vector3>,
  ) => {
    const hands = normalizeHands(layer.hands)
    for (const [name, q] of toFingerRotations(hands, directions)) {
      node(name)?.quaternion.copy(q)
    }
    node("leftHand")?.quaternion.copy(toWristRotation("left", hands.left.wrist))
    node("rightHand")?.quaternion.copy(
      toWristRotation("right", hands.right.wrist),
    )
    node("leftFoot")?.quaternion.copy(toAnkleRotation("left", hands.leftAnkle))
    node("rightFoot")?.quaternion.copy(
      toAnkleRotation("right", hands.rightAnkle),
    )
    for (const [name, q] of toToeRotations(hands))
      node(name)?.quaternion.copy(q)
  }

  /** VRM の指の T ポーズの向き（正規化したボーンの位置から。一度だけ調べる） */
  const vrmDirectionCache = new WeakMap<VRM, Map<string, Vector3>>()
  const vrmFingerDirections = (vrm: VRM) => {
    const cached = vrmDirectionCache.get(vrm)
    if (cached !== undefined) return cached
    const directions = new Map<string, Vector3>()
    const humanoid = vrm.humanoid
    const rest = humanoid.normalizedRestPose
    type BoneName = Parameters<typeof humanoid.getNormalizedBoneNode>[0]
    const worldRest = (name: string): Vector3 | null => {
      // 親をたどって T ポーズの世界の位置を足す（正規化したボーンは回転 0）
      let current: string | null = name
      const sum = new Vector3()
      let found = false
      while (current !== null) {
        const position = rest[current as BoneName]?.position
        if (position === undefined) break
        sum.add(new Vector3(...position))
        found = true
        const node = humanoid.getNormalizedBoneNode(current as BoneName)
        const parent = node?.parent
        const parentName = parent
          ? (Object.keys(rest).find(
              (key) =>
                humanoid.getNormalizedBoneNode(key as BoneName) === parent,
            ) ?? null)
          : null
        current = parentName
      }
      return found ? sum : null
    }
    for (const name of studioFingerBoneNames) {
      const next = name.endsWith("Metacarpal")
        ? name.replace("Metacarpal", "Proximal")
        : name.endsWith("Proximal")
          ? name.includes("Thumb")
            ? name.replace("Proximal", "Distal")
            : name.replace("Proximal", "Intermediate")
          : name.endsWith("Intermediate")
            ? name.replace("Intermediate", "Distal")
            : null
      const a = worldRest(name)
      if (a === null) continue
      const b = next ? worldRest(next) : null
      const parentName = name.endsWith("Distal")
        ? name.includes("Thumb")
          ? name.replace("Distal", "Proximal")
          : name.replace("Distal", "Intermediate")
        : null
      const direction = b
        ? b.clone().sub(a)
        : parentName && worldRest(parentName)
          ? a.clone().sub(worldRest(parentName) as Vector3)
          : null
      if (direction !== null && direction.lengthSq() > 0) {
        directions.set(name, direction.normalize())
      }
    }
    vrmDirectionCache.set(vrm, directions)
    return directions
  }

  /** デッサン人形を今の体型・髪で作り直す（変わっていなければそのまま） */
  const syncDoll = (entry: LayerEntry, layer: StudioPersonLayer) => {
    if (!isDollCharacter(layer.characterId)) return null
    const dollTemplate = dollTemplates.get(studioDollUrls[layer.characterId])
    if (dollTemplate === undefined) return null
    const key = JSON.stringify([
      layer.characterId,
      layer.body ?? null,
      layer.hair ?? null,
      layer.height,
    ])
    if (entry.doll !== null && entry.dollKey === key) return entry.doll
    if (entry.doll !== null) {
      entry.doll.root.removeFromParent()
      entry.doll.dispose()
      entry.materials = []
    }
    const doll = createStudioDoll({
      template: dollTemplate,
      body: layer.body,
      hair: layer.hair,
      height: layer.height,
    })
    entry.doll = doll
    entry.dollKey = key
    entry.fit.add(doll.root)
    ownMaterials(entry, doll.root)
    return doll
  }

  const applyDollPose = (entry: LayerEntry, layer: StudioPersonLayer) => {
    const doll = syncDoll(entry, layer)
    if (doll === null) return
    entry.fit.scale.setScalar(1)
    entry.fit.position.set(0, 0, 0)
    const rotations = toVrmBoneRotations(layer.pose)
    for (const name of boneNames)
      doll.bones[name].quaternion.copy(rotations[name])
    // 肩の連動: 腕を横や上へ上げるほど、肩（鎖骨）も少し上げる
    if (layer.poseOptions?.shoulderLink === true) {
      for (const side of ["right", "left"] as const) {
        const shoulder = doll.allBones.get(`${side}Shoulder`)
        if (shoulder === undefined) continue
        const raise = Math.max(
          0,
          Math.min(1, (layer.pose[`${side}UpperArm`].roll - 20) / 140),
        )
        shoulder.quaternion.setFromAxisAngle(
          new Vector3(0, 0, 1),
          (side === "right" ? 1 : -1) * raise * 14 * deg,
        )
      }
    }
    applyHandRotations(
      layer,
      (name) => doll.allBones.get(name) ?? null,
      doll.fingerDirections,
    )
    entry.root.updateMatrixWorld(true)
    // 床に着ける（髪は入れない。体のいちばん低い所）。足の接地補正を切ったときは着けない
    if (layer.poseOptions?.groundFeet === false) {
      entry.fit.position.y = 0
    } else {
      const box = new Box3()
      for (const mesh of doll.bodyMeshes) box.expandByObject(mesh, true)
      const lowest = (box.min.y - entry.root.position.y) / entry.root.scale.y
      entry.fit.position.y = -lowest
    }
    entry.root.updateMatrixWorld(true)
    doll.setExpression(
      toExpressionWeights(layer.expression),
      toFaceRig(layer.expression),
    )
    const guides = normalizeGuides(layer.guides)
    doll.guides.visible = guides.visible
    ;(doll.guides.material as LineBasicMaterial).opacity = guides.opacity
    if (guides.visible) doll.updateGuides()
    const world = (node: Object3D) => node.getWorldPosition(new Vector3())
    const b = doll.bones
    const scale = entry.root.scale.y
    entry.skeleton = toVrmSkeleton(
      {
        hips: world(b.hips),
        neck: world(b.neck),
        head: world(b.head),
        leftUpperArm: world(b.leftUpperArm),
        leftLowerArm: world(b.leftLowerArm),
        leftHand: world(b.leftHand),
        rightUpperArm: world(b.rightUpperArm),
        rightLowerArm: world(b.rightLowerArm),
        rightHand: world(b.rightHand),
        leftUpperLeg: world(b.leftUpperLeg),
        leftLowerLeg: world(b.leftLowerLeg),
        leftFoot: world(b.leftFoot),
        rightUpperLeg: world(b.rightUpperLeg),
        rightLowerLeg: world(b.rightLowerLeg),
        rightFoot: world(b.rightFoot),
        leftEye: null,
        rightEye: null,
        leftToes: world(doll.leftToes),
        rightToes: world(doll.rightToes),
      },
      b.head.getWorldQuaternion(new Quaternion()),
      (layer.height * scale) / 1.6,
      (doll.headRadius * doll.root.scale.x * scale) / 0.11,
    )
    const dollPosition = (name: string) => {
      const bone = doll.allBones.get(name)
      return bone ? bone.getWorldPosition(new Vector3()) : null
    }
    entry.handPoints = [
      toHandKeypoints("left", dollPosition),
      toHandKeypoints("right", dollPosition),
    ]
    entry.extraPoints = layer.hair
      ? toHairExtentPoints(layer.hair).map((point) =>
          doll.hairOrigin.localToWorld(
            new Vector3(...point).multiplyScalar(doll.headRadius),
          ),
        )
      : []
  }

  const applyPose = (entry: LayerEntry) => {
    const layer = entry.layer
    if (layer.kind === "person" && isDollCharacter(layer.characterId)) {
      applyDollPose(entry, layer)
      rebuildHairHandles()
      return
    }
    const vrm = entry.vrm
    if (layer.kind !== "person" || vrm === null) return
    entry.fit.scale.setScalar(layer.height / entry.modelHeight)
    entry.fit.position.set(0, 0, 0)
    const rotations = toVrmBoneRotations(layer.pose)
    for (const name of boneNames) {
      vrm.humanoid.getNormalizedBoneNode(name)?.quaternion.copy(rotations[name])
    }
    const vrmNode = (name: string) =>
      vrm.humanoid.getNormalizedBoneNode(
        name as Parameters<typeof vrm.humanoid.getNormalizedBoneNode>[0],
      )
    applyHandRotations(layer, vrmNode, vrmFingerDirections(vrm))
    vrm.humanoid.update()
    entry.root.updateMatrixWorld(true)
    // 袖など、ボーンに追いかけて動く部分（node constraint）を合わせる。髪の揺れは始めの形に戻す
    vrm.nodeConstraintManager?.update()
    vrm.springBoneManager?.reset()
    entry.root.updateMatrixWorld(true)
    // 床に着ける（座る・寝ころぶと腰の高さが変わる）
    const lowest = findLowestPoint(entry)
    entry.fit.position.y = -lowest / entry.root.scale.y
    entry.root.updateMatrixWorld(true)
    entry.skeleton = readVrmSkeleton(entry)
    const vrmPosition = (name: string) => {
      const node = vrm.humanoid.getRawBoneNode(
        name as Parameters<typeof vrm.humanoid.getRawBoneNode>[0],
      )
      return node ? node.getWorldPosition(new Vector3()) : null
    }
    entry.handPoints = [
      toHandKeypoints("left", vrmPosition),
      toHandKeypoints("right", vrmPosition),
    ]
  }

  const syncLayers = (next: StudioScene) => {
    const layers = next.layers.filter(is3dLayer)
    const ids = new Set(layers.map((layer) => layer.id))
    for (const [id, entry] of entries) {
      if (!ids.has(id)) {
        disposeEntry(entry)
        entries.delete(id)
      }
    }
    for (const layer of layers) {
      const sourceKey = toSourceKey(layer)
      let entry = entries.get(layer.id)
      if (entry !== undefined && entry.sourceKey !== sourceKey) {
        disposeEntry(entry)
        entries.delete(layer.id)
        entry = undefined
      }
      if (entry === undefined) {
        entry = createObjectEntry(layer)
        entries.set(layer.id, entry)
        applyTransform(entry)
        loadEntry(entry)
      }
      const previous = entry.layer
      entry.layer = layer
      entry.root.visible = layer.isVisible
      if (previous !== layer || entry.skeleton === null) {
        applyTransform(entry)
        if (
          layer.kind === "person" &&
          (previous.kind !== "person" ||
            previous.pose !== layer.pose ||
            previous.height !== layer.height ||
            previous.transform !== layer.transform ||
            previous.body !== layer.body ||
            previous.hair !== layer.hair ||
            previous.hands !== layer.hands ||
            entry.skeleton === null)
        ) {
          applyPose(entry)
        }
        if (previous.opacity !== layer.opacity) applyOpacity(entry)
      }
    }
    syncLights(next)
  }

  const syncLights = (next: StudioScene | null = current) => {
    if (next === null) return
    const lights: RigLight[] = next.layers.flatMap((layer) =>
      layer.kind === "light"
        ? [
            {
              id: layer.id,
              light: layer.light,
              isVisible: layer.isVisible,
              isLocked: layer.isLocked,
            },
          ]
        : [],
    )
    lightRig.sync({
      lights,
      selectedId: next.selectedId,
      canEdit: gizmoMode !== "select" && viewMode === "model" && !isJointMode,
    })
  }

  const updateGizmo = () => {
    const selectedId = current?.selectedId ?? null
    const entry = selectedId === null ? undefined : entries.get(selectedId)
    const canAttach =
      entry !== undefined &&
      !entry.layer.isLocked &&
      entry.layer.isVisible &&
      gizmoMode !== "select" &&
      !isJointMode &&
      viewMode === "model"
    if (canAttach && entry !== undefined) {
      if (transform.object !== entry.root) transform.attach(entry.root)
      transform.setMode(gizmoMode === "select" ? "translate" : gizmoMode)
      const grid = current?.grid
      transform.setTranslationSnap(grid?.isSnap ? grid.moveStep : null)
      transform.setRotationSnap(grid?.isSnap ? grid.angleStep * deg : null)
      transform.setScaleSnap(grid?.isSnap ? 0.1 : null)
      // 人物は床の上で回す・同じ比率で大きくするだけ
      const isPerson = entry.layer.kind === "person"
      transform.showX = !(isPerson && gizmoMode === "rotate")
      transform.showZ = !(isPerson && gizmoMode === "rotate")
      transform.showY = true
    } else if (transform.object !== undefined) {
      transform.detach()
    }
  }

  /** 髪の房の制御点（根元は動かさないので 1 つ目から） */
  const hairHandles = () => {
    if (hairEdit === null) return []
    const entry = entries.get(hairEdit.layerId)
    const layer = entry?.layer
    const doll = entry?.doll ?? null
    if (layer?.kind !== "person" || doll === null || !layer.isVisible) return []
    const tuft = layer.hair?.tufts.find((item) => item.id === hairEdit?.tuftId)
    if (tuft === undefined) return []
    return toTuftPoints(tuft)
      .map((point, index) => ({
        index,
        point: doll.hairOrigin.localToWorld(
          new Vector3(...point).multiplyScalar(doll.headRadius),
        ),
      }))
      .filter((item) => item.index > 0)
  }

  function rebuildHairHandles() {
    hairGroup.clear()
    const entry = hairEdit === null ? undefined : entries.get(hairEdit.layerId)
    const radius = 0.022 * (entry?.root.scale.y ?? 1)
    for (const handle of hairHandles()) {
      const mesh = new Mesh(jointGeometry, hairHandleMaterial)
      mesh.position.copy(handle.point)
      mesh.scale.setScalar(handle.index === 4 ? radius * 1.3 : radius)
      mesh.renderOrder = 11
      hairGroup.add(mesh)
    }
  }

  const rebuildJointHandles = () => {
    jointGroup.clear()
    if (current === null) return
    const entry =
      current.selectedId === null ? undefined : entries.get(current.selectedId)
    if (entry === undefined || entry.skeleton === null) return
    if (!isJointMode) {
      // 人物を選んだら、手足の丸いハンドルを出す（指でつかめる大きさ）
      if (
        entry.layer.kind !== "person" ||
        entry.layer.isLocked ||
        !entry.layer.isVisible ||
        viewMode !== "model" ||
        gizmoMode === "select"
      ) {
        return
      }
      const editRadius = 0.05 * entry.skeleton.scale
      for (const handle of editHandles(entry.skeleton)) {
        const isHandleSelected = handle.joint === selectedJoint
        const mesh = new Mesh(
          jointGeometry,
          isHandleSelected ? jointSelectedMaterial : editHandleMaterial,
        )
        mesh.position.copy(handle.point)
        mesh.scale.setScalar(isHandleSelected ? editRadius * 1.5 : editRadius)
        mesh.renderOrder = 10
        jointGroup.add(mesh)
      }
      return
    }
    const radius = 0.028 * entry.skeleton.scale
    for (const handle of jointHandles(entry.skeleton)) {
      const mesh = new Mesh(
        jointGeometry,
        handle.joint === selectedJoint ? jointSelectedMaterial : jointMaterial,
      )
      mesh.position.copy(handle.point)
      mesh.scale.setScalar(
        handle.joint === selectedJoint ? radius * 1.4 : radius,
      )
      mesh.renderOrder = 10
      jointGroup.add(mesh)
    }
  }

  // ---------- 描画 ----------

  const project = (
    point: Vector3,
    target: PerspectiveCamera,
    width: number,
    height: number,
  ) => {
    const p = point.clone().project(target)
    return {
      x: ((p.x + 1) / 2) * width,
      y: ((1 - p.y) / 2) * height,
      isBehind: p.z > 1,
    }
  }

  /** 生成に使う人物（見えていて「生成に使用」のもの）の、画面の左から順 */
  const generationPeople = () =>
    [...entries.values()].filter(
      (entry) =>
        entry.layer.kind === "person" &&
        entry.layer.isVisible &&
        entry.layer.isUsedForGeneration &&
        entry.skeleton !== null,
    )

  let overlapOptions: OverlapOptions = { ...defaultOverlapOptions }
  const occlusionRaycaster = new Raycaster()

  /** 骨格を撮る間だけ、体の面を（骨で曲げた形のまま）作り置きする。骨のまま何度も交差判定すると数秒かかる */
  let occluderCache: Map<string, Mesh[]> | null = null

  /** 見えている体の面を、曲げたあとの形で動かない面にする（編集の目安の線・面は除く） */
  const buildOccluders = (entry: LayerEntry): Mesh[] => {
    const meshes: Mesh[] = []
    entry.root.updateMatrixWorld(true)
    const vertex = new Vector3()
    const walk = (object: Object3D) => {
      if (!object.visible || object === entry.doll?.guides) return
      if (object instanceof Mesh && object.geometry.attributes.position) {
        if (object instanceof SkinnedMesh) {
          object.skeleton.update()
          const count = object.geometry.attributes.position.count
          const positions = new Float32Array(count * 3)
          for (let i = 0; i < count; i++) {
            object.getVertexPosition(i, vertex).applyMatrix4(object.matrixWorld)
            positions.set([vertex.x, vertex.y, vertex.z], i * 3)
          }
          const geometry = new BufferGeometry()
          geometry.setAttribute("position", new BufferAttribute(positions, 3))
          const index = object.geometry.getIndex()
          if (index) geometry.setIndex(index)
          meshes.push(new Mesh(geometry, occluderMaterial))
        } else {
          meshes.push(object)
        }
      }
      for (const child of object.children) walk(child)
    }
    walk(entry.root)
    return meshes
  }

  /** 点ごとに、カメラとの間に別の人物（・物）の体があって隠れているか */
  const findOccluded = (
    points: Vector3[],
    own: LayerEntry,
    cameraPosition: Vector3,
    margin: number,
  ): boolean[] => {
    const roots: Mesh[] = []
    for (const entry of entries.values()) {
      if (entry === own || !entry.layer.isVisible) continue
      if (
        entry.layer.kind === "person"
          ? entry.skeleton === null
          : overlapOptions.occluders !== "all" || entry.layer.kind !== "object"
      ) {
        continue
      }
      let meshes = occluderCache?.get(entry.layer.id)
      if (meshes === undefined) {
        meshes = buildOccluders(entry)
        occluderCache?.set(entry.layer.id, meshes)
      }
      roots.push(...meshes)
    }
    if (roots.length === 0) return points.map(() => false)
    return points.map((point) => {
      const direction = point.clone().sub(cameraPosition)
      const distance = direction.length()
      occlusionRaycaster.set(cameraPosition, direction.normalize())
      occlusionRaycaster.far = distance
      const hits = occlusionRaycaster.intersectObjects(roots, false)
      return hits.some((hit) => hit.distance < distance - margin)
    })
  }

  const projectPeople = (
    target: PerspectiveCamera,
    width: number,
    height: number,
    offsetX = 0,
    offsetY = 0,
    isCulled = false,
  ) => {
    const result: ProjectedKeypoint[][] = []
    for (const entry of generationPeople()) {
      const skeleton = entry.skeleton
      if (skeleton === null) continue
      const visible = findVisibleKeypoints(skeleton, target.position)
      const occluded =
        isCulled && overlapOptions.pose === "drop"
          ? findOccluded(
              skeleton.keypoints,
              entry,
              target.position,
              0.07 * skeleton.scale,
            )
          : null
      result.push(
        skeleton.keypoints.map((point, index) => {
          if (!visible[index] || occluded?.[index]) return null
          const p = project(point, target, width, height)
          if (p.isBehind) return null
          return { x: p.x + offsetX, y: p.y + offsetY }
        }),
      )
    }
    return result
  }

  /** 手の 21 点を画面へ（人物ごとに左・右） */
  const projectHands = (
    target: PerspectiveCamera,
    width: number,
    height: number,
    offsetX = 0,
    offsetY = 0,
    isCulled = false,
  ) => {
    const result: ({ x: number; y: number }[] | null)[] = []
    if (!isHandKeypoints) return result
    for (const entry of generationPeople()) {
      for (const points of entry.handPoints) {
        if (points === null) continue
        if (
          isCulled &&
          overlapOptions.pose === "drop" &&
          entry.skeleton !== null &&
          findOccluded(
            [points[0]],
            entry,
            target.position,
            0.07 * entry.skeleton.scale,
          )[0]
        ) {
          continue
        }
        const projected = points.map((point) =>
          project(point, target, width, height),
        )
        if (projected.some((p) => p.isBehind)) continue
        result.push(
          projected.map((p) => ({ x: p.x + offsetX, y: p.y + offsetY })),
        )
      }
    }
    return result
  }

  const screenBoxes = () => {
    const boxes = new Map<string, SceneBox>()
    for (const entry of generationPeople()) {
      const skeleton = entry.skeleton
      if (skeleton === null) continue
      const points = [
        ...skeleton.keypoints,
        skeleton.headCenter,
        ...entry.extraPoints,
      ]
        .map((point) => project(point, outputCamera, 1, 1))
        .filter((p) => !p.isBehind)
      const box = toSceneBox(points)
      if (box !== null) boxes.set(entry.layer.id, box)
    }
    return boxes
  }

  const regionColors = ["#ff5c8a", "#4fb3ff", "#6bdc6b", "#ffc94f", "#b98bff"]

  const drawOverlay = () => {
    if (viewMode !== "pose" && viewMode !== "region") {
      overlay.style.display = "none"
      return
    }
    overlay.style.display = "block"
    const ratio = Math.min(window.devicePixelRatio, 2)
    overlay.width = Math.max(1, Math.round(overlay.clientWidth * ratio))
    overlay.height = Math.max(1, Math.round(overlay.clientHeight * ratio))
    const ctx = overlay.getContext("2d")
    if (ctx === null) return
    ctx.clearRect(0, 0, overlay.width, overlay.height)
    const rect = {
      left: frameRect.left * ratio,
      top: frameRect.top * ratio,
      width: frameRect.width * ratio,
      height: frameRect.height * ratio,
    }
    if (viewMode === "pose") {
      ctx.fillStyle = "#000"
      ctx.fillRect(rect.left, rect.top, rect.width, rect.height)
      ctx.save()
      ctx.beginPath()
      ctx.rect(rect.left, rect.top, rect.width, rect.height)
      ctx.clip()
      drawOpenpose(
        ctx,
        rect.width,
        rect.height,
        projectPeople(
          outputCamera,
          rect.width,
          rect.height,
          rect.left,
          rect.top,
        ),
        { background: false },
      )
      drawOpenposeHands(
        ctx,
        rect.width,
        rect.height,
        projectHands(
          outputCamera,
          rect.width,
          rect.height,
          rect.left,
          rect.top,
        ),
      )
      ctx.restore()
      return
    }
    let index = 0
    for (const [, box] of screenBoxes()) {
      const color = regionColors[index % regionColors.length]
      ctx.fillStyle = `${color}55`
      ctx.strokeStyle = color
      ctx.lineWidth = 2 * ratio
      const x = rect.left + box.x0 * rect.width
      const y = rect.top + box.y0 * rect.height
      const w = (box.x1 - box.x0) * rect.width
      const h = (box.y1 - box.y0) * rect.height
      ctx.fillRect(x, y, w, h)
      ctx.strokeRect(x, y, w, h)
      ctx.fillStyle = color
      ctx.font = `bold ${14 * ratio}px sans-serif`
      ctx.fillText(String(index + 1), x + 6 * ratio, y + 18 * ratio)
      index += 1
    }
  }

  /** 奥行きの近い・遠いを、奥行きに入れるレイヤーに合わせる */
  const fitDepthRange = (target: PerspectiveCamera) => {
    const forward = new Vector3()
    target.getWorldDirection(forward)
    let near = Number.POSITIVE_INFINITY
    let far = 0
    let hasObjects = false
    const add = (point: Vector3) => {
      const d = point.clone().sub(target.position).dot(forward)
      if (d <= 0.05) return
      near = Math.min(near, d)
      far = Math.max(far, d)
    }
    for (const entry of entries.values()) {
      if (!isDepthLayer(entry.layer)) continue
      if (entry.skeleton !== null) {
        for (const point of [
          ...entry.skeleton.keypoints,
          entry.skeleton.headCenter,
          ...entry.extraPoints,
        ]) {
          add(point)
        }
        continue
      }
      const box = new Box3().setFromObject(entry.root)
      if (box.isEmpty()) continue
      hasObjects = true
      for (const x of [box.min.x, box.max.x]) {
        for (const y of [box.min.y, box.max.y]) {
          for (const z of [box.min.z, box.max.z]) add(new Vector3(x, y, z))
        }
      }
    }
    if (!Number.isFinite(near)) {
      near = 1
      far = 5
    }
    depthMaterial.uniforms.uNear.value = Math.max(0.01, near - 0.35)
    depthMaterial.uniforms.uFar.value = hasObjects
      ? far + depthOptions.farMargin
      : far + Math.max(depthOptions.farMargin, far - near)
    depthMaterial.uniforms.uFloorScale.value = depthOptions.floorScale
  }

  const normalMaterial = new MeshNormalMaterial({ side: DoubleSide })
  type RenderKind = "view" | "depth" | "model" | "normal"

  /** 種類ごとに、見せる物を切り替えて描く */
  const renderWith = (kind: RenderKind, target: PerspectiveCamera) => {
    const hidden: Object3D[] = []
    const hide = (object: Object3D) => {
      if (!object.visible) return
      object.visible = false
      hidden.push(object)
    }
    if (kind !== "view" || viewMode !== "model") hide(lightRig.group)
    if (lightRig.hasLights()) {
      // 影: 読み込みが終わった物にも付ける
      lightRig.markShadowCasters(
        [...entries.values()].map((entry) => entry.root),
        [],
      )
    }
    if (kind !== "view") {
      hide(grid)
      hide(transformHelper)
      hide(jointGroup)
      hide(selectionGroup)
      hide(hairGroup)
      // ガイドラインは編集の目安だけ。生成の画像（奥行き・領域など）には入れない
      for (const entry of entries.values()) {
        if (entry.doll !== null) hide(entry.doll.guides)
      }
      // 参考画像の板は、制御画像に入れる設定のときだけ描く
      for (const entry of entries.values()) {
        if (
          entry.layer.kind === "object" &&
          entry.layer.board !== undefined &&
          !entry.layer.board.isInControl
        ) {
          hide(entry.root)
        }
      }
    }
    if (kind === "depth") {
      fitDepthRange(target)
      hide(floor)
      depthFloor.visible = true
      for (const entry of entries.values()) {
        if (!isDepthLayer(entry.layer)) hide(entry.root)
      }
      scene.overrideMaterial = depthMaterial
      renderer.setClearColor(0x000000, 1)
    } else if (kind === "normal") {
      // 法線（カメラから見た向き）。奥行きと同じ人物・物だけ、地面は入れない
      hide(floor)
      for (const entry of entries.values()) {
        if (!isDepthLayer(entry.layer)) hide(entry.root)
      }
      scene.overrideMaterial = normalMaterial
      renderer.setClearColor(0x8080ff, 1)
    } else {
      scene.overrideMaterial = null
      renderer.setClearColor(0x000000, 0)
    }
    renderer.render(scene, target)
    for (const object of hidden) object.visible = true
    depthFloor.visible = false
    scene.overrideMaterial = null
    renderer.setClearColor(0x000000, 0)
  }

  /** 物のまわりの箱（人物は骨格、物はメッシュから測る） */
  const boundsOf = (entry: LayerEntry, target: Box3) => {
    target.makeEmpty()
    if (entry.skeleton !== null) {
      for (const point of [
        ...entry.skeleton.keypoints,
        entry.skeleton.headCenter,
      ]) {
        target.expandByPoint(point)
      }
      target.expandByScalar(0.08 * entry.skeleton.scale)
      target.min.y = Math.min(target.min.y, entry.root.position.y)
    } else {
      target.setFromObject(entry.root)
    }
    return !target.isEmpty()
  }

  const updateSelectionVisuals = () => {
    // 骨格ができたあとにハンドルが無ければ作る
    if (jointGroup.children.length === 0) rebuildJointHandles()
    const entry =
      current?.selectedId == null ? undefined : entries.get(current.selectedId)
    const hasSelection =
      entry !== undefined && entry.layer.isVisible && viewMode === "model"
    selectionHelper.visible = false
    selectionRing.visible = false
    if (hasSelection && boundsOf(entry, selectionBox)) {
      selectionHelper.visible = true
      const center = selectionBox.getCenter(new Vector3())
      const size = selectionBox.getSize(new Vector3())
      selectionRing.position.set(center.x, selectionBox.min.y + 0.005, center.z)
      selectionRing.scale.setScalar(
        Math.max(0.35, Math.hypot(size.x, size.z) / 2),
      )
      selectionRing.visible = true
    }
    const hovered =
      hoveredId === null || hoveredId === current?.selectedId
        ? undefined
        : entries.get(hoveredId)
    hoverHelper.visible =
      hovered !== undefined &&
      hovered.layer.isVisible &&
      viewMode === "model" &&
      boundsOf(hovered, hoverBox)
  }

  const renderScene = () => {
    updateSelectionVisuals()
    applyCamera()
    if (viewMode === "depth") {
      // 画面の奥行きの見え方も生成と同じカメラで描き、枠の外は暗くする
      renderWith("depth", camera)
    } else {
      renderWith("view", camera)
    }
    drawOverlay()
    callbacks.onRender?.()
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
    frameRect = findFrameRect()
    callbacks.onFrameChange(frameRect)
    requestRender()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(container)

  /** 生成のサイズで 1 回だけ描いて画像にする */
  const renderToImage = (
    width: number,
    height: number,
    kind: RenderKind,
  ): string => {
    applyCamera()
    const previousSize = new Vector2()
    renderer.getSize(previousSize)
    const previousRatio = renderer.getPixelRatio()
    renderer.setPixelRatio(1)
    renderer.setSize(width, height, false)
    const previousAspect = outputCamera.aspect
    outputCamera.aspect = width / height
    outputCamera.updateProjectionMatrix()
    renderWith(kind, outputCamera)
    // 描いた直後（同じタスクの中）なら preserveDrawingBuffer 無しで読める
    const dataUrl =
      kind === "depth" && overlapOptions.depth !== "off"
        ? softenDepthOverlap(
            renderer.domElement,
            width,
            height,
            overlapOptions.depth,
          )
        : renderer.domElement.toDataURL("image/png")
    outputCamera.aspect = previousAspect
    outputCamera.updateProjectionMatrix()
    renderer.setPixelRatio(previousRatio)
    renderer.setSize(previousSize.x, previousSize.y, false)
    renderScene()
    return dataUrl
  }

  // ---------- 操作 ----------

  const raycaster = new Raycaster()
  const pointers = new Map<number, { x: number; y: number }>()
  let bendSerial = 0
  let drag:
    | {
        kind: "orbit"
        x: number
        y: number
        startX: number
        startY: number
        /** 未選択のとき、動かさずに離したらこの物を選ぶ */
        pendingSelectId?: string
      }
    | { kind: "pan"; x: number; y: number }
    | {
        kind: "move"
        id: string
        offsetX: number
        offsetZ: number
        plane: Plane
        hasMoved: boolean
        startX: number
        startY: number
        /** 押す前から選んでいた物を、動かさずに押したとき、重なっている奥の物に切り替える */
        cycle: string[]
        wasSelected: boolean
      }
    | {
        kind: "bend"
        id: string
        joint: PoseJoint
        x: number
        y: number
        /** 手首・足首をつかんだとき: 肩（もも）と肘（ひざ）を順に曲げる */
        chain?: EditHandle["chain"]
        /** 1 回のドラッグの印（履歴をまとめる鍵） */
        serial: number
        startX: number
        startY: number
        moved: boolean
        /** 腰のハンドル: カメラに向いた面の上で指を追う */
        hip?: { plane: Plane; last: Vector3 }
      }
    | { kind: "hair"; id: string; tuftId: string; index: number; plane: Plane }
    | { kind: "pinch"; distance: number; midX: number; midY: number }
    | { kind: "gizmo" }
    | null = null

  const toNdc = (clientX: number, clientY: number) => {
    const rect = renderer.domElement.getBoundingClientRect()
    return new Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )
  }

  const planePoint = (clientX: number, clientY: number, plane: Plane) => {
    raycaster.setFromCamera(toNdc(clientX, clientY), camera)
    const point = new Vector3()
    return raycaster.ray.intersectPlane(plane, point) ? point : null
  }

  /** 指の下のレイヤー（ロックしたもの・隠したものは選ばない） */
  /**
   * 指の下の物を、手前から順に並べる。
   * 1) 3D の形に当たったもの（手前から）
   * 2) 当たらなかったとき（細い手足の間・ポーズで形がずれたとき・小さい物）は、
   *    骨格・箱を画面に映した範囲（まわりに余白を足した）に入ったもの
   */
  const pickLayers = (clientX: number, clientY: number, isTap = false) => {
    const ids: string[] = []
    raycaster.setFromCamera(toNdc(clientX, clientY), camera)
    const lightId = viewMode === "model" ? lightRig.pick(raycaster) : null
    if (lightId !== null) return [lightId]
    const selectable = [...entries.values()].filter(
      (entry) => entry.layer.isVisible && !entry.layer.isLocked,
    )
    const roots = selectable.map((entry) => entry.root)
    for (const hit of raycaster.intersectObjects(roots, true)) {
      let object: Object3D | null = hit.object
      while (object !== null) {
        const id = object.userData.layerId
        if (typeof id === "string") {
          if (!ids.includes(id)) ids.push(id)
          break
        }
        object = object.parent
      }
    }
    const rect = renderer.domElement.getBoundingClientRect()
    const px = clientX - rect.left
    const py = clientY - rect.top
    // クリック時は余白を狭めて、何もない所のクリックを奪わない
    const pad = isTap ? 6 : 20
    const box = new Box3()
    const near: { id: string; area: number }[] = []
    for (const entry of selectable) {
      if (ids.includes(entry.layer.id)) continue
      if (!boundsOf(entry, box)) continue
      let minX = Number.POSITIVE_INFINITY
      let minY = Number.POSITIVE_INFINITY
      let maxX = Number.NEGATIVE_INFINITY
      let maxY = Number.NEGATIVE_INFINITY
      let isBehind = false
      for (const x of [box.min.x, box.max.x]) {
        for (const y of [box.min.y, box.max.y]) {
          for (const z of [box.min.z, box.max.z]) {
            const p = project(
              new Vector3(x, y, z),
              camera,
              rect.width,
              rect.height,
            )
            if (p.isBehind) isBehind = true
            minX = Math.min(minX, p.x)
            minY = Math.min(minY, p.y)
            maxX = Math.max(maxX, p.x)
            maxY = Math.max(maxY, p.y)
          }
        }
      }
      if (isBehind) continue
      // 人物は体全体の箱、物も小さければ当たりを大きめにする
      const extra =
        entry.skeleton !== null ? pad : Math.max(pad, isTap ? 8 : 28)
      if (
        px >= minX - extra &&
        px <= maxX + extra &&
        py >= minY - extra &&
        py <= maxY + extra
      ) {
        near.push({ id: entry.layer.id, area: (maxX - minX) * (maxY - minY) })
      }
    }
    // 小さい箱（細かい物）を先にする
    near.sort((a, b) => a.area - b.area)
    for (const item of near) ids.push(item.id)
    return ids
  }

  const pickLayer = (clientX: number, clientY: number) =>
    pickLayers(clientX, clientY)[0] ?? null

  /** 選んでいる人物の丸いハンドル（指なら大きめに 44px、マウスは 26px 以内） */
  const pickEditHandle = (
    clientX: number,
    clientY: number,
    pointerType: string,
  ) => {
    const selectedEntry =
      current?.selectedId == null ? undefined : entries.get(current.selectedId)
    if (
      selectedEntry === undefined ||
      selectedEntry.layer.kind !== "person" ||
      selectedEntry.skeleton === null ||
      selectedEntry.layer.isLocked ||
      !selectedEntry.layer.isVisible ||
      viewMode !== "model" ||
      gizmoMode === "select"
    ) {
      return null
    }
    const rect = renderer.domElement.getBoundingClientRect()
    const limit = pointerType === "touch" ? 44 : 26
    let best: { id: string; handle: EditHandle; d: number } | null = null
    for (const handle of editHandles(selectedEntry.skeleton)) {
      const p = project(handle.point, camera, rect.width, rect.height)
      if (p.isBehind) continue
      const d = Math.hypot(
        p.x - (clientX - rect.left),
        p.y - (clientY - rect.top),
      )
      if (d < limit && (best === null || d < best.d)) {
        best = { id: selectedEntry.layer.id, handle, d }
      }
    }
    return best
  }

  /** 指の下の手足（画面で 36px 以内の関節の印） */
  const pickJoint = (clientX: number, clientY: number) => {
    const rect = renderer.domElement.getBoundingClientRect()
    let best: { id: string; joint: PoseJoint; d: number } | null = null
    for (const entry of entries.values()) {
      if (entry.layer.kind !== "person" || entry.skeleton === null) continue
      if (!entry.layer.isVisible || entry.layer.isLocked) continue
      for (const item of jointHandles(entry.skeleton)) {
        const p = project(item.point, camera, rect.width, rect.height)
        if (p.isBehind) continue
        const d = Math.hypot(
          p.x - (clientX - rect.left),
          p.y - (clientY - rect.top),
        )
        if (d < 36 && (best === null || d < best.d)) {
          best = { id: entry.layer.id, joint: item.joint, d }
        }
      }
    }
    return best
  }

  /**
   * 指の動きに手足の先が付いてくるように曲げる角度（今の「3Dで構図」と同じ解き方）。
   * 曲げたときの先の動きは、同じポーズの決まりで作る棒の人形（computeSkeleton）で測る
   */
  const findBendDelta = (
    layer: StudioPersonLayer,
    joint: PoseJoint,
    dx: number,
    dy: number,
    tipJoint: PoseJoint = joint,
  ) => {
    const rect = renderer.domElement.getBoundingClientRect()
    const person = toScenePerson(layer)
    const tipOf = (target: ScenePerson) =>
      project(
        jointTip(computeSkeleton(target), tipJoint),
        camera,
        rect.width,
        rect.height,
      )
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
      (2 * cameraState.distance * Math.tan((camera.fov * deg) / 2)) / height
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
      30,
      Math.max(0.3, cameraState.distance * factor),
    )
  }

  const readTransform = (entry: LayerEntry): StudioTransform => {
    const root = entry.root
    const euler = new Euler().setFromQuaternion(root.quaternion, "XYZ")
    const round = (value: number, digits = 1000) =>
      Math.round(value * digits) / digits
    const isPerson = entry.layer.kind === "person"
    const uniform = isPerson
      ? Math.max(0.2, (root.scale.x + root.scale.y + root.scale.z) / 3)
      : 1
    return {
      position: {
        x: round(root.position.x),
        y: round(Math.max(isPerson ? -2 : -5, root.position.y)),
        z: round(root.position.z),
      },
      rotation: {
        x: round(normalizeDegrees(euler.x / deg), 10),
        y: round(normalizeDegrees(euler.y / deg), 10),
        z: round(normalizeDegrees(euler.z / deg), 10),
      },
      scale: isPerson
        ? { x: round(uniform), y: round(uniform), z: round(uniform) }
        : {
            x: round(Math.max(0.05, root.scale.x)),
            y: round(Math.max(0.05, root.scale.y)),
            z: round(Math.max(0.05, root.scale.z)),
          },
    }
  }

  transform.addEventListener("objectChange", () => {
    const object = transform.object
    if (object === undefined) return
    const id = object.userData.layerId
    const entry = typeof id === "string" ? entries.get(id) : undefined
    if (entry === undefined) return
    callbacks.onTransform(entry.layer.id, readTransform(entry), false)
  })
  transform.addEventListener("mouseUp", () => {
    const object = transform.object
    const id = object?.userData.layerId
    const entry = typeof id === "string" ? entries.get(id) : undefined
    if (entry !== undefined) {
      callbacks.onTransform(entry.layer.id, readTransform(entry), true)
    }
  })
  transform.addEventListener("change", () => requestRender())

  const onPointerDown = (event: PointerEvent) => {
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    // ギズモをつかんだ（TransformControls が先に受け取っている）
    if (transform.dragging || lightRig.isDragging()) {
      drag = { kind: "gizmo" }
      return
    }
    renderer.domElement.setPointerCapture(event.pointerId)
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
    if (event.button === 2 || event.shiftKey || event.button === 1) {
      drag = { kind: "pan", x: event.clientX, y: event.clientY }
      return
    }
    if (!isInteractive) {
      drag = null
      return
    }
    if (hairEdit !== null) {
      const rect = renderer.domElement.getBoundingClientRect()
      let best: { index: number; point: Vector3; d: number } | null = null
      for (const handle of hairHandles()) {
        const p = project(handle.point, camera, rect.width, rect.height)
        const d = Math.hypot(
          p.x - (event.clientX - rect.left),
          p.y - (event.clientY - rect.top),
        )
        if (!p.isBehind && d < 32 && (best === null || d < best.d)) {
          best = { ...handle, d }
        }
      }
      if (best !== null) {
        const normal = new Vector3()
        camera.getWorldDirection(normal)
        drag = {
          kind: "hair",
          id: hairEdit.layerId,
          tuftId: hairEdit.tuftId,
          index: best.index,
          plane: new Plane().setFromNormalAndCoplanarPoint(normal, best.point),
        }
        return
      }
    }
    if (isJointMode) {
      const picked = pickJoint(event.clientX, event.clientY)
      if (picked !== null) {
        callbacks.onSelect(picked.id)
        callbacks.onSelectJoint(picked.id, picked.joint)
        drag = {
          kind: "bend",
          serial: ++bendSerial,
          id: picked.id,
          joint: picked.joint,
          x: event.clientX,
          y: event.clientY,
          startX: event.clientX,
          startY: event.clientY,
          moved: true,
        }
        return
      }
    } else {
      // 選んでいる人物の丸いハンドル（手首・足首・肘・膝・頭・腰）は、物より先につかむ
      const handle = pickEditHandle(
        event.clientX,
        event.clientY,
        event.pointerType,
      )
      if (handle !== null) {
        let hip: { plane: Plane; last: Vector3 } | undefined
        if (handle.handle.isHip === true) {
          const normal = new Vector3()
          camera.getWorldDirection(normal)
          const plane = new Plane().setFromNormalAndCoplanarPoint(
            normal,
            handle.handle.point,
          )
          const start = planePoint(event.clientX, event.clientY, plane)
          if (start !== null) hip = { plane, last: start }
        }
        drag = {
          kind: "bend",
          serial: ++bendSerial,
          id: handle.id,
          joint: handle.handle.joint,
          chain: handle.handle.chain,
          hip,
          x: event.clientX,
          y: event.clientY,
          startX: event.clientX,
          startY: event.clientY,
          moved: false,
        }
        return
      }
      const candidates = pickLayers(event.clientX, event.clientY, true)
      const id = candidates[0] ?? null
      const entry = id === null ? undefined : entries.get(id)
      if (id !== null && entry === undefined) {
        // 光源の目印をタップした
        callbacks.onSelect(id)
        drag = null
        return
      }
      if (
        id !== null &&
        entry !== undefined &&
        (current?.selectedId ?? null) === null
      ) {
        // 未選択のときは、ドラッグならカメラ回転、動かさずに離したら選択
        drag = {
          kind: "orbit",
          x: event.clientX,
          y: event.clientY,
          startX: event.clientX,
          startY: event.clientY,
          pendingSelectId: id,
        }
        return
      }
      if (id !== null && entry !== undefined) {
        const wasSelected = current?.selectedId === id
        callbacks.onSelect(id)
        const plane = new Plane(new Vector3(0, 1, 0), -entry.root.position.y)
        const point = planePoint(event.clientX, event.clientY, plane)
        if (point !== null) {
          drag = {
            kind: "move",
            id,
            offsetX: entry.root.position.x - point.x,
            offsetZ: entry.root.position.z - point.z,
            plane,
            hasMoved: false,
            startX: event.clientX,
            startY: event.clientY,
            cycle: candidates,
            wasSelected,
          }
          return
        }
      }
    }
    // 選んでいる人物があれば、その人物を中心に回る
    const selected =
      current?.selectedId == null ? undefined : entries.get(current.selectedId)
    if (selected !== undefined && selected.layer.kind === "person") {
      const box = new Box3().setFromObject(selected.root)
      if (!box.isEmpty()) {
        const center = box.getCenter(new Vector3())
        cameraState.target = { x: center.x, y: center.y, z: center.z }
        emitCamera()
        requestRender()
      }
    }
    drag = {
      kind: "orbit",
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
    }
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!pointers.has(event.pointerId)) {
      if (event.pointerType === "mouse") {
        const id = pickLayer(event.clientX, event.clientY)
        if (id !== hoveredId) {
          hoveredId = id
          renderer.domElement.style.cursor = id === null ? "" : "pointer"
          requestRender()
        }
      }
      return
    }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (drag === null || drag.kind === "gizmo") return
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
        80,
        Math.max(-60, cameraState.elevation + dy * 0.3),
      )
      drag = { ...drag, x: event.clientX, y: event.clientY }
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
    if (drag.kind === "hair") {
      emitHairPoint(drag, event, false)
      return
    }
    if (drag.kind === "bend") {
      const entry = entries.get(drag.id)
      if (entry === undefined || entry.layer.kind !== "person") return
      if (
        !drag.moved &&
        Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6
      ) {
        return
      }
      if (drag.hip !== undefined) {
        const point = planePoint(event.clientX, event.clientY, drag.hip.plane)
        if (point !== null) {
          const delta = point.clone().sub(drag.hip.last)
          callbacks.onMoveHip?.(
            entry.layer.id,
            { x: delta.x, y: delta.y, z: delta.z },
            `hip${drag.serial}`,
          )
          drag = {
            ...drag,
            x: event.clientX,
            y: event.clientY,
            moved: true,
            hip: { plane: drag.hip.plane, last: point },
          }
        }
        return
      }
      const dx = event.clientX - drag.x
      const dy = event.clientY - drag.y
      const steps = drag.chain ?? [
        { joint: drag.joint, tip: drag.joint, weight: 1 },
      ]
      for (const step of steps) {
        const delta = findBendDelta(
          entry.layer,
          step.joint,
          dx * step.weight,
          dy * step.weight,
          step.tip,
        )
        if (delta.pitch !== 0 || delta.roll !== 0) {
          callbacks.onRotateJoint(
            entry.layer.id,
            step.joint,
            delta,
            `drag${drag.serial}`,
          )
        }
      }
      drag = { ...drag, x: event.clientX, y: event.clientY, moved: true }
      return
    }
    if (drag.kind === "move") {
      if (
        !drag.hasMoved &&
        Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6
      ) {
        return
      }
      const entry = entries.get(drag.id)
      const point = planePoint(event.clientX, event.clientY, drag.plane)
      if (entry === undefined || point === null) return
      drag = { ...drag, hasMoved: true }
      const grid = current?.grid
      const snap = (value: number) =>
        grid?.isSnap ? Math.round(value / grid.moveStep) * grid.moveStep : value
      entry.root.position.x = snap(
        Math.min(15, Math.max(-15, point.x + drag.offsetX)),
      )
      entry.root.position.z = snap(
        Math.min(15, Math.max(-15, point.z + drag.offsetZ)),
      )
      callbacks.onTransform(entry.layer.id, readTransform(entry), false)
    }
  }

  /** 髪の制御点を指の位置（カメラに向いた面の上）へ動かす */
  const emitHairPoint = (
    target: { id: string; tuftId: string; index: number; plane: Plane },
    event: PointerEvent,
    isEnd: boolean,
  ) => {
    const doll = entries.get(target.id)?.doll ?? null
    const point = planePoint(event.clientX, event.clientY, target.plane)
    if (doll === null || point === null) return
    const local = doll.hairOrigin
      .worldToLocal(point)
      .divideScalar(doll.headRadius)
    const round = (value: number) => Math.round(value * 1000) / 1000
    callbacks.onMoveHairPoint?.(
      target.id,
      target.tuftId,
      target.index,
      [round(local.x), round(local.y), round(local.z)],
      isEnd,
    )
  }

  const onPointerUp = (event: PointerEvent) => {
    pointers.delete(event.pointerId)
    const ended = drag
    if (ended?.kind === "hair") emitHairPoint(ended, event, true)
    if (ended?.kind === "move" && ended.hasMoved) {
      const entry = entries.get(ended.id)
      if (entry !== undefined) {
        callbacks.onTransform(entry.layer.id, readTransform(entry), true)
      }
    }
    // 選んでいる物を動かさずに押し直したら、重なっている奥の物に切り替える
    if (
      ended?.kind === "move" &&
      !ended.hasMoved &&
      ended.wasSelected &&
      ended.cycle.length > 1
    ) {
      const index = ended.cycle.indexOf(ended.id)
      callbacks.onSelect(ended.cycle[(index + 1) % ended.cycle.length])
    }
    if (ended?.kind === "bend" && !ended.moved) {
      callbacks.onSelectJoint(ended.id, ended.joint)
      callbacks.onTapHandle?.(ended.id, ended.joint)
    }
    // 何もない所を軽く押しただけなら選択を外す（未選択で物を軽く押したなら選ぶ）
    if (
      ended?.kind === "orbit" &&
      pointers.size === 0 &&
      event.type === "pointerup" &&
      Math.hypot(event.clientX - ended.startX, event.clientY - ended.startY) < 6
    ) {
      callbacks.onSelect(ended.pendingSelectId ?? null)
    }
    if (pointers.size === 0) {
      drag = null
      return
    }
    // ピンチの片方を離したら、残った指で回す
    const [rest] = [...pointers.values()]
    drag = { kind: "orbit", x: rest.x, y: rest.y, startX: -999, startY: -999 }
  }

  const onWheel = (event: WheelEvent) => {
    event.preventDefault()
    zoom(Math.exp(event.deltaY * 0.0015))
    emitCamera()
    requestRender()
  }

  const onContextMenu = (event: Event) => event.preventDefault()

  const element = renderer.domElement
  // 手のハンドルのダブルクリックで、手の編集を開く
  const onDoubleClick = (event: MouseEvent) => {
    const handle = pickEditHandle(event.clientX, event.clientY, "mouse")
    if (handle !== null && handle.handle.joint.endsWith("LowerArm")) {
      callbacks.onTapHandle?.(handle.id, handle.handle.joint)
    }
  }
  element.addEventListener("dblclick", onDoubleClick)
  element.addEventListener("pointerdown", onPointerDown)
  element.addEventListener("pointermove", onPointerMove)
  element.addEventListener("pointerup", onPointerUp)
  element.addEventListener("pointercancel", onPointerUp)
  element.addEventListener("wheel", onWheel, { passive: false })
  element.addEventListener("contextmenu", onContextMenu)

  resize()
  applyCamera()

  return {
    setScene: (next) => {
      const previous = current
      current = next
      cameraState = { ...next.camera, target: { ...next.camera.target } }
      if (previous?.floorColor !== next.floorColor) {
        floorMaterial.color.set(next.floorColor)
      }
      grid.visible = next.grid.isVisible
      if (previous?.grid.moveStep !== next.grid.moveStep) {
        const visible = grid.visible
        grid.removeFromParent()
        grid.dispose()
        const divisions = Math.max(
          4,
          Math.min(120, Math.round(12 / next.grid.moveStep)),
        )
        grid = new GridHelper(12, divisions, 0x7a8499, 0x4a5163)
        grid.visible = visible
        scene.add(grid)
      }
      syncLayers(next)
      updateGizmo()
      rebuildJointHandles()
      rebuildHairHandles()
      requestRender()
    },
    setGizmoMode: (mode) => {
      gizmoMode = mode
      updateGizmo()
      syncLights()
      requestRender()
    },
    setViewMode: (mode) => {
      viewMode = mode
      updateGizmo()
      syncLights()
      requestRender()
    },
    setAspect: (next) => {
      if (aspect === next) return
      aspect = next
      frameRect = findFrameRect()
      callbacks.onFrameChange(frameRect)
      requestRender()
    },
    setJointMode: (nextIsJointMode, joint) => {
      isJointMode = nextIsJointMode
      selectedJoint = joint
      updateGizmo()
      rebuildJointHandles()
      requestRender()
    },
    setHairEdit: (target) => {
      hairEdit = target
      rebuildHairHandles()
      requestRender()
    },
    setDepthOptions: (options) => {
      depthOptions = { ...depthOptions, ...options }
      requestRender()
    },
    setOverlapOptions: (options) => {
      overlapOptions = { ...overlapOptions, ...options }
    },
    setInteractive: (next) => {
      isInteractive = next
      transform.enabled = next
    },
    setHandKeypoints: (enabled) => {
      isHandKeypoints = enabled
      requestRender()
    },
    renderPoseImage: (width, height) => {
      applyCamera()
      const canvas = document.createElement("canvas")
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext("2d")
      if (ctx === null) return ""
      const previousAspect = outputCamera.aspect
      outputCamera.aspect = width / height
      outputCamera.updateProjectionMatrix()
      occluderCache = new Map()
      try {
        drawOpenpose(
          ctx,
          width,
          height,
          projectPeople(outputCamera, width, height, 0, 0, true),
        )
        drawOpenposeHands(
          ctx,
          width,
          height,
          projectHands(outputCamera, width, height, 0, 0, true),
        )
      } finally {
        for (const meshes of occluderCache.values()) {
          for (const mesh of meshes) {
            if (mesh.material === occluderMaterial) mesh.geometry.dispose()
          }
        }
        occluderCache = null
      }
      outputCamera.aspect = previousAspect
      outputCamera.updateProjectionMatrix()
      return canvas.toDataURL("image/png")
    },
    renderDepthImage: (width, height) => renderToImage(width, height, "depth"),
    renderModelImage: (width, height) => renderToImage(width, height, "model"),
    renderNormalImage: (width, height) =>
      renderToImage(width, height, "normal"),
    renderLineImage: (width, height) => {
      // 法線と奥行きをそれぞれ線にして重ねる（法線は折れ目、奥行きは前後の境目）
      const read = (kind: RenderKind) => {
        applyCamera()
        const previousSize = new Vector2()
        renderer.getSize(previousSize)
        const previousRatio = renderer.getPixelRatio()
        renderer.setPixelRatio(1)
        renderer.setSize(width, height, false)
        const previousAspect = outputCamera.aspect
        outputCamera.aspect = width / height
        outputCamera.updateProjectionMatrix()
        renderWith(kind, outputCamera)
        const copy = document.createElement("canvas")
        copy.width = width
        copy.height = height
        const context = copy.getContext("2d", { willReadFrequently: true })
        context?.drawImage(renderer.domElement, 0, 0, width, height)
        const pixels = context?.getImageData(0, 0, width, height) ?? null
        outputCamera.aspect = previousAspect
        outputCamera.updateProjectionMatrix()
        renderer.setPixelRatio(previousRatio)
        renderer.setSize(previousSize.x, previousSize.y, false)
        return pixels
      }
      const normal = read("normal")
      const depth = read("depth")
      renderScene()
      if (normal === null || depth === null) return ""
      const line = toLinePixels(
        [
          findCannyEdges(normal, { low: 20, high: 60 }),
          findCannyEdges(depth, { low: 12, high: 36 }),
        ],
        width,
        height,
      )
      const out = document.createElement("canvas")
      out.width = width
      out.height = height
      out
        .getContext("2d")
        ?.putImageData(
          new ImageData(new Uint8ClampedArray(line.data), width, height),
          0,
          0,
        )
      return out.toDataURL("image/png")
    },
    findScreenOrder: () => {
      applyCamera()
      return generationPeople()
        .map((entry) => ({
          id: entry.layer.id,
          x: entry.skeleton
            ? entry.skeleton.pelvis.clone().project(outputCamera).x
            : 0,
        }))
        .sort((a, b) => a.x - b.x)
        .map((item) => item.id)
    },
    findScreenBoxes: () => {
      applyCamera()
      return screenBoxes()
    },
    findScreenHandles: () => {
      applyCamera()
      const entry =
        current?.selectedId == null
          ? undefined
          : entries.get(current.selectedId)
      if (entry === undefined || entry.skeleton === null) return []
      const rect = renderer.domElement.getBoundingClientRect()
      return editHandles(entry.skeleton).map((handle) => {
        const p = project(handle.point, camera, rect.width, rect.height)
        return { joint: handle.joint, x: p.x, y: p.y }
      })
    },
    findScreenKeypoints: () => {
      applyCamera()
      const result = new Map<string, { x: number; y: number }[]>()
      for (const entry of generationPeople()) {
        if (entry.skeleton === null) continue
        result.set(
          entry.layer.id,
          entry.skeleton.keypoints
            .map((point) => project(point, outputCamera, 1, 1))
            .filter((p) => !p.isBehind)
            .map((p) => ({ x: p.x, y: p.y })),
        )
      }
      return result
    },
    findCameraAngle: (layerId) => {
      applyCamera()
      const people = generationPeople()
      const entry =
        people.find((item) => item.layer.id === layerId) ?? people[0] ?? null
      const skeleton = entry?.skeleton ?? null
      if (skeleton === null) return null
      const facing = Math.atan2(
        skeleton.torsoForward.x,
        skeleton.torsoForward.z,
      )
      const toCamera = Math.atan2(
        outputCamera.position.x - skeleton.pelvis.x,
        outputCamera.position.z - skeleton.pelvis.z,
      )
      const points = [
        ...skeleton.keypoints,
        skeleton.headCenter.clone().add(new Vector3(0, skeleton.headRadius, 0)),
        skeleton.rightToe,
        skeleton.leftToe,
      ].map((point) => point.clone().project(outputCamera))
      const ys = points.map((point) => point.y)
      return {
        relativeAzimuth: normalizeDegrees(
          ((toCamera - facing) * 180) / Math.PI,
        ),
        elevation: cameraState.elevation,
        roll: cameraState.roll,
        framing: (Math.max(...ys) - Math.min(...ys)) / 2,
        fov: cameraState.fov,
      }
    },
    findWorldBounds: () => {
      const points = generationPeople().flatMap((entry) =>
        entry.skeleton
          ? [...entry.skeleton.keypoints, entry.skeleton.headCenter]
          : [],
      )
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
    findWorldMesh: (stride = 8) =>
      generationPeople().flatMap((entry) => {
        const doll = entry.doll
        if (doll === null) return []
        entry.root.updateMatrixWorld(true)
        const bones: Record<
          string,
          { parent: string | null; p: [number, number, number] }
        > = {}
        const tmp = new Vector3()
        for (const [name, bone] of doll.allBones) {
          bone.getWorldPosition(tmp)
          bones[name] = {
            parent: bone.parent instanceof Bone ? bone.parent.name : null,
            p: [tmp.x, tmp.y, tmp.z],
          }
        }
        const verts: number[] = []
        const vertBone: string[] = []
        for (const mesh of doll.bodyMeshes) {
          const skinned = mesh as SkinnedMesh
          const index = skinned.geometry.getAttribute("skinIndex")
          const weight = skinned.geometry.getAttribute("skinWeight")
          for (
            let i = 0;
            i < skinned.geometry.attributes.position.count;
            i += stride
          ) {
            skinned.getVertexPosition(i, tmp)
            tmp.applyMatrix4(skinned.matrixWorld)
            verts.push(tmp.x, tmp.y, tmp.z)
            let best = 0
            for (let k = 1; k < 4; k += 1)
              if (weight.getComponent(i, k) > weight.getComponent(i, best))
                best = k
            vertBone.push(
              skinned.skeleton.bones[index.getComponent(i, best)].name,
            )
          }
        }
        return [{ id: entry.layer.id, bones, verts, vertBone }]
      }),
    getFrameRect: () => frameRect,
    findScreenAnchor: (layerId) => {
      const entry = entries.get(layerId)
      if (entry === undefined || !entry.root.visible) return null
      let top: Vector3
      if (entry.skeleton !== null) {
        top = entry.skeleton.headCenter.clone()
        top.y +=
          0.16 * (entry.layer.kind === "person" ? entry.layer.height / 1.6 : 1)
      } else {
        const box = new Box3().setFromObject(entry.root)
        if (box.isEmpty()) return null
        top = new Vector3(
          (box.min.x + box.max.x) / 2,
          box.max.y,
          (box.min.z + box.max.z) / 2,
        )
      }
      const projected = top.project(camera)
      if (projected.z > 1) return null
      const width = renderer.domElement.clientWidth
      const height = renderer.domElement.clientHeight
      return {
        x: ((projected.x + 1) / 2) * width,
        y: ((1 - projected.y) / 2) * height,
      }
    },
    dispose: () => {
      isDisposed = true
      if (frame !== 0) cancelAnimationFrame(frame)
      observer.disconnect()
      element.removeEventListener("dblclick", onDoubleClick)
      element.removeEventListener("pointerdown", onPointerDown)
      element.removeEventListener("pointermove", onPointerMove)
      element.removeEventListener("pointerup", onPointerUp)
      element.removeEventListener("pointercancel", onPointerUp)
      element.removeEventListener("wheel", onWheel)
      element.removeEventListener("contextmenu", onContextMenu)
      transform.detach()
      transform.dispose()
      for (const entry of entries.values()) disposeEntry(entry)
      entries.clear()
      floor.geometry.dispose()
      floorMaterial.dispose()
      depthFloor.geometry.dispose()
      jointGeometry.dispose()
      grid.dispose()
      lightRig.dispose()
      renderer.dispose()
      element.remove()
      overlay.remove()
    },
  }
}
