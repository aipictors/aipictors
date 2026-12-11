import { expect, test } from "bun:test"
import {
  isTapRightAfterScroll,
  SCROLL_TAP_GUARD_MS,
} from "~/routes/($lang).generation._index/hooks/use-scroll-tap-guard"

test("スクロールした直後のタップは無視し、少したてば押せる", () => {
  expect(isTapRightAfterScroll(1000, 1000 + 100)).toBe(true)
  expect(isTapRightAfterScroll(1000, 1000 + SCROLL_TAP_GUARD_MS)).toBe(false)
  expect(isTapRightAfterScroll(0, 1_800_000_000_000)).toBe(false)
})
