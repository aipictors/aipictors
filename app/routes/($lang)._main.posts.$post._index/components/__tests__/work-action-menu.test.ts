import { describe, expect, test } from "bun:test"
import { cn } from "~/lib/utils"
import { WORK_ACTION_MENU_CONTENT_CLASS_NAME } from "~/routes/($lang)._main.posts.$post._index/components/work-action-menu"

describe("作品のメニュー（…）の重なり順", () => {
  test("中のダイアログ（z-[90]）より下になる", () => {
    // ポップオーバー本体の既定は z-[100]。クラスを重ねたあとの z がダイアログより小さいこと
    const merged = cn("z-[100] w-72", WORK_ACTION_MENU_CONTENT_CLASS_NAME)
    const z = /z-\[(\d+)\]/.exec(merged)
    expect(z).not.toBeNull()
    expect(Number(z?.[1])).toBeLessThan(90)
    expect(merged).not.toContain("z-[100]")
  })
})
