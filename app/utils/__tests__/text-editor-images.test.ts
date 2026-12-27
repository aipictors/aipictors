import { describe, expect, test } from "bun:test"
import {
  pickTextEditorImageFiles,
  toImageParagraphs,
  toTextEditorImageDataUrl,
} from "~/utils/text-editor-images"

describe("pickTextEditorImageFiles", () => {
  test("画像だけを残りの枚数まで取り出す", () => {
    const files = [
      { type: "image/png", name: "a" },
      { type: "text/plain", name: "b" },
      { type: "image/jpeg", name: "c" },
      { type: "image/webp", name: "d" },
    ]
    const { picked, skipped } = pickTextEditorImageFiles(files, 2)
    expect(picked.map((file) => file.name)).toEqual(["a", "c"])
    expect(skipped).toBe(1)
  })

  test("上限に達していれば何も上げない", () => {
    const { picked, skipped } = pickTextEditorImageFiles(
      [{ type: "image/png" }],
      0,
    )
    expect(picked).toEqual([])
    expect(skipped).toBe(1)
  })
})

describe("toImageParagraphs", () => {
  test("1 枚ずつ段落にして間に空行を挟む", () => {
    expect(toImageParagraphs(["x", "y"])).toEqual([
      { type: "paragraph", content: [{ type: "image", attrs: { src: "x" } }] },
      { type: "paragraph" },
      { type: "paragraph", content: [{ type: "image", attrs: { src: "y" } }] },
      { type: "paragraph" },
    ])
  })
})

describe("toTextEditorImageDataUrl", () => {
  const file = new Blob(["x"])

  test("GIF アニメなどはアニメーションのまま使い、静止画にしない", async () => {
    let stillCalled = false
    const result = await toTextEditorImageDataUrl(file, {
      animated: async () => "data:image/webp;base64,anim",
      still: async () => {
        stillCalled = true
        return "data:image/jpeg;base64,still"
      },
    })
    expect(result).toEqual({
      dataUrl: "data:image/webp;base64,anim",
      animationDropped: false,
    })
    expect(stillCalled).toBe(false)
  })

  test("アニメーションでない画像は今まで通り静止画に縮める", async () => {
    const result = await toTextEditorImageDataUrl(file, {
      animated: async () => null,
      still: async () => "data:image/jpeg;base64,still",
    })
    expect(result).toEqual({
      dataUrl: "data:image/jpeg;base64,still",
      animationDropped: false,
    })
  })

  test("アニメーションにできなかったときは静止画にして、そのことを返す", async () => {
    const result = await toTextEditorImageDataUrl(file, {
      animated: async () => {
        throw new Error("アニメーション画像が大きすぎます")
      },
      still: async () => "data:image/jpeg;base64,still",
    })
    expect(result).toEqual({
      dataUrl: "data:image/jpeg;base64,still",
      animationDropped: true,
    })
  })

  test("静止画にもできなければ null", async () => {
    const result = await toTextEditorImageDataUrl(file, {
      animated: async () => null,
      still: async () => {
        throw new Error("読めない")
      },
    })
    expect(result).toEqual({ dataUrl: null, animationDropped: false })
  })
})
