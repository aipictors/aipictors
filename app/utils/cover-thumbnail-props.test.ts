import { describe, expect, test } from "bun:test"
import { toCivitaiImageSrcSet } from "~/utils/dedupe-model-images"
import { toCoverThumbnailProps } from "~/utils/resized-image-url"

const work = {
  smallThumbnailImageURL: "https://files.aipictors.com/small",
  smallThumbnailImageWidth: 600,
  smallThumbnailImageHeight: 300,
  largeThumbnailImageURL: "https://files.aipictors.com/large",
  largeThumbnailImageWidth: 1200,
}

describe("toCoverThumbnailProps", () => {
  test("小さいサムネイルより大きい候補は大きいサムネイルから作る", () => {
    const { src, srcSet } = toCoverThumbnailProps(work, "200px")
    expect(src).toBe("https://variants.aipictors.com/v2/240/small")
    expect(srcSet).toContain("/v2/480/small 480w")
    expect(srcSet).toContain("/v2/800/large 800w")
  })

  test("横長の絵は枠からはみ出す分だけ sizes を広げる", () => {
    expect(toCoverThumbnailProps(work, "200px").sizes).toBe("400px")
    expect(
      toCoverThumbnailProps({ ...work, smallThumbnailImageWidth: 200 }, "200px")
        .sizes,
    ).toBe("200px")
  })

  test("縮小できない URL は元のまま", () => {
    expect(
      toCoverThumbnailProps(
        { smallThumbnailImageURL: "https://example.com/a.png" },
        "200px",
      ),
    ).toEqual({ src: "https://example.com/a.png" })
  })
})

describe("toCivitaiImageSrcSet", () => {
  test("Civitai の小さい版にだけ大きい候補を足す", () => {
    const url = "https://image.civitai.com/a/b/width=450/c.jpeg"
    expect(toCivitaiImageSrcSet(url)).toBe(
      `${url} 450w, https://image.civitai.com/a/b/width=900/c.jpeg 900w`,
    )
    expect(
      toCivitaiImageSrcSet("https://example.com/width=450/a"),
    ).toBeUndefined()
  })
})
