import { describe, expect, test } from "bun:test"
import {
  parseAlbumsIndexParams,
  toAlbumsWhere,
} from "~/components/album/albums-index-params"

describe("parseAlbumsIndexParams", () => {
  test("指定がなければ更新順・種類とタグなし", () => {
    expect(parseAlbumsIndexParams(new URLSearchParams())).toEqual({
      page: 0,
      search: null,
      orderBy: "DATE_UPDATED",
      type: null,
      tag: null,
      followingOnly: false,
      favoritesOnly: false,
    })
  })

  test("小説・人気順・タグを読み、知らない値は既定に戻す", () => {
    const params = parseAlbumsIndexParams(
      new URLSearchParams(
        "type=novel&orderBy=LIKES_COUNT&tag=%20百合%20&page=2",
      ),
    )
    expect(params.type).toBe("novel")
    expect(params.orderBy).toBe("LIKES_COUNT")
    expect(params.tag).toBe("百合")
    expect(params.page).toBe(2)
    const unknown = parseAlbumsIndexParams(
      new URLSearchParams("type=video&orderBy=NAME&page=-1"),
    )
    expect(unknown.type).toBeNull()
    expect(unknown.orderBy).toBe("DATE_UPDATED")
    expect(unknown.page).toBe(0)
  })
})

describe("toAlbumsWhere", () => {
  test("種類とタグを API の条件にする", () => {
    expect(
      toAlbumsWhere(
        { search: null, orderBy: "LIKES_COUNT", type: "column", tag: "百合" },
        ["R18"],
      ),
    ).toEqual({
      ratings: ["R18"],
      workType: "COLUMN",
      tagNames: ["百合"],
      orderBy: "LIKES_COUNT",
      sort: "DESC",
      needsThumbnailImage: true,
      needInspected: false,
    })
  })
})
