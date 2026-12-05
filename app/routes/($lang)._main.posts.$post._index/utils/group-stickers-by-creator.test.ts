import { describe, expect, test } from "bun:test"
import { groupStickersByCreator } from "~/routes/($lang)._main.posts.$post._index/utils/group-stickers-by-creator"

const sticker = (id: string, userId: string, name: string) => ({
  id,
  user: { id: userId, name },
})

describe("groupStickersByCreator", () => {
  test("続いている作成者ごとに分けて作成者名を付ける", () => {
    const groups = groupStickersByCreator([
      sticker("1", "10", "A"),
      sticker("2", "10", "A"),
      sticker("3", "20", "B"),
    ])
    expect(
      groups.map((group) => [
        group.creatorName,
        group.stickers.map((s) => s.id),
      ]),
    ).toEqual([
      ["A", ["1", "2"]],
      ["B", ["3"]],
    ])
  })

  test("前のページから続く作成者は見出しを出さない", () => {
    const groups = groupStickersByCreator(
      [sticker("3", "10", "A"), sticker("4", "20", "B")],
      "10",
    )
    expect(groups.map((group) => group.creatorName)).toEqual([null, "B"])
    expect(groups[0].stickers.map((s) => s.id)).toEqual(["3"])
  })

  test("空なら空", () => {
    expect(groupStickersByCreator([])).toEqual([])
  })
})
