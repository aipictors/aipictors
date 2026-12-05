import { describe, expect, test } from "bun:test"
import {
  buildReplyTree,
  countReplyTree,
} from "~/routes/($lang)._main.posts.$post._index/utils/comment-reply-tree"

const r = (id: string, createdAt: number, replyToCommentId?: string | null) => ({
  id,
  createdAt,
  replyToCommentId,
})

describe("buildReplyTree", () => {
  test("返信への返信は返した先の下に、古い順に並べる", () => {
    const tree = buildReplyTree([
      r("4", 40, "2"),
      r("3", 30),
      r("2", 20),
      r("5", 50, "4"),
    ])
    expect(tree.map((n) => n.reply.id)).toEqual(["2", "3"])
    expect(tree[0].children.map((n) => n.reply.id)).toEqual(["4"])
    expect(tree[0].children[0].children.map((n) => n.reply.id)).toEqual(["5"])
    expect(tree[0].descendantCount).toBe(2)
    expect(countReplyTree(tree)).toBe(4)
  })

  test("返した先が一覧にない（消された・非表示）ときや、おかしな参照は最初のコメントの下に置く", () => {
    const tree = buildReplyTree([
      r("2", 20, "999"),
      r("3", 30, "3"),
      r("4", 10, "5"),
      r("5", 50),
    ])
    expect(tree.map((n) => n.reply.id)).toEqual(["4", "2", "3", "5"])
  })

  test("同じ返信が二重に来ても 1 つにする", () => {
    const tree = buildReplyTree([r("2", 20), r("2", 20), r("3", 30, "2")])
    expect(countReplyTree(tree)).toBe(2)
  })
})
