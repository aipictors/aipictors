import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"

const read = (name: string) =>
  readFileSync(
    `app/routes/($lang).generation._index/components/${name}`,
    "utf8",
  )

describe("生成履歴のカードの画像の置き方", () => {
  // iPad の Safari は img の height:100% を解決せず、元の高さのまま枠からはみ出す（枠の下に帯のように切れて見える）
  test("画像は枠いっぱいに絶対配置で敷き、height:100% だけに頼らない", () => {
    const card = read("generation-task-editable-card.tsx")
    const start = card.indexOf("<GenerationHistoryThumbnail")
    expect(start).toBeGreaterThan(-1)
    const block = card.slice(start, start + 600)
    expect(block).toContain("absolute inset-0 size-full object-contain")
  })

  test("透過の市松模様の枠は画像の基準位置になる", () => {
    expect(read("generation-transparency-frame.tsx")).toContain(
      "generation-checker relative",
    )
  })
})
