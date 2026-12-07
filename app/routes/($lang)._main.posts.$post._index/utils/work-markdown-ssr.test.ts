import { describe, expect, test } from "bun:test"
import { renderWorkMarkdownHtml } from "./work-markdown-ssr.server"

describe("renderWorkMarkdownHtml", () => {
  test("段落・見出し・箇条書きを作品ページの本文と同じ class で出す", () => {
    const html = renderWorkMarkdownHtml("# 題\n\n本文です\n\n- a\n- b\n\n1. x\n")
    expect(html).toContain("<h1>題</h1>")
    expect(html).toContain("<p>本文です</p>")
    expect(html).toContain('<ul class="list-disc pl-4">')
    expect(html).toContain('<ol class="list-decimal pl-4">')
  })

  test("本文中の HTML は文字のまま出し、javascript: のリンクは作らない", () => {
    const html = renderWorkMarkdownHtml(
      '<script>alert(1)</script>\n\n[x](javascript:alert(1)) <img src=x onerror="a()">',
    )
    expect(html).not.toContain("<script>")
    expect(html).not.toContain("<img src=x")
    expect(html).not.toContain('href="javascript:')
  })

  test("改ページの印だけの段落は出さず、行頭の字下げは残す", () => {
    const html = renderWorkMarkdownHtml("前\n\n[改ページ]\n\n　字下げ")
    expect(html).not.toContain("改ページ")
    expect(html).toContain("<p>　字下げ</p>")
  })

  test("挿絵で終わる段落には ProseMirror と同じ印を足す（高さをそろえる）", () => {
    const html = renderWorkMarkdownHtml("![](https://files.aipictors.com/a)")
    expect(html).toContain(
      '<br class="ProseMirror-trailingBreak"></p>',
    )
    expect(html).toContain('class="ProseMirror-separator"')
  })
})
