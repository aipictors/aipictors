import { describe, expect, test } from "bun:test"
import {
  CONTINUE_BANNER_INLINE_SCRIPT,
  CONTINUE_BANNER_LIKELY_AFTER_MS,
  isContinueBannerLikely,
  toResumePage,
} from "~/utils/sensitive-new-works-progress"

describe("toResumePage", () => {
  test("新着がなければ前回のページのまま", () => {
    expect(toResumePage(3, 0, 32)).toBe(3)
  })

  test("1 ページ分に満たない新着ではずらさない", () => {
    expect(toResumePage(3, 31, 32)).toBe(3)
  })

  test("増えたページの分だけ後ろにずらす", () => {
    expect(toResumePage(3, 32, 32)).toBe(4)
    expect(toResumePage(0, 100, 32)).toBe(3)
  })
})

const runInlineScript = (saved: string | null): boolean => {
  const dataset: Record<string, string> = {}
  const fn = new Function(
    "localStorage",
    "document",
    CONTINUE_BANNER_INLINE_SCRIPT,
  )
  fn({ getItem: () => saved }, { documentElement: { dataset } })
  return dataset.aipRContinue === "1"
}

describe("「前回の続きから」の帯の場所を先に取るか", () => {
  const now = Date.now()
  const old = now - CONTINUE_BANNER_LIKELY_AFTER_MS - 60_000

  test("続きのページがある・しばらく前に見た人だけ取る", () => {
    expect(isContinueBannerLikely({ page: 2, at: now }, now)).toBe(true)
    expect(isContinueBannerLikely({ page: 0, at: old }, now)).toBe(true)
    expect(isContinueBannerLikely({ page: 0, at: now - 60_000 }, now)).toBe(
      false,
    )
    expect(isContinueBannerLikely(null, now)).toBe(false)
  })

  test("head のスクリプトも同じ判定", () => {
    for (const progress of [
      { page: 2, at: now },
      { page: 0, at: old },
      { page: 0, at: now - 60_000 },
    ]) {
      expect(runInlineScript(JSON.stringify(progress))).toBe(
        isContinueBannerLikely(progress, Date.now()),
      )
    }
    expect(runInlineScript(null)).toBe(false)
    expect(runInlineScript("broken")).toBe(false)
    expect(runInlineScript(JSON.stringify({ page: -1, at: old }))).toBe(false)
  })
})
