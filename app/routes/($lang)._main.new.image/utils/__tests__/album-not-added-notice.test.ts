import { describe, expect, test } from "bun:test"
import { isAlbumNotAdded } from "~/routes/($lang)._main.new.image/utils/album-not-added-notice"

describe("isAlbumNotAdded", () => {
  test("シリーズを選んだのに入らなかったときだけ知らせる", () => {
    expect(isAlbumNotAdded("10", null)).toBe(true)
    expect(isAlbumNotAdded("10", { id: "10" })).toBe(false)
    expect(isAlbumNotAdded(null, null)).toBe(false)
    expect(isAlbumNotAdded("", null)).toBe(false)
    expect(isAlbumNotAdded("10", undefined)).toBe(false)
  })
})
