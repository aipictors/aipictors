import { expect, test } from "bun:test"
import { isStickerListLoadFailed } from "~/routes/($lang)._main.posts.$post._index/utils/sticker-list-load-state"

const base = {
  hasError: false,
  isLoaded: true,
  hasViewer: true,
  stickerCount: 10,
  totalCount: 10,
}

test("通信エラー・viewer が返らないときは読めなかったことにする", () => {
  expect(isStickerListLoadFailed({ ...base, hasError: true })).toBe(true)
  expect(isStickerListLoadFailed({ ...base, hasViewer: false })).toBe(true)
})

test("保存数はあるのに一覧が空なら読めなかったことにする", () => {
  expect(isStickerListLoadFailed({ ...base, stickerCount: 0 })).toBe(true)
})

test("スタンプが本当に無い人・読み込み中は読めなかったことにしない", () => {
  expect(
    isStickerListLoadFailed({ ...base, stickerCount: 0, totalCount: 0 }),
  ).toBe(false)
  expect(
    isStickerListLoadFailed({ ...base, stickerCount: 0, totalCount: null }),
  ).toBe(false)
  expect(isStickerListLoadFailed({ ...base, isLoaded: false })).toBe(false)
  expect(isStickerListLoadFailed(base)).toBe(false)
})
