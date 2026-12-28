import { describe, expect, test } from "bun:test"
import { getExtractInfoFromPNG } from "~/utils/get-extract-info-from-png"

describe("getExtractInfoFromPNG", () => {
  test("PNG ではないファイルは reject される（待ち続けない）", async () => {
    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0])], "a.png", {
      type: "image/png",
    })
    await expect(getExtractInfoFromPNG(file)).rejects.toThrow()
  })

  test("途中で切れた PNG も reject される（待ち続けない）", async () => {
    const bytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0])
    const file = new File([bytes], "b.png", { type: "image/png" })
    await expect(getExtractInfoFromPNG(file)).rejects.toThrow()
  })
})
