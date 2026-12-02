import {
  AmbientLight,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  type Light,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PCFSoftShadowMap,
  type PerspectiveCamera,
  PointLight,
  type Raycaster,
  RingGeometry,
  type Scene,
  SphereGeometry,
  SpotLight,
  Vector3,
  type WebGLRenderer,
} from "three"
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js"
import {
  maxShadowLights,
  type SceneLight,
} from "~/routes/($lang).generation._index/utils/scene-light"

/**
 * 光源を three.js に置く（スタジオ・「3Dで構図」で共通）。
 * 光源が 1 つでもあれば元の照明（半球光・太陽）を弱め、光源の光に置き換える。
 * 影は強い太陽・スポットの上位 2 本だけ（解像度は控えめ）。
 */

export type RigLight = {
  id: string
  light: SceneLight
  isVisible: boolean
  isLocked: boolean
}

export type LightRigBase = {
  /** 元の照明（光源があれば弱める）: [light, 元の強さ, 光源があるときの強さ] */
  items: [Light, number, number][]
}

export type LightRig = {
  /** 画面の中の目印（ギズモ込み）。見本の画像を描くときは隠す */
  group: Group
  sync: (props: {
    lights: RigLight[]
    selectedId: string | null
    canEdit: boolean
  }) => void
  /** 光源の目印をタップしたか（光源の ID） */
  pick: (raycaster: Raycaster) => string | null
  isDragging: () => boolean
  /** 影を落とす・受ける物にする（読み込みが終わった後の物にも付けるため、描く前に呼ぶ） */
  markShadowCasters: (roots: Object3D[], receivers: Object3D[]) => void
  hasLights: () => boolean
  dispose: () => void
}

const kindIntensity = { sun: 2.4, spot: 5, point: 3, ambient: 1.4 }

