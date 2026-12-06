import { describe, expect, test } from "bun:test"
import { isSameRatings, withoutHiddenRatings } from "~/utils/viewer-ratings"

describe("isSameRatings", () => {
  test("順番が違っても同じ組み合わせなら同じ", () => {
    expect(isSameRatings(["R15", "G"], ["G", "R15"])).toBe(true)
  })

  test("R-15 を隠したら別の組み合わせ", () => {
    expect(isSameRatings(["G"], ["G", "R15"])).toBe(false)
    expect(isSameRatings(["R18", "R18G"], ["R18"])).toBe(false)
  })
})

describe("withoutHiddenRatings", () => {
  test("ボタンで隠した区分だけ外す", () => {
    expect(
      withoutHiddenRatings(["G", "R15"], {
        isR15Hidden: true,
        isR18gHidden: false,
      }),
    ).toEqual(["G"])
    expect(
      withoutHiddenRatings(["R18", "R18G"], {
        isR15Hidden: false,
        isR18gHidden: true,
      }),
    ).toEqual(["R18"])
  })
})
