import { describe, expect, it } from "bun:test"
import {
  findStudioObject,
  studioObjects,
  studioReferenceBoardId,
} from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import {
  toBoardAspect,
  toBoardSize,
} from "~/routes/($lang).generation_.studio/utils/studio-reference-board"
import { createObjectLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"
import { isDepthLayer } from "~/routes/($lang).generation_.studio/utils/studio-generation"

describe("参考画像の板", () => {
  it("大きい画像は長辺 1280 に縮め、小さい画像は拡大しない", () => {
    expect(toBoardSize(4000, 2000)).toEqual({ width: 1280, height: 640 })
    expect(toBoardSize(500, 300)).toEqual({ width: 500, height: 300 })
    expect(toBoardAspect(2000, 1000)).toBe(2)
    expect(toBoardAspect(1, 100)).toBe(0.1)
  })

  it("素材の一覧（AIで構図の素材）には入れず、id では引ける", () => {
    expect(studioObjects.some((item) => item.id === studioReferenceBoardId)).toBe(false)
    expect(findStudioObject(studioReferenceBoardId)?.procedural).toBe("board")
  })

  it("初めは奥行き（制御画像）に入らない", () => {
    const layer = createObjectLayer({
      name: "板",
      objectId: studioReferenceBoardId,
      board: { imageId: null, aspect: 1, isInControl: false },
    })
    expect(isDepthLayer(layer)).toBe(false)
    expect(layer.board?.isInControl).toBe(false)
  })

  it("動物のポーズが 6 つ（猫・犬 × 立つ・座る・伏せる）ある", () => {
    const animals = studioObjects.filter((item) => item.category === "animals")
    expect(animals.map((item) => item.id).sort()).toEqual([
      "cat-lie",
      "cat-sit",
      "cat-stand",
      "dog-lie",
      "dog-sit",
      "dog-stand",
    ])
  })
})
