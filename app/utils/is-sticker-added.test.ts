import { expect, test } from "bun:test"
import { isStickerAdded } from "~/utils/is-sticker-added"

test("追加したスタンプのページでは追加済みになる", () => {
  expect(isStickerAdded("s1", "s1")).toBe(true)
})

test("同じ作者の別のスタンプへ移ったら追加済みにしない（ボタンが押せなくなっていた）", () => {
  expect(isStickerAdded("s1", "s2")).toBe(false)
})

test("まだ何も追加していなければ追加済みにしない", () => {
  expect(isStickerAdded(null, "s1")).toBe(false)
})
