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
    /**
     * 検索に載せるか。false の言語は noindex にして、hreflang・サイトマップに出さない
     * （訳を確かめてから true にする。docs/i18n.md の段階 4）
     */
    isIndexed: true,
    /** 言語の切り替えのメニューに出す名前（その言語での名前） */
    nativeName: "日本語",
  },
  {
    code: "en",
    pathPrefix: "en",
    hreflang: "en",
    ogLocale: "en_US",
    intlLocale: "en-US",
    fallbacks: [],
    isIndexed: true,
    nativeName: "English",
  },
  {
    code: "zh-Hant",
    pathPrefix: "zh-hant",
    hreflang: "zh-Hant",
    ogLocale: "zh_TW",
    intlLocale: "zh-TW",
    fallbacks: ["en"],
    isIndexed: false,
    nativeName: "繁體中文",
  },
  {
    code: "ko",
    pathPrefix: "ko",
    hreflang: "ko",
    ogLocale: "ko_KR",
    intlLocale: "ko-KR",
    fallbacks: ["en"],
    isIndexed: false,
    nativeName: "한국어",
  },
  {
    code: "zh-Hans",
    pathPrefix: "zh-hans",
    hreflang: "zh-Hans",
    ogLocale: "zh_CN",
    intlLocale: "zh-CN",
    fallbacks: ["en"],
    isIndexed: false,
    nativeName: "简体中文",
  },
  {
    code: "ru",
    pathPrefix: "ru",
    hreflang: "ru",
    ogLocale: "ru_RU",
    intlLocale: "ru-RU",
    fallbacks: ["en"],
    isIndexed: false,
    nativeName: "Русский",
  },
  {
    code: "es",
    pathPrefix: "es",
    hreflang: "es",
    ogLocale: "es_ES",
    intlLocale: "es-ES",
    fallbacks: ["en"],
    isIndexed: false,
    nativeName: "Español",
  },
  {
    code: "pt",
    pathPrefix: "pt",
    hreflang: "pt-BR",
    ogLocale: "pt_BR",
    intlLocale: "pt-BR",
    fallbacks: ["en"],
    isIndexed: false,
    nativeName: "Português",
  },
  {
    code: "de",
    pathPrefix: "de",
    hreflang: "de",
    ogLocale: "de_DE",
    intlLocale: "de-DE",
    fallbacks: ["en"],
    isIndexed: false,
    nativeName: "Deutsch",
  },
  {
    code: "fr",
    pathPrefix: "fr",
    hreflang: "fr",
    ogLocale: "fr_FR",
    intlLocale: "fr-FR",
    fallbacks: ["en"],
    isIndexed: false,
    nativeName: "Français",
  },
  {
    code: "it",
    pathPrefix: "it",
    hreflang: "it",
    ogLocale: "it_IT",
    intlLocale: "it-IT",
    fallbacks: ["en"],
    isIndexed: false,
    nativeName: "Italiano",
  },
  {
    code: "id",
    pathPrefix: "id",
    hreflang: "id",
    ogLocale: "id_ID",
    intlLocale: "id-ID",
    fallbacks: ["en"],
    isIndexed: false,
    nativeName: "Bahasa Indonesia",
  },
  {
    code: "sv",
    pathPrefix: "sv",
    hreflang: "sv",
    ogLocale: "sv_SE",
    intlLocale: "sv-SE",
    fallbacks: ["en"],
    isIndexed: false,
    nativeName: "Svenska",
  },
  {
    code: "hi",
    pathPrefix: "hi",
    hreflang: "hi",
    ogLocale: "hi_IN",
    intlLocale: "hi-IN",
    fallbacks: ["en"],
    isIndexed: false,
    nativeName: "हिन्दी",
  },
  {
    code: "vi",
    pathPrefix: "vi",
    hreflang: "vi",
    ogLocale: "vi_VN",
    intlLocale: "vi-VN",
    fallbacks: ["en"],
    isIndexed: false,
    nativeName: "Tiếng Việt",
  },
  {
    code: "th",
    pathPrefix: "th",
    hreflang: "th",
    ogLocale: "th_TH",
    intlLocale: "th-TH",
    fallbacks: ["en"],
    isIndexed: false,
    nativeName: "ไทย",
  },
] as const satisfies readonly LocaleDefinition[]

type LocaleDefinition = {
  code: string
  pathPrefix: string | null
  hreflang: string
  ogLocale: string
  intlLocale: string
  fallbacks: readonly string[]
  isIndexed: boolean
  nativeName: string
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

/** URL の言語（params.lang）か言語コードを対応している言語に。対応していない値・接頭辞のない URL は日本語 */
export const toLocaleFromLang = (
  lang: string | null | undefined,
): SupportedLocale =>
  isSupportedLocale(lang)
    ? lang
    : (toLocaleFromPathPrefix(lang ?? undefined) ?? DEFAULT_LOCALE)

/**
 * 日本語と英語の 2 つで持つ値（meta の文・投稿者の文・API の日英の値）で、英語の方を出す言語か。
 * 日本語以外の言語はすべて英語を出す（docs/i18n.md）
 */
export const usesEnglishContent = (lang: string | null | undefined) =>
  toLocaleFromLang(lang) !== DEFAULT_LOCALE

/** 検索に載せる言語か（false の言語は noindex にして、hreflang・サイトマップに出さない） */
export const isIndexedLocale = (locale: SupportedLocale) =>
  getLocaleConfig(locale).isIndexed

/** 検索に載せていない言語の robots */
export const UNINDEXED_LOCALE_ROBOTS = "noindex, follow"

/**
 * パスの先頭の言語の接頭辞にあたる正規表現の部分（"(?:ja|en|zh-hant|ko|…)"）。
 * 正規表現で URL を見分けるときに、言語を直接書かずにここから作る
 */
export const LOCALE_PREFIX_PATTERN = `(?:${[
  DEFAULT_LOCALE,
  ...LOCALES.flatMap((item) => (item.pathPrefix ? [item.pathPrefix] : [])),
].join("|")})`

/** 接頭辞のある言語（日本語以外）の部分だけ（"(?:en|zh-hant|ko|…)"） */
export const PREFIXED_LOCALE_PATTERN = `(?:${LOCALES.flatMap((item) =>
  item.pathPrefix ? [item.pathPrefix] : [],
).join("|")})`
