/**
 * 表示言語の一覧。URL の接頭辞・hreflang・og:locale・日付などの書式・訳がないときの代わりの言語は、すべてここから決める。
 * 言語を足すときは、ここに 1 行足して画面の文言の訳を用意する（docs/i18n.md）
 */
export const LOCALES = [
  {
    code: "ja",
    /** URL の接頭辞。null は接頭辞なし（/posts/1） */
    pathPrefix: null,
    /** <html lang> と hreflang */
    hreflang: "ja",
    /** og:locale */
    ogLocale: "ja_JP",
    /** Intl（日付・数の書式）に渡すロケール */
    intlLocale: "ja-JP",
    /** 画面の文言・投稿者の文に訳がないときに使う言語（順に探す） */
    fallbacks: [],
  },
  {
    code: "en",
    pathPrefix: "en",
    hreflang: "en",
    ogLocale: "en_US",
    intlLocale: "en-US",
    fallbacks: [],
  },
] as const satisfies readonly LocaleDefinition[]

type LocaleDefinition = {
  code: string
  pathPrefix: string | null
  hreflang: string
  ogLocale: string
  intlLocale: string
  fallbacks: readonly string[]
}

export type SupportedLocale = (typeof LOCALES)[number]["code"]

export type LocaleConfig = (typeof LOCALES)[number]

/** URL に接頭辞がないときの言語 */
export const DEFAULT_LOCALE: SupportedLocale = "ja"

/**
 * 対応していない言語のブラウザに出す言語・hreflang の x-default。日本語より英語の方が読める人が多い。
 * 日本語・英語以外の言語では、投稿者の文に訳がなければこの言語の訳を出す
 */
export const INTERNATIONAL_LOCALE: SupportedLocale = "en"

export const isSupportedLocale = (
  value: string | null | undefined,
): value is SupportedLocale => LOCALES.some((locale) => locale.code === value)

/** 文字列の言語コード（I18n の locale など）を対応している言語に。対応していなければ日本語 */
export const toSupportedLocale = (
  value: string | null | undefined,
): SupportedLocale => (isSupportedLocale(value) ? value : DEFAULT_LOCALE)

export const getLocaleConfig = (locale: SupportedLocale): LocaleConfig =>
  LOCALES.find((item) => item.code === locale) ?? LOCALES[0]

/** URL の接頭辞（"en" など）から言語。接頭辞でなければ null */
export const toLocaleFromPathPrefix = (
  segment: string | undefined,
): SupportedLocale | null => {
  if (segment === undefined) return null
  // /ja/… は接頭辞なしの URL へ移す（app/utils/check-locale-redirect.ts）ので、言語の指定として読む
  if (segment === DEFAULT_LOCALE) return DEFAULT_LOCALE
  return LOCALES.find((item) => item.pathPrefix === segment)?.code ?? null
}
