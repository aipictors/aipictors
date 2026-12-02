import { expect, test } from "bun:test"
import { normalizeMyUserModelsResult } from "~/lib/user-models/client"
import { monthlyLimitOf, monthlyUsedOf } from "~/lib/user-models/types"

test("/mine の今月の枠（サイズ・リセット日）を残す", () => {
  const result = normalizeMyUserModelsResult({
    models: [],
    limit: null,
    limitBytes: 30 * 1024 ** 3,
    usedBytesThisMonth: 2 * 1024 ** 3,
    remainingBytes: 28 * 1024 ** 3,
    used: 3,
    usedThisMonth: 1,
    resetsAt: 1798729200,
    canDelete: false,
    planType: "LITE",
  })
  expect(monthlyLimitOf(result)).toBe(30 * 1024 ** 3)
  expect(monthlyUsedOf(result)).toBe(2 * 1024 ** 3)
  expect(result.remainingBytes).toBe(28 * 1024 ** 3)
  expect(result.resetsAt).toBe(1798729200)
  expect(result.usedThisMonth).toBe(1)
  expect(result.planType).toBe("LITE")
})

test("古い API で枠が無いときは未設定のまま", () => {
  const result = normalizeMyUserModelsResult({
    models: [],
    limit: 5,
    used: 2,
    planType: null,
  })
  expect(result.limitBytes).toBeUndefined()
  expect(result.resetsAt).toBeUndefined()
  expect(monthlyLimitOf(result)).toBe(0)
  expect(result.limit).toBe(5)
})
