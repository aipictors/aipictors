import { describe, expect, test } from "bun:test"
import {
  buildDeadClickExtra,
  deadClickSelector,
  isDeadClickSampledSession,
} from "~/utils/dead-click"

type FakeElement = {
  tagName: string
  className: string
  parentElement: FakeElement | null
  closest: (selector: string) => FakeElement | null
  getAttribute: (name: string) => string | null
}

const fake = (
  tagName: string,
  className: string,
  parentElement: FakeElement | null = null,
  svgRoot: FakeElement | null = null,
): FakeElement => ({
  tagName,
  className,
  parentElement,
  closest: (selector) => (selector === "svg" ? svgRoot : null),
  getAttribute: () => className,
})

describe("deadClickSelector", () => {
  test("タグとクラス 3 つまで、任意値・状態つきのクラスは落とす、親 1 段", () => {
    const parent = fake("DIV", "relative flex h-[64vh] md:h-[72vh] w-full")
    const img = fake(
      "IMG",
      "max-h-[92vh] max-w-[92vw] object-contain cursor-zoom-in extra",
      parent,
    )
    expect(deadClickSelector(img as unknown as Element)).toBe(
      "div.relative.flex.w-full>img.object-contain.cursor-zoom-in.extra",
    )
  })

  test("svg の中の path は svg を押したことにする", () => {
    const button = fake("BUTTON", "")
    const svg = fake("svg", "lucide lucide-image", button)
    const path = fake("path", "", svg, svg)
    expect(deadClickSelector(path as unknown as Element)).toBe(
      "button>svg.lucide.lucide-image",
    )
  })
})

describe("buildDeadClickExtra", () => {
  test("リンク・ボタンの中なら i: 1", () => {
    expect(
      JSON.parse(
        buildDeadClickExtra({
          selector: "div>img",
          isInteractive: true,
          viewportWidth: 390.4,
        }),
      ),
    ).toEqual({ t: "div>img", i: 1, vw: 390, sr: 10 })
  })
})

describe("isDeadClickSampledSession", () => {
  test("同じセッションでは変わらず、だいたい 1 割", () => {
    let count = 0
    for (let i = 0; i < 2000; i++) {
      const id = `s${i.toString(36)}abcdef`
      const first = isDeadClickSampledSession(id)
      expect(isDeadClickSampledSession(id)).toBe(first)
      if (first) count += 1
    }
    expect(count).toBeGreaterThan(120)
    expect(count).toBeLessThan(280)
  })
})
