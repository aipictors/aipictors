import { describe, expect, test } from "bun:test"
import { aipictorsPath } from "~/components/linkified-text"

describe("aipictorsPath", () => {
  test("Aipictors のページはサイト内のパスにする", () => {
    expect(aipictorsPath("https://www.aipictors.com/models/u/abc")).toBe(
      "/models/u/abc",
    )
    expect(aipictorsPath("https://aipictors.com/posts/1?x=1#c")).toBe(
      "/posts/1?x=1#c",
    )
  })
  test("ほかのサイト・似た名前のドメインはリンクにしない", () => {
    expect(aipictorsPath("https://civitai.com/models/1")).toBeNull()
    expect(aipictorsPath("https://aipictors.com.evil.example/x")).toBeNull()
    expect(aipictorsPath("https://evilaipictors.com/x")).toBeNull()
  })
})
