import { expect, test } from "bun:test"
import { shouldCheckAlbumLimit } from "~/routes/($lang)._main.new.image/utils/should-check-album-limit"

test("シリーズを選んだときだけ、もともと入っているシリーズは除いて確かめる", () => {
  expect(shouldCheckAlbumLimit("1", null)).toBe(true)
  expect(shouldCheckAlbumLimit("1", "2")).toBe(true)
  expect(shouldCheckAlbumLimit("1", "1")).toBe(false)
  expect(shouldCheckAlbumLimit(null, null)).toBe(false)
  expect(shouldCheckAlbumLimit("", null)).toBe(false)
})
