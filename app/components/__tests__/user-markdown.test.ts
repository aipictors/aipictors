import { describe, expect, test } from "bun:test"
import { toUserMarkdownHtml } from "~/components/user-markdown"

describe("toUserMarkdownHtml", () => {
  test("見出し・太字・リストを Markdown として出す", () => {
    const html = toUserMarkdownHtml(
      "## 使い方\n\n**推奨** の設定\n\n- CFG 5\n- 25 steps",
    )
    expect(html).toContain("<h2")
    expect(html).toContain("<strong>推奨</strong>")
    expect(html).toContain("<li>CFG 5</li>")
  })

  test("HTML のタグは文字のまま（スクリプトを入れられない）", () => {
    const html = toUserMarkdownHtml(
      '<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">',
    )
    expect(html).not.toContain("<script")
    expect(html).not.toContain("<img")
    expect(html).toContain("&lt;script&gt;")
  })

  test("javascript: のリンクは押せない、http(s) は別タブで nofollow", () => {
    expect(toUserMarkdownHtml("[x](javascript:alert(1))")).not.toContain("<a")
    const html = toUserMarkdownHtml("[civitai](https://civitai.com/models/1)")
    expect(html).toContain('href="https://civitai.com/models/1"')
    expect(html).toContain('rel="noopener noreferrer nofollow ugc"')
  })

  test("URL だけの行もリンク、画像は読み込まずリンク", () => {
    expect(toUserMarkdownHtml("https://tensor.art/u/1")).toContain(
      'href="https://tensor.art/u/1"',
    )
    const html = toUserMarkdownHtml("![sample](https://example.com/a.png)")
    expect(html).not.toContain("<img")
    expect(html).toContain('href="https://example.com/a.png"')
  })

  test("字下げした行はコードにしない、改行はそのまま", () => {
    const html = toUserMarkdownHtml(
      "使用メモ:\n\n    ADetailerの使用を推奨します。\n1行目\n2行目",
    )
    expect(html).not.toContain("<pre")
    expect(html).toContain("ADetailerの使用を推奨します。")
    expect(html).toContain("1行目<br>2行目")
  })
})
