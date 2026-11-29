import { readFileSync } from "node:fs"
import { join } from "node:path"
import { type I18n, setupI18n } from "@lingui/core"
import { compileMessage } from "@lingui/message-utils/compileMessage"
import { generateMessageId } from "@lingui/message-utils/generateMessageId"
import { parsePo } from "pofile-ts"
import type { SupportedLocale } from "~/lib/i18n/locales"

/**
 * テスト用: app/locales/<言語>/messages.po の訳で描く I18n
 * （ビルドの訳のファイルを読まずに、PO から直接作る）
 */
export const createCatalogI18n = (locale: SupportedLocale): I18n => {
  const po = parsePo(
    readFileSync(
      join(import.meta.dir, `../../../locales/${locale}/messages.po`),
      "utf8",
    ),
  )
  const i18n = setupI18n()
  i18n.setMessagesCompiler(compileMessage)
  i18n.load(
    locale,
    Object.fromEntries(
      po.items
        .filter((item) => item.msgstr[0])
        .map((item) => [
          generateMessageId(item.msgid, item.msgctxt ?? undefined),
          item.msgstr[0],
        ]),
    ),
  )
  i18n.activate(locale)
  return i18n
}
