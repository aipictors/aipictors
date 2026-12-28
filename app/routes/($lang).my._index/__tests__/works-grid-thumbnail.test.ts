import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"

describe("自分の作品のグリッド", () => {
  const source = readFileSync(
    "app/routes/($lang).my._index/components/my-work-items.tsx",
    "utf8",
  )

  test("大きく出すグリッドのサムネイルは画面に合う大きさの版を選べる（240px 版だけだと PC でぼやける）", () => {
    expect(source).toContain("sizes={GRID_THUMBNAIL_SIZES}")
    expect(source).toContain("toThumbnailSrcSet(")
    // 大きいサムネイルの版も候補にするため、一覧の取得に含める
    expect(source).toContain("largeThumbnailImageURL")
    expect(source).toContain("largeThumbnailImageWidth")
  })

  test("小さい表（56px・72px）は 240px 版のまま", () => {
    expect(source).toContain('className="size-14 rounded-lg"')
    expect(source).toContain('className="size-[72px] rounded-lg"')
  })
})
