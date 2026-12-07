import { describe, expect, test } from "bun:test"
import {
  isBelowMinRating,
  isSensitiveUserModelRating,
} from "~/lib/user-models/constants"

describe("isBelowMinRating", () => {
  test("下限が無ければどの区分も選べる", () => {
    expect(isBelowMinRating("G", null)).toBe(false)
    expect(isBelowMinRating("G", undefined)).toBe(false)
  })

  test("下限より緩い区分だけ選べない", () => {
    expect(isBelowMinRating("G", "R18")).toBe(true)
    expect(isBelowMinRating("R15", "R18")).toBe(true)
    expect(isBelowMinRating("R18", "R18")).toBe(false)
    expect(isBelowMinRating("R18G", "R18")).toBe(false)
    expect(isBelowMinRating("G", "R15")).toBe(true)
    expect(isBelowMinRating("G", "G")).toBe(false)
  })
})

describe("isSensitiveUserModelRating", () => {
  test("R-18 と R-18G のモデルはサムネイルをぼかす対象", () => {
    expect(isSensitiveUserModelRating("R18")).toBe(true)
    expect(isSensitiveUserModelRating("R18G")).toBe(true)
    expect(isSensitiveUserModelRating("R15")).toBe(false)
    expect(isSensitiveUserModelRating("G")).toBe(false)
  })
})
