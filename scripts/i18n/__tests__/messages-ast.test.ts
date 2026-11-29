import { describe, expect, test } from "bun:test"
import { messageId } from "../../../app/i18n/message-id"
import { findMessages } from "../messages-ast"
import { i18nTemplateIds } from "../vite-plugin"

const code = `
const a = t("保存しました", "Saved")
const b = t(\`\${name} のほかの作品\`, \`More by \${name}\`)
const c = props.t("閉じる", isOpen ? "Close" : "Hide")
const d = translate(locale, "日本語の説明", "English description")
const e = t("ja", "en")
const LABELS = { ja: "下書き", en: "Draft" }
const PAIR = ["公開", "Public"] as const
const META = { title: "タグ一覧", enTitle: "Tags", descriptionJA: "説明", descriptionEN: "About" }
`

describe("findMessages", () => {
  const found = findMessages("sample.tsx", code, { withData: true })

  test("t・translate の文と、日英の組のデータを集める", () => {
    const pairs = [...found.messages.values()].map((m) => `${m.ja}|${m.en}`)
    expect(pairs).toContain("保存しました|Saved")
    expect(pairs).toContain("{0} のほかの作品|More by {0}")
    expect(pairs).toContain("閉じる|Close")
    expect(pairs).toContain("閉じる|Hide")
    expect(pairs).toContain("日本語の説明|English description")
    expect(pairs).toContain("下書き|Draft")
    expect(pairs).toContain("公開|Public")
    expect(pairs).toContain("タグ一覧|Tags")
    expect(pairs).toContain("説明|About")
    // 日本語を含まない t("ja", "en") は翻訳の呼び出しではない
    expect(pairs).not.toContain("ja|en")
  })

  test("ID は実行時と同じ作り方", () => {
    expect(found.messages.has(messageId("保存しました", "Saved"))).toBe(true)
    expect(found.templates).toEqual([
      expect.objectContaining({
        id: messageId("{0} のほかの作品", "More by {0}"),
      }),
    ])
  })
})

describe("i18nTemplateIds（ビルドの変換）", () => {
  test("変数入りの英語の文にだけタグを付ける", () => {
    const plugin = i18nTemplateIds()
    const transform = plugin.transform as (
      code: string,
      id: string,
    ) => { code: string } | null
    const result = transform(code, "/repo/app/routes/sample.tsx")
    const id = messageId("{0} のほかの作品", "More by {0}")
    expect(result?.code).toContain(`__i18nTpl("${id}")\`More by \${name}\``)
    expect(result?.code).toContain('t("保存しました", "Saved")')
    expect(
      result?.code.startsWith(
        'import { i18nTemplate as __i18nTpl } from "~/i18n/runtime";',
      ),
    ).toBe(true)
    expect(transform(code, "/repo/node_modules/x/app/a.tsx")).toBeNull()
  })
})
