import { describe, expect, test } from "bun:test"
import { planProtectAction } from "~/routes/($lang).generation._index/utils/plan-protect-action"

describe("planProtectAction（まとめて保護）", () => {
  test("まだ保護していないものがあれば保護する（保護済みは送らない）", () => {
    expect(
      planProtectAction({
        selectedIds: ["a", "b", "c"],
        protectedIds: ["b"],
        protectedCount: 1,
        maxCount: 56,
      }),
    ).toEqual({ mode: "protect", targetIds: ["a", "c"], skippedCount: 0 })
  })

  test("全部保護済みなら保護を外す", () => {
    expect(
      planProtectAction({
        selectedIds: ["a", "b"],
        protectedIds: ["a", "b", "x"],
        protectedCount: 3,
        maxCount: 56,
      }),
    ).toEqual({ mode: "unprotect", targetIds: ["a", "b"], skippedCount: 0 })
  })

  test("上限を超える分は保護しない", () => {
    expect(
      planProtectAction({
        selectedIds: ["a", "b", "c", "d"],
        protectedIds: [],
        protectedCount: 54,
        maxCount: 56,
      }),
    ).toEqual({ mode: "protect", targetIds: ["a", "b"], skippedCount: 2 })
  })

  test("上限に達していれば何も保護しない", () => {
    const plan = planProtectAction({
      selectedIds: ["a"],
      protectedIds: [],
      protectedCount: 56,
      maxCount: 56,
    })
    expect(plan.targetIds).toEqual([])
    expect(plan.skippedCount).toBe(1)
  })

  test("何も選んでいないときは保護する（対象なし）", () => {
    expect(
      planProtectAction({
        selectedIds: [],
        protectedIds: ["a"],
        protectedCount: 1,
        maxCount: 56,
      }).targetIds,
    ).toEqual([])
  })
})
