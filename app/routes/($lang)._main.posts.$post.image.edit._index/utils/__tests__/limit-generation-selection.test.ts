import { describe, expect, test } from "bun:test"
import { limitGenerationSelection } from "~/routes/($lang)._main.posts.$post.image.edit._index/utils/limit-generation-selection"

describe("limitGenerationSelection", () => {
  test("枠に収まるときはそのまま", () => {
    const r = limitGenerationSelection({
      currentCount: 2,
      maxCount: 10,
      urls: ["a", "b"],
      ids: ["1", "2"],
      nanoids: ["n1", "n2"],
    })
    expect(r.urls).toEqual(["a", "b"])
    expect(r.isTruncated).toBe(false)
  })

  test("上限を超える分は選んだ順に切り捨てる", () => {
    const r = limitGenerationSelection({
      currentCount: 9,
      maxCount: 10,
      urls: ["a", "b", "c"],
      ids: ["1", "2", "3"],
      nanoids: ["n1", "n2", "n3"],
    })
    expect(r.urls).toEqual(["a"])
    expect(r.ids).toEqual(["1"])
    expect(r.nanoids).toEqual(["n1"])
    expect(r.isTruncated).toBe(true)
  })

  test("すでに上限のときは何も足さない", () => {
    const r = limitGenerationSelection({
      currentCount: 10,
      maxCount: 10,
      urls: ["a"],
      ids: ["1"],
      nanoids: ["n1"],
    })
    expect(r.urls).toEqual([])
    expect(r.isTruncated).toBe(true)
  })
})
