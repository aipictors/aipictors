import { describe, expect, test } from "bun:test"
import { toSupportedFiles } from "~/utils/pick-any-files"

const file = (name: string, type: string) => new File(["x"], name, { type })

describe("toSupportedFiles", () => {
  test("画像と MP4 はそのまま通す", () => {
    const files = [file("a.png", "image/png"), file("b.mp4", "video/mp4")]
    expect(toSupportedFiles(files)).toEqual(files)
  })

  test("形式が空・octet-stream のファイルは拡張子から補う", () => {
    const [a, b] = toSupportedFiles([
      file("drive.JPG", ""),
      file("manager.webp", "application/octet-stream"),
    ])
    expect([a.type, a.name]).toEqual(["image/jpeg", "drive.JPG"])
    expect(b.type).toBe("image/webp")
  })

  test("使えない形式は外す", () => {
    expect(
      toSupportedFiles([
        file("a.pdf", "application/pdf"),
        file("b.zip", ""),
        file("c.heic", "image/heic"),
        file("noext", ""),
      ]),
    ).toEqual([])
  })
})
