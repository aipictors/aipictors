import { describe, expect, test } from "bun:test"
import {
  pickInitialSidebarState,
  SIDEBAR_STATE_INLINE_SCRIPT,
} from "./sidebar-state"

const runInlineScript = (
  width: number,
  saved: string | null,
): string | null => {
  const dataset: Record<string, string> = {}
  const fn = new Function(
    "innerWidth",
    "localStorage",
    "document",
    SIDEBAR_STATE_INLINE_SCRIPT,
  )
  fn(width, { getItem: () => saved }, { documentElement: { dataset } })
  return dataset.aipSidebar ?? null
}

describe("PC のサイドバーの最初の状態", () => {
  test("1024px 以上は前回の状態、なければ展開", () => {
    expect(pickInitialSidebarState(1440, "collapsed")).toBe("collapsed")
    expect(pickInitialSidebarState(1440, "minimal")).toBe("minimal")
    expect(pickInitialSidebarState(1440, null)).toBe("expanded")
    expect(pickInitialSidebarState(1440, "broken")).toBe("expanded")
  })

  test("768〜1023px は省略、それより狭いと決めない", () => {
    expect(pickInitialSidebarState(900, "expanded")).toBe("collapsed")
    expect(pickInitialSidebarState(390, "collapsed")).toBeNull()
  })

  test("head のスクリプトも同じ判定で、展開のときは印を付けない", () => {
    for (const [width, saved] of [
      [1440, "collapsed"],
      [1440, "minimal"],
      [1440, "expanded"],
      [1440, null],
      [900, null],
      [390, "collapsed"],
    ] as const) {
      const expected = pickInitialSidebarState(width, saved)
      expect(runInlineScript(width, saved)).toBe(
        expected === "expanded" ? null : expected,
      )
    }
  })
})