export const createLightRig = (props: {
  scene: Scene
  camera: PerspectiveCamera
  renderer: WebGLRenderer
  base: LightRigBase
  onChange: (id: string, light: SceneLight, isEnd: boolean) => void
  requestRender: () => void
}): LightRig => {
  const { scene, camera, renderer, base } = props
  const isCoarse =
    typeof window !== "undefined" &&
    window.matchMedia("(pointer: coarse)").matches
  const shadowSize = isCoarse ? 512 : 1024
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap

  const group = new Group()
  group.name = "lightRig"
  scene.add(group)
  const lightsGroup = new Group()
  scene.add(lightsGroup)
  const markerGeometry = new SphereGeometry(0.1, 16, 12)
  const hitGeometry = new SphereGeometry(0.28, 8, 6)
  const ringGeometry = new RingGeometry(0.05, 0.09, 24)
  const hitMaterial = new MeshBasicMaterial({ visible: false })

  type Entry = {
    id: string
    light: SceneLight
    three: Light | null
    kind: SceneLight["kind"]
    marker: Group
    markerMaterial: MeshBasicMaterial
    targetHandle: Group
    line: Line
    lineMaterial: LineBasicMaterial
    hit: Mesh
    isLocked: boolean
  }
  const entries = new Map<string, Entry>()

  const positionTransform = new TransformControls(camera, renderer.domElement)
  const targetTransform = new TransformControls(camera, renderer.domElement)
  for (const control of [positionTransform, targetTransform]) {
    control.setMode("translate")
    control.setSize(isCoarse ? 1.1 : 0.8)
    group.add(control.getHelper())
  }
  let selected: Entry | null = null

  const readLight = (entry: Entry): SceneLight => ({
    ...entry.light,
    position: {
      x: entry.marker.position.x,
      y: entry.marker.position.y,
      z: entry.marker.position.z,
    },
    target: {
      x: entry.targetHandle.position.x,
      y: entry.targetHandle.position.y,
      z: entry.targetHandle.position.z,
    },
  })

  const updateLine = (entry: Entry) => {
    const attr = entry.line.geometry.getAttribute("position")
    attr.setXYZ(
      0,
      entry.marker.position.x,
      entry.marker.position.y,
      entry.marker.position.z,
    )
    attr.setXYZ(
      1,
      entry.targetHandle.position.x,
      entry.targetHandle.position.y,
      entry.targetHandle.position.z,
    )
    attr.needsUpdate = true
  }

  const applyThree = (entry: Entry) => {
    const three = entry.three
    if (three === null) return
    const { light } = entry
    three.color = new Color(light.color)
    three.intensity = light.intensity * kindIntensity[light.kind]
    three.position.set(light.position.x, light.position.y, light.position.z)
    if (three instanceof DirectionalLight || three instanceof SpotLight) {
      three.target.position.set(light.target.x, light.target.y, light.target.z)
      three.target.updateMatrixWorld()
    }
  }

  const createThree = (light: SceneLight): Light => {
    if (light.kind === "sun") {
      const sun = new DirectionalLight(0xffffff, 1)
      sun.shadow.mapSize.set(shadowSize, shadowSize)
      const cam = sun.shadow.camera
      cam.left = -3
      cam.right = 3
      cam.top = 3
      cam.bottom = -3
      cam.near = 0.5
      cam.far = 20
      sun.shadow.bias = -0.0006
      sun.shadow.normalBias = 0.025
      lightsGroup.add(sun.target)
      return sun
    }
    if (light.kind === "spot") {
      const spot = new SpotLight(0xffffff, 1, 0, 0.55, 0.5, 0)
      spot.shadow.mapSize.set(shadowSize, shadowSize)
      spot.shadow.camera.near = 0.3
      spot.shadow.camera.far = 20
      spot.shadow.bias = -0.0006
      spot.shadow.normalBias = 0.025
      lightsGroup.add(spot.target)
      return spot
    }
    if (light.kind === "point") return new PointLight(0xffffff, 1, 0, 0)
    return new AmbientLight(0xffffff, 1)
  }

  const createEntry = (id: string, light: SceneLight): Entry => {
    const marker = new Group()
    const markerMaterial = new MeshBasicMaterial({
      color: 0xffffff,
      depthTest: false,
      transparent: true,
    })
    const sphere = new Mesh(markerGeometry, markerMaterial)
    sphere.renderOrder = 12
    marker.add(sphere)
    const hit = new Mesh(hitGeometry, hitMaterial)
    hit.userData.lightId = id
    marker.add(hit)
    marker.userData.lightId = id
    const targetHandle = new Group()
    const ring = new Mesh(
      ringGeometry,
      new MeshBasicMaterial({
        color: 0xffffff,
        side: DoubleSide,
        depthTest: false,
        transparent: true,
        opacity: 0.8,
      }),
    )
    ring.renderOrder = 12
    targetHandle.add(ring)
    const lineGeometry = new BufferGeometry()
    lineGeometry.setAttribute(
      "position",
      new Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3),
    )
    const lineMaterial = new LineBasicMaterial({
      color: 0xffffff,
      depthTest: false,
      transparent: true,
      opacity: 0.55,
    })
    const line = new Line(lineGeometry, lineMaterial)
    line.renderOrder = 11
    line.frustumCulled = false
    group.add(marker, targetHandle, line)
    return {
      id,
      light,
      three: null,
      kind: light.kind,
      marker,
      markerMaterial,
      targetHandle,
      line,
      lineMaterial,
      hit,
      isLocked: false,
    }
  }

  const disposeEntry = (entry: Entry) => {
    if (entry.three !== null) {
      lightsGroup.remove(entry.three)
      if (
        entry.three instanceof DirectionalLight ||
        entry.three instanceof SpotLight
      ) {
        lightsGroup.remove(entry.three.target)
      }
      entry.three.dispose?.()
    }
    group.remove(entry.marker, entry.targetHandle, entry.line)
    entry.line.geometry.dispose()
    entry.lineMaterial.dispose()
    entry.markerMaterial.dispose()
    if (selected === entry) selected = null
  }

  const handleChange = (isEnd: boolean) => {
    if (selected === null) return
    const next = readLight(selected)
    selected.light = next
    applyThree(selected)
    updateLine(selected)
    props.onChange(selected.id, next, isEnd)
    props.requestRender()
  }
  for (const control of [positionTransform, targetTransform]) {
    control.addEventListener("objectChange", () => handleChange(false))
    control.addEventListener("mouseUp", () => handleChange(true))
    control.addEventListener("change", () => props.requestRender())
  }

  let hasLightsFlag = false

  const sync: LightRig["sync"] = ({ lights, selectedId, canEdit }) => {
    const ids = new Set(lights.map((item) => item.id))
    for (const [id, entry] of entries) {
      if (!ids.has(id)) {
        disposeEntry(entry)
        entries.delete(id)
      }
    }
    const visible = lights.filter((item) => item.isVisible)
    // 影を出す光: 強い太陽・スポットの上位 2 本
    const shadowIds = new Set(
      visible
        .filter(
          (item) => item.light.kind === "sun" || item.light.kind === "spot",
        )
        .sort((a, b) => b.light.intensity - a.light.intensity)
        .slice(0, maxShadowLights)
        .map((item) => item.id),
    )
    for (const item of lights) {
      let entry = entries.get(item.id)
      if (entry !== undefined && entry.kind !== item.light.kind) {
        disposeEntry(entry)
        entries.delete(item.id)
        entry = undefined
      }
      if (entry === undefined) {
        entry = createEntry(item.id, item.light)
        entries.set(item.id, entry)
      }
      const dragging =
        selected === entry &&
        (positionTransform.dragging || targetTransform.dragging)
      if (!dragging) {
        entry.light = item.light
        entry.marker.position.set(
          item.light.position.x,
          item.light.position.y,
          item.light.position.z,
        )
        entry.targetHandle.position.set(
          item.light.target.x,
          item.light.target.y,
          item.light.target.z,
        )
      }
      entry.isLocked = item.isLocked
      if (entry.three === null) {
        entry.three = createThree(item.light)
        lightsGroup.add(entry.three)
      }
      entry.three.visible = item.isVisible
      entry.three.castShadow = item.isVisible && shadowIds.has(item.id)
      applyThree(entry)
      const color = new Color(item.light.color)
      entry.markerMaterial.color.copy(color)
      const isSelected = item.id === selectedId
      const showMarker = item.isVisible
      entry.marker.visible = showMarker
      entry.marker.scale.setScalar(isSelected ? 1.3 : 1)
      const hasAim = item.light.kind === "sun" || item.light.kind === "spot"
      entry.targetHandle.visible = showMarker && isSelected && hasAim
      entry.line.visible = showMarker && hasAim && isSelected
      entry.lineMaterial.color.copy(color)
      ;(
        entry.targetHandle.children[0] as Mesh<RingGeometry, MeshBasicMaterial>
      ).material.color.copy(color)
      updateLine(entry)
    }
    hasLightsFlag = visible.length > 0
    // 光源があれば元の照明を弱める
    for (const [light, original, dim] of base.items) {
      light.intensity = hasLightsFlag ? dim : original
    }
    const picked = selectedId === null ? undefined : entries.get(selectedId)
    selected = picked ?? null
    const item = lights.find((entry) => entry.id === selectedId)
    const attach =
      selected !== null && item?.isVisible && canEdit && !item.isLocked
    if (attach && selected !== null) {
      if (positionTransform.object !== selected.marker) {
        positionTransform.attach(selected.marker)
      }
      const hasAim = selected.kind === "sun" || selected.kind === "spot"
      if (hasAim) {
        if (targetTransform.object !== selected.targetHandle) {
          targetTransform.attach(selected.targetHandle)
        }
      } else if (targetTransform.object !== undefined) {
        targetTransform.detach()
      }
    } else {
      if (positionTransform.object !== undefined) positionTransform.detach()
      if (targetTransform.object !== undefined) targetTransform.detach()
    }
    props.requestRender()
  }

  const pick: LightRig["pick"] = (raycaster) => {
    const hits = [...entries.values()]
      .filter((entry) => entry.marker.visible)
      .map((entry) => entry.hit)
    const first = raycaster.intersectObjects(hits, false)[0]
    const id = first?.object.userData.lightId
    return typeof id === "string" ? id : null
  }

  const markShadowCasters: LightRig["markShadowCasters"] = (
    roots,
    receivers,
  ) => {
    if (!hasLightsFlag) return
    for (const root of roots) {
      root.traverse((child) => {
        const mesh = child as Mesh
        if (mesh.isMesh && child.userData.noShadow !== true) {
          mesh.castShadow = true
          mesh.receiveShadow = true
        }
      })
    }
    for (const receiver of receivers) {
      ;(receiver as Mesh).receiveShadow = true
    }
  }

  const tmp = new Vector3()
  void tmp

  return {
    group,
    sync,
    pick,
    isDragging: () => positionTransform.dragging || targetTransform.dragging,
    markShadowCasters,
    hasLights: () => hasLightsFlag,
    dispose: () => {
      for (const entry of entries.values()) disposeEntry(entry)
      entries.clear()
      positionTransform.dispose()
      targetTransform.dispose()
      markerGeometry.dispose()
      hitGeometry.dispose()
      ringGeometry.dispose()
      scene.remove(group, lightsGroup)
    },
  }
}
