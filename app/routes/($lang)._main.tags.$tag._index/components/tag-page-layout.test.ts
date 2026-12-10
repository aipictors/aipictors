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

test("全年齢 / R18 の切り替えの全年齢は、R18 で見ていても全年齢に戻す印を付ける（付けないと /r に置き換わって切り替わらない）", () => {
  const nav = source.indexOf("aria-label={tl`年齢区分の切り替え`}")
  const mark = source.indexOf("[ALL_AGES_SWITCH_LINK_ATTRIBUTE]", nav)
  expect(nav).toBeGreaterThan(0)
  expect(mark).toBeGreaterThan(nav)
  expect(mark - nav).toBeLessThan(800)
})
