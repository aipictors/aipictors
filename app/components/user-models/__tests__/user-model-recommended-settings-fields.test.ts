import { describe, expect, test } from "bun:test"
import { toNumberOrNull } from "~/components/user-models/user-model-recommended-settings-fields"

describe("toNumberOrNull", () => {
  test("空欄は指定しない", () => {
    expect(toNumberOrNull("  ", 1, 15, true)).toBeNull()
  })

  test("CFG は 0.1 刻みで残す", () => {
    expect(toNumberOrNull("4.3", 1, 15, true)).toBe(4.3)
    expect(toNumberOrNull("7.25", 1, 15, true)).toBe(7.3)
  })

  test("範囲に収める", () => {
    expect(toNumberOrNull("0.5", 1, 15, true)).toBe(1)
    expect(toNumberOrNull("99", 1, 15, true)).toBe(15)
  })

  test("Steps などは整数に丸める", () => {
    expect(toNumberOrNull("20.6", 4, 50)).toBe(21)
  })
})
