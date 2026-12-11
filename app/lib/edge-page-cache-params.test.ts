import { describe, expect, test } from "bun:test"
import { hasOnlyKnownParams, stripTrackingParams } from "~/lib/edge-page-cache"

describe("edge-page-cache のクエリ", () => {
  test("計測用のクエリはキーから外す", () => {
    const url = new URL(
      "https://www.aipictors.com/posts?page=2&utm_source=x&fbclid=abc",
    )
    expect(stripTrackingParams(url).search).toBe("?page=2")
    expect(hasOnlyKnownParams(url)).toBe(true)
  })

  test("知らないクエリが付いたものは保存しない", () => {
    expect(
      hasOnlyKnownParams(new URL("https://www.aipictors.com/posts?x=123")),
    ).toBe(false)
    expect(hasOnlyKnownParams(new URL("https://www.aipictors.com/posts"))).toBe(
      true,
    )
  })
})
