import type { SupportedLocale } from "~/i18n/locales"
import { messageId } from "~/i18n/message-id"

/**
 * 日本語・英語以外の言語の文。コードの t("日本語", "English") を、翻訳ファイル（app/i18n/catalogs/<code>.json）から引く。
 * 訳がない文は英語を出す。
 *
 * 翻訳ファイルは言語ごとに 1 つで、その言語の画面を開いた人だけが読む（app/i18n/catalog-loader.ts）。
 * 読み込んだものはモジュールの変数に置き、サーバーでは同じ isolate のリクエストで使い回す（言語ごとに中身は同じ）。
 */
type Catalog = Readonly<Record<string, string>>

const catalogs = new Map<SupportedLocale, Catalog>()
const listeners = new Set<() => void>()

export const getCatalog = (locale: SupportedLocale): Catalog | undefined =>
  catalogs.get(locale)

export const hasCatalog = (locale: SupportedLocale) => catalogs.has(locale)

export const setCatalog = (locale: SupportedLocale, catalog: Catalog) => {
  catalogs.set(locale, catalog)
  for (const listener of listeners) listener()
}

export const subscribeCatalogs = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

type PendingTemplate = { id: string; text: string; values: unknown[] }

/** 直前に作った変数入りの英語の文（i18nTemplate → すぐ後の t で使う） */
let pendingTemplate: PendingTemplate | null = null

/**
 * 変数入りの英語の文 t("…", `…${x}…`) に、ビルドで付けるタグ（scripts/i18n/vite-plugin.ts）。
 * 文字列はそのまま返し、ID と変数の値を覚えておく。t は引数を全部作った直後に呼ばれるので、
 * その t がここで覚えたものを使う（間に別の処理は入らない）
 */
export const i18nTemplate =
  (id: string) =>
  (strings: TemplateStringsArray, ...values: unknown[]): string => {
    let text = strings[0] ?? ""
    for (let i = 0; i < values.length; i++) {
      text += String(values[i]) + (strings[i + 1] ?? "")
    }
    pendingTemplate = { id, text, values }
    return text
  }

/** 訳の {0} {1}… を値にする */
export const interpolate = (translation: string, values: readonly unknown[]) =>
  translation.replace(/\{(\d+)\}/g, (_, index: string) => {
    const value = values[Number(index)]
    return value === undefined || value === null ? "" : String(value)
  })

/**
 * 画面の言語の文を返す。日本語・英語はコードの文、ほかの言語は翻訳ファイルの訳（なければ英語）
 */
export const translate = (
  locale: SupportedLocale,
  jaText: string,
  enText?: string,
): string => {
  const template = pendingTemplate
  pendingTemplate = null
  if (locale === "ja") return jaText
  if (locale === "en") return enText ?? jaText
  const catalog = catalogs.get(locale)
  if (template !== null && enText !== undefined && template.text === enText) {
    const translation = catalog?.[template.id]
    return translation === undefined
      ? enText
      : interpolate(translation, template.values)
  }
  if (catalog === undefined) return enText ?? jaText
  return catalog[messageId(jaText, enText ?? "")] ?? enText ?? jaText
}
