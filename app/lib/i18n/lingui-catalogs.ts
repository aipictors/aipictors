import type { Messages } from "@lingui/core"
import type { SupportedLocale } from "~/lib/i18n/locales"

/**
 * 言語ごとの訳のファイル（app/locales/<言語>/messages.po）。
 * @lingui/vite-plugin がビルドのときに解釈済みの形に変えるので、表示のときに訳を解釈し直さない。
 * 言語ごとに別のファイルに分かれ、その言語のページでだけ読む
 */
export async function loadCatalogMessages(
  locale: SupportedLocale,
): Promise<Messages> {
  const catalogs = import.meta.glob<{ messages: Messages }>(
    "../../locales/*/messages.po",
  )
  const load = catalogs[`../../locales/${locale}/messages.po`]
  if (!load) return {}
  const { messages } = await load()
  return messages
}
