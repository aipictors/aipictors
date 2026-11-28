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
  type ProjectedKeypoint,
  type ScenePerson,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import type { CameraAngle } from "~/routes/($lang).generation._index/utils/scene-3d-prompt"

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
  onMovePerson: (id: string, x: number, z: number) => void
  onChangeCamera: (camera: SceneCamera) => void
}

export type SceneEngine = {
  setPeople: (people: ScenePerson[], selectedId: string | null) => void
  setCamera: (camera: SceneCamera) => void
  setViewMode: (mode: SceneViewMode) => void
  /** 生成のサイズの縦横比（幅 / 高さ） */
  setAspect: (aspect: number) => void
  renderPoseImage: (width: number, height: number) => string
  renderDepthImage: (width: number, height: number) => string
  findCameraAngle: (personId: string | null) => CameraAngle | null
  dispose: () => void
}

const personColors = [0xf4a3b8, 0x8fc7f4, 0xa8e0a0, 0xf6d38a, 0xc9a8f0]

const unitCylinder = new CylinderGeometry(1, 1, 1, 14)
const unitSphere = new SphereGeometry(1, 18, 14)
const up = new Vector3(0, 1, 0)

const depthMaterial = new ShaderMaterial({
  uniforms: { uNear: { value: 1 }, uFar: { value: 10 } },
  vertexShader: `
    varying float vViewZ;
    void main() {
      vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
      vViewZ = -viewPosition.z;
      gl_Position = projectionMatrix * viewPosition;
    }
  `,
  fragmentShader: `
    uniform float uNear;
    uniform float uFar;
    varying float vViewZ;
    void main() {
      float d = clamp((vViewZ - uNear) / (uFar - uNear), 0.0, 1.0);
      float v = pow(1.0 - d, 1.4);
      gl_FragColor = vec4(vec3(v), 1.0);
    }
  `,
})

export const createSceneEngine = (
  container: HTMLElement,
  callbacks: SceneEngineCallbacks,
): SceneEngine => {
  const renderer = new WebGLRenderer({ antialias: true, alpha: false })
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

  scene.add(new HemisphereLight(0xffffff, 0x445066, 1.6))
  scene.add(new AmbientLight(0xffffff, 0.35))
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

  const camera = new PerspectiveCamera(35, 1, 0.05, 200)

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
  let aspect = 1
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
      const add = (mesh: Mesh) => {
        mesh.userData.personId = person.id
        group.add(mesh)
      }
      // 胴体
      const chest = k[1].clone().lerp(skeleton.pelvis, 0.12)
      add(segment(skeleton.pelvis, chest, 0.1 * s, material))
      add(segment(k[2], k[5], 0.055 * s, material))
      add(segment(k[8], k[11], 0.075 * s, material))
      add(ball(skeleton.pelvis, 0.11 * s, material))
      add(segment(k[1], skeleton.headCenter, 0.04 * s, material))
      // 頭と、向きが分かるように鼻
      add(ball(skeleton.headCenter, skeleton.headRadius, material))
      add(ball(k[0], 0.028 * s, accent))
      // 腕
      for (const [shoulder, elbow, wrist, tip] of [
        [k[2], k[3], k[4], skeleton.rightHandTip],
        [k[5], k[6], k[7], skeleton.leftHandTip],
      ]) {
        add(ball(shoulder, 0.055 * s, material))
        add(segment(shoulder, elbow, 0.042 * s, material))
        add(ball(elbow, 0.04 * s, material))
        add(segment(elbow, wrist, 0.036 * s, material))
        add(ball(tip, 0.042 * s, material))
        add(segment(wrist, tip, 0.032 * s, material))
      }
      // 脚
      for (const [hip, knee, ankle, toe] of [
        [k[8], k[9], k[10], skeleton.rightToe],
        [k[11], k[12], k[13], skeleton.leftToe],
      ]) {
        add(segment(hip, knee, 0.065 * s, material))
        add(ball(knee, 0.058 * s, material))
        add(segment(knee, ankle, 0.05 * s, material))
        add(ball(ankle, 0.045 * s, material))
        add(segment(ankle, toe, 0.04 * s, accent))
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
    depthMaterial.uniforms.uFar.value = far + Math.max(2.5, far - near)
  }

  const renderScene = () => {
    applyCamera()
    if (viewMode === "depth") {
      fitDepthRange()
      scene.overrideMaterial = depthMaterial
      grid.visible = false
      floor.visible = true
      renderer.setClearColor(0x000000, 1)
    } else {
      scene.overrideMaterial = null
      grid.visible = true
      floor.visible = false
      renderer.setClearColor(backgroundColor, 1)
    }
    renderer.render(scene, camera)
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
