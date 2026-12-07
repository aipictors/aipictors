import { describe, expect, test } from "bun:test"
import { workCommentJumpLabelKind } from "~/routes/($lang)._main.posts.$post._index/components/work-comment-jump-button"

describe("workCommentJumpLabelKind", () => {
  test("件数がまだ分からないときは「コメント」だけ", () => {
    expect(workCommentJumpLabelKind(null)).toBe("loading")
  })
  test("コメントが無い作品は「コメントを書く」", () => {
    expect(workCommentJumpLabelKind(0)).toBe("write")
  })
  test("コメントがある作品は件数つき", () => {
    expect(workCommentJumpLabelKind(3)).toBe("view")
  })
})
