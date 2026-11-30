import { join } from "node:path"
import { generateMessageId } from "@lingui/message-utils/generateMessageId"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import type { SupportedLocale } from "~/lib/i18n/locales"
import { readPo } from "../i18n/po-file"

/**
 * テストで訳のファイル（app/locales/<言語>/messages.po）をその言語の I18n に読み込む。
 * 本番は Vite の import.meta.glob で読むが、bun test では使えないので PO を直接読む。
 * 訳がない文は英語（fallbackLocales）で埋める
 */
export const loadLinguiCatalogForTest = (locale: SupportedLocale) => {
  const poPath = (code: string) =>
    join(import.meta.dir, "..", "..", "app", "locales", code, "messages.po")
  const messages: Record<string, string> = {}
  const codes = locale === "en" ? ["en"] : ["en", locale]
  for (const code of codes) {
    for (const entry of readPo(poPath(code))) {
      if (entry.obsolete || entry.msgstr === "") continue
      messages[generateMessageId(entry.msgid, entry.context ?? undefined)] =
        entry.msgstr
    }
  }
  getLinguiI18n(locale).load(locale, messages)
}
