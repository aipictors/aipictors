import { describe, expect, test } from "bun:test"
import {
  findScene3dRegionsJson,
  setScene3dRegions,
} from "~/routes/($lang).generation._index/utils/scene-3d-regions"

describe("findScene3dRegionsJson", () => {
  const regions = [
    { x0: 0, y0: 0, x1: 0.5, y1: 1, prompt: "1girl, hatsune miku" },
    { x0: 0.5, y0: 0, x1: 1, y1: 1, prompt: "1girl, kagamine rin" },
  ]

  test("今のプロンプトにある人の範囲だけ送る（2 人以上のとき）", () => {
    setScene3dRegions(regions)
    const prompt = "masterpiece, 2girls, BREAK 1girl, hatsune miku, BREAK 1girl, kagamine rin"
    expect(JSON.parse(findScene3dRegionsJson(prompt) ?? "null")).toEqual(regions)
    // キャラを消したプロンプトでは送らない
    expect(findScene3dRegionsJson("masterpiece, 1girl, hatsune miku")).toBeNull()
    setScene3dRegions([])
    expect(findScene3dRegionsJson(prompt)).toBeNull()
  })
})
