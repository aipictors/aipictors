import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"

describe("シリーズの作品の並び替え", () => {
  test("掴んだ作品の表示はダイアログの外（body）に出す", () => {
    const source = readFileSync(
      "app/routes/($lang).my._index/components/select-created-works-dialog-with-ids.tsx",
      "utf8",
    )

    // ダイアログは transform で中央に置いているので、中に DragOverlay を置くと
    // position: fixed の基準がダイアログになり、掴んだ作品がポインタから離れて出る
    expect(source).toMatch(/createPortal\(\s*<DragOverlay[\s\S]*?<\/DragOverlay>,\s*document\.body,/)
  })
})
