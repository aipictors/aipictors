import { describe, expect, test } from "bun:test"
import { getPlanSpec } from "~/routes/($lang)._main.plus._index/utils/plan-specs"

describe("ターボモード（高速生成・順番優先）", () => {
  test("有料プランはライトも含めてすべて使え、無料は使えない", () => {
    expect(getPlanSpec("FREE").fastMode).toBe(false)
    expect(getPlanSpec("LITE").fastMode).toBe(true)
    expect(getPlanSpec("STANDARD").fastMode).toBe(true)
    expect(getPlanSpec("PREMIUM").fastMode).toBe(true)
  })

  test("生成の順番は有料すべて最優先（pass.priority = 1）", () => {
    expect(getPlanSpec("LITE").queueOrder).toBe("first")
    expect(getPlanSpec("FREE").queueOrder).toBe("normal")
  })
})
