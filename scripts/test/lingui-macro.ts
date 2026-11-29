import { plugin } from "bun"

/**
 * bun test でも Lingui のマクロ（@lingui/react/macro・@lingui/core/macro）を変換する。
 * ビルドと同じ @lingui/native-tools を使い、マクロを import しているファイルだけを変換する（docs/i18n.md）
 */
const MACRO_IMPORT = /from\s+["']@lingui\/(?:react|core)\/macro["']/

plugin({
  name: "lingui-macro",
  async setup(build) {
    const { transform, mapMacroOptions } = await import("@lingui/native-tools")
    const { getConfig } = await import("@lingui/conf")
    // ビルド（@lingui/vite-plugin）と同じく lingui.config.ts の設定を使う
    const macro = mapMacroOptions(getConfig({ skipValidation: true }), {
      descriptorFields: "message",
    })
    build.onLoad({ filter: /\/app\/.+\.[jt]sx?$/ }, async (args) => {
      const code = await Bun.file(args.path).text()
      const loader = args.path.endsWith("x") ? "jsx" : ("js" as "jsx" | "js")
      if (!MACRO_IMPORT.test(code)) {
        return {
          contents: code,
          loader: args.path.endsWith(".tsx")
            ? "tsx"
            : args.path.endsWith(".ts")
              ? "ts"
              : loader,
        }
      }
      const result = await transform(code, args.path, {
        macro,
        sourceMaps: "inline",
      })
      return { contents: result.code, loader }
    })
  },
})
