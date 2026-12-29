import { describe, expect, test } from "bun:test"
import { shouldRefetchSensitiveWorkAwards } from "~/routes/($lang)._main.rankings._index/components/ranking-sensitive-work-list"

describe("shouldRefetchSensitiveWorkAwards", () => {
  test("ログイン中の通常のランキングは取り直す", () => {
    expect(
      shouldRefetchSensitiveWorkAwards({ isLoading: false, isNotLoggedIn: false }),
    ).toBe(true)
  })

  test("ルーキーランキングは、ログイン中でも通常のランキングで上書きしない", () => {
    expect(
      shouldRefetchSensitiveWorkAwards({
        isLoading: false,
        isNotLoggedIn: false,
        isFixedAwards: true,
      }),
    ).toBe(false)
  })

  test("未ログイン・読み込み中は取り直さない", () => {
    expect(
      shouldRefetchSensitiveWorkAwards({ isLoading: false, isNotLoggedIn: true }),
    ).toBe(false)
    expect(
      shouldRefetchSensitiveWorkAwards({ isLoading: true, isNotLoggedIn: false }),
    ).toBe(false)
  })
})
