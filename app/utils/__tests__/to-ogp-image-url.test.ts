import { describe, expect, test } from "bun:test"
import { config } from "~/config"
import { createMeta } from "~/utils/create-meta"
import { toOgpImageUrl } from "~/utils/to-ogp-image-url"

describe("toOgpImageUrl", () => {
  test("files.aipictors.com の画像は 1200x630 の JPEG の URL にする", () => {
    expect(
      toOgpImageUrl(
        "https://files.aipictors.com/cc60eb1e-a1c2-4b5e-9dfb-2894bd73ec8a",
      ),
    ).toEqual({
      url: "https://files.aipictors.com/_ogp/cc60eb1e-a1c2-4b5e-9dfb-2894bd73ec8a.jpg",
      isConverted: true,
    })
  })

  test("クエリは外す", () => {
    expect(toOgpImageUrl("https://files.aipictors.com/abc?v=2").url).toBe(
      "https://files.aipictors.com/_ogp/abc.jpg",
    )
  })

  test("縮小版・ほかのドメインはそのまま", () => {
    for (const url of [
      "https://files.aipictors.com/_w/640/abc",
      "https://files.aipictors.com/",
      "https://assets.aipictors.com/a.webp",
      config.defaultOgpImageUrl,
    ]) {
      expect(toOgpImageUrl(url)).toEqual({ url, isConverted: false })
    }
  })
})

describe("createMeta の og:image", () => {
  test("作品の画像は JPEG にし、縦横と形式を付ける", () => {
    const tags = createMeta({
      title: "作品",
      image: "https://files.aipictors.com/abc",
    })
    expect(tags).toContainEqual({
      property: "og:image",
      content: "https://files.aipictors.com/_ogp/abc.jpg",
    })
    expect(tags).toContainEqual({
      name: "twitter:image",
      content: "https://files.aipictors.com/_ogp/abc.jpg",
    })
    expect(tags).toContainEqual({ property: "og:image:width", content: "1200" })
    expect(tags).toContainEqual({ property: "og:image:height", content: "630" })
    expect(tags).toContainEqual({
      property: "og:image:type",
      content: "image/jpeg",
    })
  })

  test("大きさの分からない画像には縦横を付けない", () => {
    const tags = createMeta({ title: "x", image: "https://example.com/a.png" })
    expect(
      tags.some(
        (tag) => "property" in tag && tag.property === "og:image:width",
      ),
    ).toBe(false)
  })
})
