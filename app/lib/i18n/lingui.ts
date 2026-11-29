import { type I18n, type Messages, setupI18n } from "@lingui/core"
import { compileMessage } from "@lingui/message-utils/compileMessage"
import {
  DEFAULT_LOCALE,
  type SupportedLocale,
  toLocaleFromPathPrefix,
} from "~/lib/i18n/locales"

/**
 * 画面の文言（Lingui）の言語ごとの設定。
 *
 * - 日本語は元の文がコードに残っている（vite.config.ts の descriptorFields: "message"）ので、訳のファイルを読まない
 * - ほかの言語は app/locales/<言語>/messages.po を、その言語のページを開いたときにだけ読む
 * - 言語ごとに I18n を 1 つ作って使い回す。1 つの I18n の言語は変えないので、
 *   Workers で同時に描画している別の言語のリクエストと混ざらない
 */

const loadedMessages = new Map<SupportedLocale, Messages>()
const instances = new Map<SupportedLocale, I18n>()

/** 元の文（日本語）や訳のない文を、表示のたびに解釈し直さないように覚えておく */
const compiledCache = new Map<string, ReturnType<typeof compileMessage>>()
const compileWithCache = (message: string) => {
  let compiled = compiledCache.get(message)
  if (compiled === undefined) {
    compiled = compileMessage(message)
    compiledCache.set(message, compiled)
  }
  return compiled
}

/** その言語の訳を読み終えているか（日本語は読まなくてよい） */
export const isLinguiCatalogReady = (locale: SupportedLocale) =>
  locale === DEFAULT_LOCALE || loadedMessages.has(locale)

/**
 * その言語の訳を読む。描画の前（entry.server.tsx・entry.client.tsx）と、
 * 画面の中で言語が変わったとき（I18nProvider）に呼ぶ
 */
export async function loadLinguiCatalog(locale: SupportedLocale) {
  if (isLinguiCatalogReady(locale)) return
  const { loadCatalogMessages } = await import("~/lib/i18n/lingui-catalogs")
  const messages = await loadCatalogMessages(locale)
  loadedMessages.set(locale, messages)
  // 訳を読む前に作った I18n（訳がなく元の文を出していた）は作り直す
  instances.delete(locale)
}

/** その言語の I18n。訳を読んでいなければ元の文（日本語）を出す */
export function getLinguiI18n(locale: SupportedLocale): I18n {
  const cached = instances.get(locale)
  if (cached) return cached
  const i18n = setupI18n()
  i18n.setMessagesCompiler(compileWithCache)
  i18n.load(locale, loadedMessages.get(locale) ?? {})
  i18n.activate(locale)
  instances.set(locale, i18n)
  return i18n
}

/**
 * meta・loader など hook を使えないところで使う I18n。ルートの言語の接頭辞（params.lang）から決める。
 * 訳はページを描画する前に読んでいる（entry.server.tsx・entry.client.tsx）
 */
export const getLinguiI18nForLang = (lang: string | undefined): I18n =>
  getLinguiI18n(toLocaleFromPathPrefix(lang) ?? DEFAULT_LOCALE)
