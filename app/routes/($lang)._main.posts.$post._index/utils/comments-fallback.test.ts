import { describe, expect, test } from "bun:test"
import {
  nextCommentsRetryDelay,
  pickShownComments,
} from "~/routes/($lang)._main.posts.$post._index/utils/comments-fallback"

describe("pickShownComments", () => {
  test("今の結果があればそれを出す", () => {
    expect(
      pickShownComments({
        post: "1",
        current: ["b"],
        lastGood: { post: "1", comments: ["a"] },
      }),
    ).toEqual(["b"])
  })

  test("取り直しに失敗した（結果が無い）ときは、同じ作品で前に読めたコメントを残す", () => {
    expect(
      pickShownComments({
        post: "1",
        current: undefined,
        lastGood: { post: "1", comments: ["a"] },
      }),
    ).toEqual(["a"])
  })

  test("別の作品のコメントは出さない", () => {
    expect(
      pickShownComments({
        post: "2",
        current: undefined,
        lastGood: { post: "1", comments: ["a"] },
      }),
    ).toBeNull()
  })

  test("0 件の結果はそのまま 0 件", () => {
    expect(
      pickShownComments({
        post: "1",
        current: [],
        lastGood: { post: "1", comments: ["a"] },
      }),
    ).toEqual([])
  })
})

test("取り直しはだんだん間を空け、3 回で止める", () => {
  expect(nextCommentsRetryDelay(0)).toBe(5_000)
  expect(nextCommentsRetryDelay(1)).toBe(15_000)
  expect(nextCommentsRetryDelay(2)).toBe(45_000)
  expect(nextCommentsRetryDelay(3)).toBeNull()
})
