import { describe, expect, test } from "bun:test"
import {
  buildDeadClickExtra,
  deadClickSelector,
  isDeadClickSampledSession,
  isEffectMutation,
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

describe("isEffectMutation", () => {
  type FakeNode = {
    nodeType: number
    nodeName: string
    textContent?: string
    parentElement: FakeNode | null
    inThirdParty?: boolean
    contains: (other: FakeNode) => boolean
    closest: (selector: string) => FakeNode | null
  }
  const node = (
    nodeName: string,
    parent: FakeNode | null,
    options: { text?: string; inThirdParty?: boolean } = {},
  ): FakeNode => {
    const self: FakeNode = {
      nodeType: nodeName === "#text" ? 3 : 1,
      nodeName,
      textContent: options.text,
      parentElement: parent,
      inThirdParty: options.inThirdParty,
      contains: (other) => {
        for (let n: FakeNode | null = other; n; n = n.parentElement) {
          if (n === self) return true
        }
        return false
      },
      closest: () =>
        options.inThirdParty || parent?.inThirdParty ? self : null,
    }
    return self
  }
  const html = node("HTML", null)
  const head = node("HEAD", html)
  const body = node("BODY", html)
  const main = node("DIV", body)
  const clicked = node("P", main)
  const carousel = node("DIV", body)
  const ad = node("INS", body, { inThirdParty: true })
  const asNode = (n: FakeNode) => n as unknown as Node
  const check = (record: Record<string, unknown>) =>
    isEffectMutation(
      record as unknown as Parameters<typeof isEffectMutation>[0],
      asNode(clicked),
      asNode(body),
    )

  test("head・html 直下・広告の中の変化は数えない", () => {
    expect(
      check({
        type: "childList",
        target: head,
        addedNodes: [node("SCRIPT", null)],
      }),
    ).toBe(false)
    expect(
      check({
        type: "childList",
        target: html,
        addedNodes: [node("DIV", null)],
      }),
    ).toBe(false)
    expect(
      check({ type: "attributes", target: ad, attributeName: "class" }),
    ).toBe(false)
  })

  test("body の中に script・iframe を足しただけ・空白の文字だけなら数えない", () => {
    expect(
      check({
        type: "childList",
        target: body,
        addedNodes: [node("SCRIPT", null), node("#text", null, { text: " " })],
      }),
    ).toBe(false)
    expect(
      check({
        type: "childList",
        target: body,
        addedNodes: [node("DIV", null)],
      }),
    ).toBe(true)
  })

  test("style だけの変化は押した所と関係のある要素のときだけ数える", () => {
    expect(
      check({ type: "attributes", target: carousel, attributeName: "style" }),
    ).toBe(false)
    expect(
      check({ type: "attributes", target: main, attributeName: "style" }),
    ).toBe(true)
    expect(
      check({ type: "attributes", target: carousel, attributeName: "class" }),
    ).toBe(true)
  })
})
