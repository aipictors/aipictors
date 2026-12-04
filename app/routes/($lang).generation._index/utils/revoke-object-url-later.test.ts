import { afterEach, describe, expect, spyOn, test } from "bun:test"
import { readFileSync } from "node:fs"
import { revokeObjectUrlLater } from "~/routes/($lang).generation._index/utils/download-image-file"

describe("ダウンロード後の blob URL を消すタイミング", () => {
  const revokeSpy = spyOn(URL, "revokeObjectURL").mockImplementation(() => {})

  afterEach(() => {
    revokeSpy.mockClear()
  })

  test("すぐには消さず、待ってから消す", async () => {
    revokeObjectUrlLater("blob:test-1", 20)

    // すぐ消すと Safari が保存を始める前に URL を見失い、白いエラーページになる
    expect(revokeSpy).not.toHaveBeenCalled()

    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(revokeSpy).toHaveBeenCalledWith("blob:test-1")
  })

  const paths = [
    "app/routes/($lang).generation._index/utils/download-image-file.ts",
    "app/routes/($lang).generation._index/utils/download-image-file-as-png.ts",
    "app/routes/($lang).generation._index/utils/download-zip-file.ts",
  ]

  for (const path of paths) {
    test(`${path} はリンクを押した直後に URL を消さない`, () => {
      const source = readFileSync(path, "utf8")
      expect(source).not.toMatch(/linkNode\.click\(\)[\s\S]{0,80}URL\.revokeObjectURL\(/)
    })
  }
})
