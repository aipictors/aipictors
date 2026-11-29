/**
 * 画面の言語の一覧。言語を足すときはここに 1 行足し、`bun run i18n:extract` → 翻訳（app/i18n/README.md）。
 *
 * - 日本語と英語の文はコードの `t("日本語", "English")` にある。ほかの言語は app/i18n/catalogs/<code>.json
 * - 投稿者が書いた内容（作品タイトル・タグなど）は、日本語以外の画面では英語の欄（enTitle など）を出す
 */
export const LOCALES = [
  {
    code: "ja",
    hreflang: "ja",
    intl: "ja-JP",
    ogLocale: "ja_JP",
    nativeName: "日本語",
  },
  {
    code: "en",
    hreflang: "en",
    intl: "en-US",
    ogLocale: "en_US",
    nativeName: "English",
  },
  {
    code: "zh-hans",
    hreflang: "zh-Hans",
    intl: "zh-CN",
    ogLocale: "zh_CN",
    nativeName: "简体中文",
  },
  {
    code: "zh-hant",
    hreflang: "zh-Hant",
    intl: "zh-TW",
    ogLocale: "zh_TW",
    nativeName: "繁體中文",
  },
  {
    code: "ko",
    hreflang: "ko",
    intl: "ko-KR",
    ogLocale: "ko_KR",
    nativeName: "한국어",
  },
  {
    code: "ru",
    hreflang: "ru",
    intl: "ru-RU",
    ogLocale: "ru_RU",
    nativeName: "Русский",
  },
  {
    code: "es",
    hreflang: "es",
    intl: "es-419",
    ogLocale: "es_LA",
    nativeName: "Español",
  },
  {
    code: "pt",
    hreflang: "pt",
    intl: "pt-BR",
    ogLocale: "pt_BR",
    nativeName: "Português",
  },
  {
    code: "de",
    hreflang: "de",
    intl: "de-DE",
    ogLocale: "de_DE",
    nativeName: "Deutsch",
  },
  {
    code: "fr",
    hreflang: "fr",
    intl: "fr-FR",
    ogLocale: "fr_FR",
    nativeName: "Français",
  },
  {
    code: "it",
    hreflang: "it",
    intl: "it-IT",
    ogLocale: "it_IT",
    nativeName: "Italiano",
  },
  {
    code: "id",
    hreflang: "id",
    intl: "id-ID",
    ogLocale: "id_ID",
    nativeName: "Bahasa Indonesia",
  },
  {
    code: "sv",
    hreflang: "sv",
    intl: "sv-SE",
    ogLocale: "sv_SE",
    nativeName: "Svenska",
  },
  {
    code: "hi",
    hreflang: "hi",
    intl: "hi-IN",
    ogLocale: "hi_IN",
    nativeName: "हिन्दी",
  },
] as const

export type SupportedLocale = (typeof LOCALES)[number]["code"]

export type LocaleInfo = (typeof LOCALES)[number]

export const LOCALE_CODES: readonly SupportedLocale[] = LOCALES.map(
  (locale) => locale.code,
)

/** 翻訳ファイル（catalogs）を読む言語。日本語と英語はコードにある */
export const CATALOG_LOCALES: readonly SupportedLocale[] = LOCALE_CODES.filter(
  (code) => code !== "ja" && code !== "en",
)

const LOCALE_SET: ReadonlySet<string> = new Set(LOCALE_CODES)

export const isSupportedLocale = (value: unknown): value is SupportedLocale =>
  typeof value === "string" && LOCALE_SET.has(value)

export const getLocaleInfo = (locale: SupportedLocale): LocaleInfo =>
  LOCALES.find((item) => item.code === locale) ?? LOCALES[0]

/** URL の先頭に付く言語（/en/… /ko/…）。正規表現の一部に使う（コードは英小文字と - だけ） */
export const LOCALE_PREFIX_PATTERN = LOCALE_CODES.filter(
  (code) => code !== "ja",
).join("|")
