import { describe, expect, test } from "bun:test"
import { toStableViewerValue } from "~/routes/($lang).generation._index/components/stable-viewer-value"

describe("toStableViewerValue", () => {
  const premium = { type: "PREMIUM" }

  test("viewer が返っていれば最新の値", () => {
    expect(
      toStableViewerValue({
        latest: premium,
        isViewerPresent: true,
        previous: null,
      }),
    ).toBe(premium)
  })

  test("viewer が一時的に欠けたら前のプランのまま（無料に戻さない）", () => {
    expect(
      toStableViewerValue({
        latest: undefined,
        isViewerPresent: false,
        previous: premium,
      }),
    ).toBe(premium)
  })

  test("viewer が返っていてプランが null なら null（本当に無料・解約後）", () => {
    expect(
      toStableViewerValue({
        latest: null,
        isViewerPresent: true,
        previous: premium,
      }),
    ).toBeNull()
  })
})
