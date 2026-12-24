import { describe, expect, it } from "bun:test"
import { isStickyLayoutPath } from "~/utils/is-sticky-layout-path"

describe("isStickyLayoutPath", () => {
  it("スタンプのページでは true", () => {
    expect(isStickyLayoutPath("/stickers")).toBe(true)
    expect(isStickyLayoutPath("/stickers/search")).toBe(true)
    expect(isStickyLayoutPath("/en/stickers")).toBe(true)
  })

  it("ほかのページでは false", () => {
    expect(isStickyLayoutPath("/")).toBe(false)
    expect(isStickyLayoutPath("/posts/1")).toBe(false)
    expect(isStickyLayoutPath("/stickers-foo")).toBe(false)
  })
})
