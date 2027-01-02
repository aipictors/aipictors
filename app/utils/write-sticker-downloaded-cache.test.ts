import { expect, test } from "bun:test"
import { InMemoryCache } from "@apollo/client/index"
import { parse } from "graphql"
import { writeStickerDownloadedCache } from "~/utils/write-sticker-downloaded-cache"

// スタンプの詳細ページの問い合わせと同じ形（id が無いと書き戻しが届かない）
const query = parse(
  "query Sticker($id: ID!) { sticker(id: $id) { __typename id isDownloaded } }",
)

const setup = () => {
  const cache = new InMemoryCache()
  for (const id of ["1", "2"]) {
    cache.writeQuery({
      query,
      variables: { id },
      data: { sticker: { __typename: "StickerNode", id, isDownloaded: false } },
    })
  }
  const isDownloaded = (id: string) =>
    cache.readQuery<{ sticker: { isDownloaded: boolean } }>({
      query,
      variables: { id },
    })?.sticker.isDownloaded
  return { cache, isDownloaded }
}

test("追加したスタンプだけが追加済みになり、続けて別のスタンプを追加しても残る", () => {
  const { cache, isDownloaded } = setup()
  writeStickerDownloadedCache(cache, "1", true)
  expect(isDownloaded("1")).toBe(true)
  expect(isDownloaded("2")).toBe(false)
  writeStickerDownloadedCache(cache, "2", true)
  expect(isDownloaded("1")).toBe(true)
  expect(isDownloaded("2")).toBe(true)
})

test("マイスタンプから外したら、また追加できる", () => {
  const { cache, isDownloaded } = setup()
  writeStickerDownloadedCache(cache, "1", true)
  writeStickerDownloadedCache(cache, "1", false)
  expect(isDownloaded("1")).toBe(false)
})
