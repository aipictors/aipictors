import { describe, expect, it } from "bun:test"
import { maxSceneLights } from "~/routes/($lang).generation._index/utils/scene-light"
import {
  findGenerationLights,
  findLightSubject,
} from "~/routes/($lang).generation_.studio/utils/studio-generation"
import {
  addLayer,
  countLights,
  createEmptyScene,
  createLightLayer,
  createPersonLayer,
  duplicateLayer,
  removeLayer,
  updateLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"
import { parseStudioScene } from "~/routes/($lang).generation_.studio/utils/studio-storage"

describe("光源レイヤー", () => {
  it("足せるのは上限まで", () => {
    let scene = createEmptyScene()
    for (let i = 0; i < maxSceneLights + 2; i += 1) {
      scene = addLayer(scene, createLightLayer("sun", `光源 ${i}`))
    }
    expect(countLights(scene)).toBe(maxSceneLights)
  })

  it("複製・削除ができ、複製は少し横にずれる", () => {
    let scene = addLayer(createEmptyScene(), createLightLayer("spot", "光源"))
    const id = scene.layers[0].id
    scene = duplicateLayer(scene, id)
    expect(countLights(scene)).toBe(2)
    const [a, b] = scene.layers
    if (a.kind !== "light" || b.kind !== "light") throw new Error("kind")
    expect(Math.abs(a.light.position.x - b.light.position.x)).toBeCloseTo(0.6)
    scene = removeLayer(scene, id)
    expect(countLights(scene)).toBe(1)
  })

  it("生成に使うのは見えていて使用が付いた光源だけ", () => {
    let scene = addLayer(createEmptyScene(), createLightLayer("sun", "a"))
    scene = addLayer(scene, createLightLayer("point", "b"))
    const hiddenId = scene.layers[0].id
    scene = updateLayer(scene, hiddenId, (layer) => ({
      ...layer,
      isVisible: false,
    }))
    expect(findGenerationLights(scene)).toHaveLength(1)
  })

  it("光を当てる中心は人物の位置（いなければ注視点）", () => {
    const empty = createEmptyScene()
    expect(findLightSubject(empty)).toEqual(empty.camera.target)
    const scene = addLayer(
      empty,
      createPersonLayer({ name: "p", position: { x: 2, z: -1 }, height: 1.6 }),
    )
    const subject = findLightSubject(scene)
    expect(subject.x).toBeCloseTo(2)
    expect(subject.z).toBeCloseTo(-1)
    expect(subject.y).toBeCloseTo(0.88)
  })

  it("保存・読み込みでも光源が残る", () => {
    const scene = addLayer(createEmptyScene(), createLightLayer("sun", "光源"))
    const parsed = parseStudioScene(JSON.parse(JSON.stringify(scene)))
    expect(parsed).not.toBeNull()
    expect(parsed?.layers[0].kind).toBe("light")
  })
})
