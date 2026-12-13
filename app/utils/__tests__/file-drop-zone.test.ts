import { describe, expect, test } from "bun:test"
import {
  FILE_DROP_ZONE_ATTRIBUTE,
  isInsideFileDropZone,
  pickFirstImageFile,
  shouldShowFileDropOverlay,
} from "~/utils/file-drop-zone"

const element = (insideZone: boolean) => ({
  closest: (selector: string) =>
    insideZone && selector === `[${FILE_DROP_ZONE_ATTRIBUTE}]` ? {} : null,
})

describe("isInsideFileDropZone", () => {
  test("ドロップ領域の中なら true", () => {
    expect(isInsideFileDropZone(element(true))).toBe(true)
  })

  test("ドロップ領域の外なら false", () => {
    expect(isInsideFileDropZone(element(false))).toBe(false)
  })

  test("要素でない対象（document やテキスト）は false", () => {
    expect(isInsideFileDropZone(null)).toBe(false)
    expect(isInsideFileDropZone({})).toBe(false)
    expect(isInsideFileDropZone("text")).toBe(false)
  })
})

describe("pickFirstImageFile", () => {
  test("画像以外を飛ばして最初の画像を返す", () => {
    const text = new File(["a"], "a.txt", { type: "text/plain" })
    const png = new File(["b"], "b.png", { type: "image/png" })
    const jpg = new File(["c"], "c.jpg", { type: "image/jpeg" })
    expect(pickFirstImageFile([text, png, jpg])).toBe(png)
  })

  test("画像がなければ null", () => {
    const text = new File(["a"], "a.txt", { type: "text/plain" })
    expect(pickFirstImageFile([text])).toBeNull()
    expect(pickFirstImageFile(null)).toBeNull()
  })
})

describe("マーケット出品のファイル選択", () => {
  test("ドロップ領域に印が付いていて、root の投稿画面への移動に奪われない", async () => {
    const source = await Bun.file(
      new URL(
        "../../components/market/market-product-editor.tsx",
        import.meta.url,
      ),
    ).text()
    expect(source).toContain("FILE_DROP_ZONE_ATTRIBUTE")
    expect(source).toContain("onDrop={(event) => {")
  })
})

describe("リクエスト・マーケットの画像選択", () => {
  test("ドロップ領域に印が付いていて、root の投稿画面への移動に奪われない", async () => {
    const source = await Bun.file(
      new URL(
        "../../components/requests/request-image-picker.tsx",
        import.meta.url,
      ),
    ).text()
    expect(source).toContain("FILE_DROP_ZONE_ATTRIBUTE")
    expect(source).toContain("onDrop={(e) => {")
  })
})

describe("shouldShowFileDropOverlay", () => {
  test("領域の外でドラッグ中なら出す", () => {
    expect(shouldShowFileDropOverlay(1, element(false))).toBe(true)
  })

  test("領域の中では出さない（子の要素へ入った直後も）", () => {
    expect(shouldShowFileDropOverlay(1, element(true))).toBe(false)
    expect(shouldShowFileDropOverlay(3, element(true))).toBe(false)
  })

  test("ドラッグが終わっていれば出さない", () => {
    expect(shouldShowFileDropOverlay(0, element(false))).toBe(false)
  })
})
