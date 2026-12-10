import { describe, expect, it } from "bun:test"
import { toProfileWebsiteUrl } from "~/utils/to-profile-website-url"

describe("toProfileWebsiteUrl", () => {
  it("https の URL はそのまま返す", () => {
    expect(toProfileWebsiteUrl("https://example.com/me")).toBe(
      "https://example.com/me",
    )
  })

  it("スキームが無ければ https を補う", () => {
    expect(toProfileWebsiteUrl("example.com/me")).toBe("https://example.com/me")
  })

  it("空・null は表示しない", () => {
    expect(toProfileWebsiteUrl("")).toBeNull()
    expect(toProfileWebsiteUrl("  ")).toBeNull()
    expect(toProfileWebsiteUrl(null)).toBeNull()
  })

  it("http / https 以外は表示しない", () => {
    expect(toProfileWebsiteUrl("javascript:alert(1)")).toBeNull()
    expect(toProfileWebsiteUrl("data:text/html,x")).toBeNull()
  })
})
