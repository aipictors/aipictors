import { describe, expect, test } from "bun:test"
import { sortWorkComments } from "~/routes/($lang)._main.posts.$post._index/utils/sort-work-comments"

const c = (
  id: string,
  createdAt: number,
  likesCount: number,
  userId: string,
  responses = 0,
) => ({
  id,
  createdAt,
  likesCount,
  user: { id: userId },
  responses: Array.from({ length: responses }),
})

const comments = [
  c("a", 300, 1, "u1"),
  c("b", 200, 5, "me"),
  c("c", 100, 5, "u2", 2),
  c("d", 400, 0, "me"),
]

const ids = (list: { id: string }[]) => list.map((item) => item.id)

describe("sortWorkComments", () => {
  test("標準は届いた順のまま、自分のコメントを上に寄せる", () => {
    expect(ids(sortWorkComments(comments, "DEFAULT", "me"))).toEqual([
      "b",
      "d",
      "a",
      "c",
    ])
  })

  test("未ログインの標準は届いた順のまま", () => {
    expect(ids(sortWorkComments(comments, "DEFAULT", null))).toEqual([
      "a",
      "b",
      "c",
      "d",
    ])
  })

  test("新しい順・古い順は自分のコメントも日時どおり", () => {
    expect(ids(sortWorkComments(comments, "NEWEST", "me"))).toEqual([
      "d",
      "a",
      "b",
      "c",
    ])
    expect(ids(sortWorkComments(comments, "OLDEST", "me"))).toEqual([
      "c",
      "b",
      "a",
      "d",
    ])
  })

  test("人気順はいいね、同じなら返信の多い順", () => {
    expect(ids(sortWorkComments(comments, "POPULAR", "me"))).toEqual([
      "c",
      "b",
      "a",
      "d",
    ])
  })

  test("元の配列は並べ替えない", () => {
    sortWorkComments(comments, "NEWEST", "me")
    expect(ids(comments)).toEqual(["a", "b", "c", "d"])
  })
})
