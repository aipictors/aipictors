import MagicString from "magic-string"
import type { Plugin } from "vite"
import { findMessages } from "./messages-ast"

/**
 * 変数入りの英語の文 t("…", `…${x}…`) に、文の ID を付ける（app/i18n/runtime.ts の i18nTemplate）。
 * 実行時は変数を埋めた後の文しか届かないので、翻訳ファイルの訳を引くために、ビルドで ID と変数の値を渡す。
 * コードの書き方は変えない（固定の文字列は実行時に日本語と英語から ID を作る）
 */
const TAG = "__i18nTpl"

const MAY_HAVE_TEMPLATE = /\bt\(|\.t\(|\btranslate\(/

export const i18nTemplateIds = (): Plugin => ({
  name: "aipictors-i18n-template-ids",
  enforce: "pre",
  transform(code, id) {
    const file = id.split("?")[0]
    if (!/\/app\/.+\.tsx?$/.test(file) || file.includes("/node_modules/")) {
      return null
    }
    if (
      /\.(?:test|stories)\.tsx?$/.test(file) ||
      file.endsWith("/i18n/runtime.ts")
    ) {
      return null
    }
    if (!code.includes("`") || !MAY_HAVE_TEMPLATE.test(code)) return null
    const { templates } = findMessages(file, code, { withData: false })
    if (templates.length === 0) return null
    const s = new MagicString(code)
    for (const template of templates) {
      s.appendLeft(template.start, `${TAG}(${JSON.stringify(template.id)})`)
    }
    s.prepend(`import { i18nTemplate as ${TAG} } from "~/i18n/runtime";\n`)
    return {
      code: s.toString(),
      map: s.generateMap({ hires: true, source: file }),
    }
  },
})
