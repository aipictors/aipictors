import { describe, expect, test } from "bun:test"
import { applyFavoriteToggle } from "~/components/user-models/use-user-models"
import type { UserModel } from "~/lib/user-models/types"

const model = (id: string) => ({ id }) as UserModel

describe("applyFavoriteToggle", () => {
  test("入れると先頭に足し、2 回入れても 1 件", () => {
    const first = applyFavoriteToggle(undefined, model("a"), true)
    expect(first.ids).toEqual(["a"])
    const second = applyFavoriteToggle(first, model("b"), true)
    expect(second.ids).toEqual(["b", "a"])
    expect(applyFavoriteToggle(second, model("a"), true).ids).toEqual([
      "a",
      "b",
    ])
  })

  test("外すとその 1 件だけ消える。入っていなくても失敗しない", () => {
    const current = applyFavoriteToggle(
      applyFavoriteToggle(undefined, model("a"), true),
      model("b"),
      true,
    )
    expect(applyFavoriteToggle(current, model("a"), false).ids).toEqual(["b"])
    expect(applyFavoriteToggle(current, model("z"), false).ids).toEqual([
      "b",
      "a",
    ])
  })
})
