import { expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const source = readFileSync(join(import.meta.dir, "tag-page-view.tsx"), "utf8")

test("作品一覧より上に今週の人気の帯を置かない（一覧が画面の下へ押し出される）", () => {
  const list = source.indexOf("{/* 作品一覧 */}")
  const weekly = source.indexOf('aria-labelledby="tag-weekly-heading"')
  expect(list).toBeGreaterThan(0)
  expect(weekly).toBeGreaterThan(list)
})

test("年齢・期間・種類・プロンプトの絞り込みは 1 つのボタンの中にまとめる（並び順と 1 行）", () => {
  const filter = source.indexOf("<TagPageFilterButton")
  const list = source.indexOf("{/* 作品一覧 */}")
  expect(filter).toBeGreaterThan(0)
  expect(filter).toBeLessThan(list)
  for (const legend of ["年齢区分", "期間", "作品の種類"]) {
    const index = source.indexOf(`legend={tl\`${legend}\`}`)
    expect(index).toBeGreaterThan(filter)
    expect(index).toBeLessThan(list)
  }
})
