import { describe, expect, test } from "bun:test"
import {
  addLayer,
  createBackgroundLayer,
  createDrawingLayer,
  createEmptyScene,
  createObjectLayer,
  createPersonLayer,
  duplicateLayer,
  maxStudioPeople,
  moveLayer,
  removeLayer,
  snapTransform,
  toFocalLength,
  toFov,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

const sceneWith = () => {
  let scene = createEmptyScene()
  scene = addLayer(scene, createBackgroundLayer({ name: "背景" }))
  scene = addLayer(
    scene,
    createObjectLayer({ name: "椅子", objectId: "chair" }),
  )
  scene = addLayer(scene, createPersonLayer({ name: "人物" }))
  return scene
}

describe("レイヤー", () => {
  test("足したレイヤーは選んでいるレイヤーの上に入り、選ばれる", () => {
    const scene = sceneWith()
    expect(scene.layers.map((layer) => layer.kind)).toEqual([
      "person",
      "object",
      "background",
    ])
    expect(scene.selectedId).toBe(scene.layers[0].id)
  })

  test("背景はいつもいちばん下に 1 枚だけ", () => {
    let scene = sceneWith()
    scene = addLayer(scene, createBackgroundLayer({ name: "背景2" }))
    const backgrounds = scene.layers.filter(
      (layer) => layer.kind === "background",
    )
    expect(backgrounds.length).toBe(1)
    expect(scene.layers[scene.layers.length - 1].name).toBe("背景2")
  })

  test("人物は上限まで", () => {
    let scene = createEmptyScene()
    for (let i = 0; i < maxStudioPeople + 2; i += 1) {
      scene = addLayer(scene, createPersonLayer({ name: `人物${i}` }))
    }
    expect(scene.layers.length).toBe(maxStudioPeople)
  })

  test("並べ替えても背景の下には行かない", () => {
    const scene = sceneWith()
    const person = scene.layers[0]
    const moved = moveLayer(scene, person.id, 10)
    expect(moved.layers.map((layer) => layer.kind)).toEqual([
      "object",
      "person",
      "background",
    ])
    // 背景は動かせない
    const background = scene.layers[2]
    expect(moveLayer(scene, background.id, 0)).toBe(scene)
  })

  test("削除すると隣のレイヤーを選ぶ", () => {
    const scene = sceneWith()
    const removed = removeLayer(scene, scene.layers[0].id)
    expect(removed.layers.length).toBe(2)
    expect(removed.selectedId).toBe(removed.layers[0].id)
  })

  test("複製は横にずらして、名前に 2 を付ける", () => {
    const scene = sceneWith()
    const object = scene.layers[1]
    const next = duplicateLayer({ ...scene, selectedId: object.id }, object.id)
    const copy = next.layers.find((layer) => layer.name === "椅子 2")
    expect(copy?.kind).toBe("object")
    if (copy?.kind === "object" && object.kind === "object") {
      expect(copy.transform.position.x).toBeCloseTo(
        object.transform.position.x + 0.6,
      )
      expect(copy.id).not.toBe(object.id)
    }
  })

  test("描画レイヤーは最初は生成に使わない", () => {
    const layer = createDrawingLayer({ name: "描画", camera: null })
    expect(layer.isUsedForGeneration).toBe(false)
    expect(layer.isRough).toBe(false)
  })
})

describe("スナップ", () => {
  test("スナップが付いているときだけ、位置と角度を刻みに合わせる", () => {
    const transform = {
      position: { x: 0.37, y: 0.5, z: -0.12 },
      rotation: { x: 0, y: 22, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    }
    const grid = {
      isVisible: true,
      isSnap: true,
      moveStep: 0.25,
      angleStep: 15,
    }
    expect(snapTransform(transform, grid)).toEqual({
      position: { x: 0.25, y: 0.5, z: -0 },
      rotation: { x: 0, y: 15, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    })
    expect(snapTransform(transform, { ...grid, isSnap: false })).toBe(transform)
  })
})

describe("焦点距離と画角", () => {
  test("50mm は縦の画角 約 27 度", () => {
    expect(toFov(50)).toBeCloseTo(26.99, 1)
    expect(toFocalLength(toFov(50))).toBe(50)
    expect(toFocalLength(toFov(24))).toBe(24)
    expect(toFocalLength(toFov(135))).toBe(135)
  })
})
