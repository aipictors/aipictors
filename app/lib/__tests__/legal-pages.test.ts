import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { LEGAL_PAGES } from "~/lib/legal-pages"

describe("規約・ポリシーの一覧", () => {
  test("著作権ポリシー（/copyright）が一覧にあり、パスが重ならない", () => {
    const paths = LEGAL_PAGES.map((page) => page.path)
    expect(paths).toContain("/copyright")
    expect(new Set(paths).size).toBe(paths.length)
  })

  test("著作権ポリシーの日本語・英語の本文に、申請フォームと異議申し立てのリンクがある", () => {
    for (const file of ["copyright-policy.md", "copyright-policy-en.md"]) {
      const text = readFileSync(`app/assets/${file}`, "utf8")
      expect(text).toContain("/copyright/report")
      expect(text).toContain("/copyright/counter")
      expect(text).toContain("15")
    }
  })
})
