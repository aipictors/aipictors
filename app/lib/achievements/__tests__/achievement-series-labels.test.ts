import { expect, test } from "bun:test"
import catalog from "~/lib/achievements/achievement-catalog.json"
import { ACHIEVEMENT_SERIES_LABELS } from "~/lib/achievements/achievement-ui"

test("特別（SPECIAL）以外の実績の種類にはすべて見出しがある（無いと実績ページにキー名の英語が出る）", () => {
  const series = new Set(
    catalog
      .filter((item) => item.category !== "SPECIAL")
      .map((item) => item.series),
  )
  const missing = [...series].filter((key) => !ACHIEVEMENT_SERIES_LABELS[key])
  expect(missing).toEqual([])
})
