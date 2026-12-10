import { findStudioObject } from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import type {
  StudioLayer,
  StudioObjectLayer,
  StudioScene,
  StudioTransform,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

/** 前からある素材の上面（高さ・横幅・奥行き。実寸 m） */
const staticSupports: Record<string, { top: number; w: number; d: number }> = {
  desk: { top: 0.72, w: 1.0, d: 0.6 },
  "table-round": { top: 0.72, w: 0.9, d: 0.9 },
  "side-table": { top: 0.55, w: 0.5, d: 0.5 },
}

/** 前からある素材のうち、机や棚の上に置く小物 */
const staticCarriers = new Set(["laptop", "books", "monitor", "lamp-table"])

type Support = {
  layer: StudioObjectLayer
  /** 上面の高さ（レイヤーの y を含む） */
  top: number
  halfW: number
  halfD: number
}

const radians = (degrees: number) => (degrees * Math.PI) / 180

/** 机・棚など物を置ける面 */
const toSupport = (layer: StudioObjectLayer): Support | null => {
  const object = findStudioObject(layer.objectId)
  if (object === null) return null
  const scale = layer.transform.scale
  const fixed = staticSupports[layer.objectId]
  if (fixed) {
    return {
      layer,
      top: layer.transform.position.y + fixed.top * scale.y,
      halfW: (fixed.w * scale.x) / 2,
      halfD: (fixed.d * scale.z) / 2,
    }
  }
  if (!object.dims || object.seat || object.placement === "surface") return null
  const height = object.surfaceHeight ?? 0
  if (height <= 0) return null
  return {
    layer,
    top: layer.transform.position.y + height * scale.y,
    halfW: (object.dims[0] * scale.x) / 2,
    halfD: (object.dims[2] * scale.z) / 2,
  }
}

/** 机や棚の上に置く小物か */
export const isStudioSurfaceCarrier = (objectId: string) => {
  if (staticCarriers.has(objectId)) return true
  return findStudioObject(objectId)?.placement === "surface"
}

/** 点（x, z）が support の上面に入っているか（向きを戻して調べる）。入っていれば面の中心からの距離 */
const isOver = (support: Support, x: number, z: number, margin: number) => {
  const { position, rotation } = support.layer.transform
  const angle = radians(rotation.y)
  const dx = x - position.x
  const dz = z - position.z
  const lx = dx * Math.cos(angle) - dz * Math.sin(angle)
  const lz = dx * Math.sin(angle) + dz * Math.cos(angle)
  return (
    Math.abs(lx) <= support.halfW + margin &&
    Math.abs(lz) <= support.halfD + margin
  )
}

const supportsOf = (layers: StudioLayer[], exceptId: string) => {
  const result: Support[] = []
  for (const layer of layers) {
    if (layer.kind !== "object" || layer.id === exceptId) continue
    if (isStudioSurfaceCarrier(layer.objectId)) continue
    const support = toSupport(layer)
    if (support) result.push(support)
  }
  return result
}

/**
 * 手で動かした小物（コップ・本・ノートパソコンなど）を、下にある机・棚の上面に乗せる。
 * 面の上にいなければ床（y = 0）に降ろす。x・z が動いていないとき（高さだけ変えたとき）は触らない
 */
export const snapToSurface = (
  scene: Pick<StudioScene, "layers">,
  layer: StudioObjectLayer,
  next: StudioTransform,
): StudioTransform => {
  if (!isStudioSurfaceCarrier(layer.objectId)) return next
  const moved =
    Math.abs(next.position.x - layer.transform.position.x) > 1e-6 ||
    Math.abs(next.position.z - layer.transform.position.z) > 1e-6
  if (!moved) return next
  let top = 0
  for (const support of supportsOf(scene.layers, layer.id)) {
    if (
      support.top > top &&
      isOver(support, next.position.x, next.position.z, 0)
    ) {
      top = support.top
    }
  }
  if (Math.abs(top - next.position.y) < 1e-6) return next
  return { ...next, position: { ...next.position, y: top } }
}

/**
 * パネルから置いた小物の位置。置こうとした場所に机・棚が無ければ、近く（1.5m 以内）の机・棚の上面の中心に置く
 */
export const placeOnNearestSurface = (
  scene: Pick<StudioScene, "layers">,
  objectId: string,
  position: { x: number; z: number },
): { x: number; y: number; z: number } => {
  if (!isStudioSurfaceCarrier(objectId)) return { ...position, y: 0 }
  const supports = supportsOf(scene.layers, "")
  let best: { support: Support; distance: number } | null = null
  for (const support of supports) {
    const { x, z } = support.layer.transform.position
    const distance = Math.hypot(position.x - x, position.z - z)
    const over = isOver(support, position.x, position.z, 0)
    if (!over && distance > 1.5) continue
    const score = over ? -1 : distance
    if (best === null || score < best.distance)
      best = { support, distance: score }
  }
  if (best === null) return { ...position, y: 0 }
  const target = best.support
  const over = isOver(target, position.x, position.z, 0)
  return {
    x: over ? position.x : target.layer.transform.position.x,
    y: target.top,
    z: over ? position.z : target.layer.transform.position.z,
  }
}
