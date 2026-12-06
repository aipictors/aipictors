import { describe, expect, test } from "bun:test"
import {
  filterWorksByRatings,
  toNormalModeRatings,
  toSensitiveModeRatings,
  withoutHiddenRatings,
} from "~/utils/viewer-ratings"

describe("toNormalModeRatings", () => {
  test("未ログインは G と R15", () => {
    expect(
      toNormalModeRatings({ isLoggedIn: false, preferenceRating: null }),
    ).toEqual(["G", "R15"])
  })

  test("R15表示OFF（G）は G のみ", () => {
    expect(
      toNormalModeRatings({ isLoggedIn: true, preferenceRating: "G" }),
    ).toEqual(["G"])
  })

  test("設定を保存していないログインユーザはこれまで通り G と R15", () => {
    expect(
      toNormalModeRatings({ isLoggedIn: true, preferenceRating: null }),
    ).toEqual(["G", "R15"])
  })

  test("R15表示ON・R18切り替え表示中は G と R15", () => {
    for (const preferenceRating of ["R15", "R18", "R18G"] as const) {
      expect(
        toNormalModeRatings({ isLoggedIn: true, preferenceRating }),
      ).toEqual(["G", "R15"])
    }
  })
})

describe("toSensitiveModeRatings", () => {
  test("未ログインは R18 のみ", () => {
    expect(
      toSensitiveModeRatings({ isLoggedIn: false, preferenceRating: null }),
    ).toEqual(["R18"])
  })

  test("未ログインでも本人が有効にしたら R18G を含める", () => {
    expect(
      toSensitiveModeRatings({ isLoggedIn: false, preferenceRating: "R18G" }),
    ).toEqual(["R18", "R18G"])
  })

  test("R18G表示OFFは R18 のみ", () => {
    expect(
      toSensitiveModeRatings({ isLoggedIn: true, preferenceRating: "R18" }),
    ).toEqual(["R18"])
  })

  test("R18G表示ONは R18 と R18G", () => {
    expect(
      toSensitiveModeRatings({ isLoggedIn: true, preferenceRating: "R18G" }),
    ).toEqual(["R18", "R18G"])
  })
})

describe("filterWorksByRatings", () => {
  const works = [
    { id: "1", rating: "G" },
    { id: "2", rating: "R15" },
    { id: "3", rating: null },
  ]

  test("R15表示OFF（G のみ）なら R15 の作品を外す", () => {
    expect(filterWorksByRatings(works, ["G"]).map((w) => w.id)).toEqual([
      "1",
      "3",
    ])
  })

  test("G と R15 ならすべて残す", () => {
    expect(
      filterWorksByRatings(works, ["G", "R15"]).map((w) => w.id),
    ).toEqual(["1", "2", "3"])
  })
})

describe("withoutHiddenRatings", () => {
  const none = { isR15Hidden: false, isR18gHidden: false }

  test("隠していなければそのまま", () => {
    expect(withoutHiddenRatings(["G", "R15"], none)).toEqual(["G", "R15"])
    expect(withoutHiddenRatings(["R18", "R18G"], none)).toEqual(["R18", "R18G"])
  })

  test("R-15 を隠すと G だけ", () => {
    expect(
      withoutHiddenRatings(["G", "R15"], { ...none, isR15Hidden: true }),
    ).toEqual(["G"])
  })

  test("R18G を隠すと R18 だけ", () => {
    expect(
      withoutHiddenRatings(["R18", "R18G"], { ...none, isR18gHidden: true }),
    ).toEqual(["R18"])
  })

  test("設定で出さない区分は増やさない", () => {
    expect(withoutHiddenRatings(["G"], none)).toEqual(["G"])
    expect(withoutHiddenRatings(["R18"], none)).toEqual(["R18"])
  })
})
