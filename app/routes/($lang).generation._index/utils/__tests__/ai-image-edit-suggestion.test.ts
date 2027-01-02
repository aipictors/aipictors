import { describe, expect, test } from "bun:test"
import { isImageEditInstruction } from "~/routes/($lang).generation._index/utils/ai-image-edit-suggestion"

describe("isImageEditInstruction", () => {
  test("元の画像の直し方を書いた文は AI 画像修正を案内する", () => {
    for (const text of [
      "服を制服に変えて、顔はそのまま",
      "この写真をアニメ風にしてください",
      "背景を消して",
      "元の画像のポーズを維持",
      "Change the background to a beach",
      "keep the same face",
      "배경을 바다로 바꿔 줘",
      "把背景换成海边",
    ]) {
      expect(isImageEditInstruction(text)).toBe(true)
    }
  })

  test("ふつうのプロンプトには出さない", () => {
    for (const text of [
      "",
      "1girl, smile, cherry blossoms, masterpiece",
      "桜の下で笑う女の子、やわらかい光",
      "girl making a heart, holding a cup, looking at viewer",
      "벚꽃 아래 웃는 소녀",
      "樱花树下微笑的女孩",
    ]) {
      expect(isImageEditInstruction(text)).toBe(false)
    }
  })

  test("肌の露出を増やす指示には出さない", () => {
    expect(isImageEditInstruction("服を水着に変えて")).toBe(false)
    expect(isImageEditInstruction("remove her clothes, nude")).toBe(false)
  })
})
