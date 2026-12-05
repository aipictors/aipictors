import { describe, expect, test } from "bun:test"
import {
  toIsMutual,
  toMutualFilter,
} from "~/components/user/follow-relation-mutual-filter"

describe("フォロー一覧の相互フォローでの絞り込み", () => {
  test("URL の値を絞り込みに直す", () => {
    expect(toMutualFilter("mutual")).toBe("mutual")
    expect(toMutualFilter("notMutual")).toBe("notMutual")
    expect(toMutualFilter(null)).toBe("all")
    expect(toMutualFilter("other")).toBe("all")
  })

  test("API には相互だけなら true、相互でない人だけなら false を渡す", () => {
    expect(toIsMutual("mutual")).toBe(true)
    expect(toIsMutual("notMutual")).toBe(false)
    expect(toIsMutual("all")).toBeUndefined()
  })
})
