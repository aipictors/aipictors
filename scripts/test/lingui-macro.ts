import { readdirSync, readFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { plugin } from "bun"

/**
 * bun test でも Lingui のマクロ（@lingui/react/macro・@lingui/core/macro）を変換する。
 * ビルドと同じ @lingui/native-tools と lingui.config.ts の設定を使う（docs/i18n.md）。
 *
 * マクロを import しているファイルだけを読み込みの対象にする
 * （CI の bun 1.2 は、対象にしたファイルを TypeScript のまま返すと読めない）
 */
const MACRO_IMPORT = /from\s+["']@lingui\/(?:react|core)\/macro["']/

const APP_DIR = resolve(import.meta.dir, "../../app")

const findMacroFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      return entry.name === "node_modules" ? [] : findMacroFiles(path)
    }
    return /\.[jt]sx?$/.test(entry.name) &&
      MACRO_IMPORT.test(readFileSync(path, "utf8"))
      ? [path]
      : []
  })

const macroFiles = new Set(findMacroFiles(APP_DIR))

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

if (macroFiles.size > 0) {
  plugin({
    name: "lingui-macro",
    async setup(build) {
      const { transform, mapMacroOptions } = await import(
        "@lingui/native-tools"
      )
      const { getConfig } = await import("@lingui/conf")
      const macro = mapMacroOptions(getConfig({ skipValidation: true }), {
        descriptorFields: "message",
      })
      const filter = new RegExp(
        `^(?:${[...macroFiles].map(escapeRegExp).join("|")})$`,
      )
      build.onLoad({ filter }, async (args) => {
        const code = await Bun.file(args.path).text()
        // TypeScript の型は消え、JSX はそのまま残る
        const result = await transform(code, args.path, {
          macro,
          sourceMaps: "inline",
        })
        return {
          contents: result.code,
          loader: args.path.endsWith("x") ? "jsx" : "js",
        }
      })
    },
  })
}
