import { defineConfig } from "@lingui/conf"
import { formatter } from "@lingui/format-po"

/**
 * 画面の文言の設定（docs/i18n.md）。
 * 元の文は日本語でコードに書き、ほかの言語の訳を app/locales/<言語>/messages.po に置く。
 * 言語を足すときは app/lib/i18n/locales.ts と、ここの locales に足す
 */
export default defineConfig({
  sourceLocale: "ja",
  locales: [
    "ja",
    "en",
    "zh-Hant",
    "ko",
    "zh-Hans",
    "ru",
    "es",
    "pt",
    "de",
    "fr",
    "it",
    "id",
    "sv",
    "hi",
    "vi",
    "th",
  ],
  // 日本語・英語以外で訳がない文は英語の訳を出す
  fallbackLocales: { default: "en" },
  catalogs: [
    {
      path: "<rootDir>/app/locales/{locale}/messages",
      include: ["<rootDir>/app"],
      exclude: ["**/node_modules/**", "**/__tests__/**", "**/*.test.*"],
    },
  ],
  // 行番号を残すと、文と関係のない変更でも PO の差分が出る
  format: formatter({ lineNumbers: false }),
  orderBy: "messageId",
  // 言語の設定の外で描いたとき（テストなど）も落ちないように、変換後の useLingui を差し替える
  runtimeConfigModule: {
    useLingui: ["~/lib/i18n/use-lingui", "useLingui"],
  },
})
