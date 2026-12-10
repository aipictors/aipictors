import { describe, expect, it } from "bun:test"
import {
  placeOnNearestSurface,
  snapToSurface,
} from "~/routes/($lang).generation_.studio/utils/studio-surface-snap"
import { createObjectLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"

const desk = createObjectLayer({ name: "机", objectId: "desk" })
const scene = { layers: [desk] }

describe("snapToSurface", () => {
  it("机の上へ動かした小物は机の高さに乗る", () => {
    const laptop = createObjectLayer({ name: "PC", objectId: "laptop" })
    const next = { ...laptop.transform, position: { x: 0.2, y: 0, z: 0.1 } }
    expect(snapToSurface(scene, laptop, next).position.y).toBeCloseTo(0.72)
  })
  it("机から外へ動かすと床に降りる", () => {
    const laptop = createObjectLayer({
      name: "PC",
      objectId: "laptop",
      position: { x: 0, y: 0.72, z: 0 },
    })
    const next = { ...laptop.transform, position: { x: 3, y: 0.72, z: 0 } }
    expect(snapToSurface(scene, laptop, next).position.y).toBe(0)
  })
  it("机を回しても向きに合わせて判定する", () => {
    const turned = createObjectLayer({
      name: "机",
      objectId: "desk",
      rotationY: 90,
    })
    const laptop = createObjectLayer({ name: "PC", objectId: "laptop" })
    const near = { ...laptop.transform, position: { x: 0, y: 0, z: 0.45 } }
    expect(
      snapToSurface({ layers: [turned] }, laptop, near).position.y,
    ).toBeCloseTo(0.72)
    const far = { ...laptop.transform, position: { x: 0.45, y: 0, z: 0 } }
    expect(snapToSurface({ layers: [turned] }, laptop, far).position.y).toBe(0)
  })
  it("家具は触らない", () => {
    const chair = createObjectLayer({ name: "椅子", objectId: "chair" })
    const next = { ...chair.transform, position: { x: 0, y: 0, z: 0 } }
    expect(snapToSurface(scene, chair, next)).toBe(next)
  })
})

describe("placeOnNearestSurface", () => {
  it("近くの机の上に置く", () => {
    expect(placeOnNearestSurface(scene, "books", { x: 1.0, z: 0 })).toEqual({
      x: 0,
      y: 0.72,
      z: 0,
    })
  })
  it("遠ければ床", () => {
    expect(placeOnNearestSurface(scene, "books", { x: 4, z: 0 }).y).toBe(0)
  })
})
