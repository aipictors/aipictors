import {
  DEFAULT_LOCALE,
  getLocaleConfig,
  INTERNATIONAL_LOCALE,
  LOCALES,
  PREFIXED_LOCALE_PATTERN,
  type SupportedLocale,
  toLocaleFromPathPrefix,
} from "~/lib/i18n/locales"
import {
  getGuideLocales,
  resolveGuideLocale,
} from "~/lib/guides/guide-summaries"

export type { SupportedLocale }

type LocalePathState = {
  locale: SupportedLocale
  isSensitive: boolean
  remainder: string
}

const normalizeRemainder = (remainder: string) => {
  if (remainder.length === 0 || remainder === "/") {
    return "/"
  }

  return remainder.startsWith("/") ? remainder : `/${remainder}`
}

/**
 * ブラウザの言語設定（Accept-Language）から表示言語を決める。
 * 希望順に見て、対応している言語（app/lib/i18n/locales.ts）のうち先にある方。どれもない海外のブラウザは英語にする。
 * 言語設定を送らない検索エンジンなどは日本語（/en は /en のまま読める）
 */
export const toLocaleFromAcceptLanguage = (
  acceptLanguage: string | null | undefined,
): SupportedLocale => {
  const languages = (acceptLanguage ?? "")
    .toLowerCase()
    .split(",")
    .map((item, index) => {
      const [tag, ...params] = item.trim().split(";")
      const q = params
        .map((param) => param.trim().match(/^q=([\d.]+)$/)?.[1])
        .find((value) => value !== undefined)
      return {
        language: tag.trim(),
        q: q === undefined ? 1 : Number(q),
        index,
      }
    })
    .filter(
      (item) => item.language !== "" && item.language !== "*" && item.q > 0,
    )
    .sort((a, b) => b.q - a.q || a.index - b.index)

  if (languages.length === 0) return DEFAULT_LOCALE
  for (const item of languages) {
    const locale = toLocaleFromLanguageTag(item.language)
    if (locale) return locale
  }
  return INTERNATIONAL_LOCALE
}

/** 繁体字の中国語の地域（台湾・香港・マカオ）。ほかの中国語（zh・zh-CN・zh-SG など）は簡体字 */
const TRADITIONAL_CHINESE_REGIONS = new Set(["tw", "hk", "mo"])

/** ブラウザの言語の古い・別のコード（インドネシア語の in は id の古いコード） */
const LANGUAGE_ALIASES: Record<string, string> = { in: "id" }

const findLocale = (code: string): SupportedLocale | null =>
  LOCALES.find((config) => config.code.toLowerCase() === code)?.code ?? null

/**
 * ブラウザの言語タグ 1 つ（小文字の "ko-kr"・"zh-tw" など）を対応している言語に。対応していなければ null
 */
const toLocaleFromLanguageTag = (tag: string): SupportedLocale | null => {
  const [language, ...subtags] = tag.split("-")
  // 広東語（yue）は香港の人が多いので、地域や文字の指定がなければ繁体字
  if (language === "yue") {
    return findLocale(subtags.includes("hans") ? "zh-hans" : "zh-hant")
  }
  if (language === "zh") {
    if (subtags.includes("hans")) return findLocale("zh-hans")
    const isTraditional =
      subtags.includes("hant") ||
      subtags.some((subtag) => TRADITIONAL_CHINESE_REGIONS.has(subtag))
    return findLocale(isTraditional ? "zh-hant" : "zh-hans")
  }
  return findLocale(LANGUAGE_ALIASES[language] ?? language)
}

export const parseLocalePath = (pathname: string): LocalePathState => {
  const segments = pathname.split("/").filter(Boolean)

  let locale: SupportedLocale = DEFAULT_LOCALE
  let isSensitive = false

  const remainingSegments = [...segments]

  if (remainingSegments[0] === "r") {
    isSensitive = true
    remainingSegments.shift()
  }

  const pathLocale = toLocaleFromPathPrefix(remainingSegments[0])
  if (pathLocale) {
    locale = pathLocale
    remainingSegments.shift()
  }

  if (remainingSegments[0] === "r") {
    isSensitive = true
    remainingSegments.shift()
  }

  const remainder = normalizeRemainder(remainingSegments.join("/"))

  return {
    locale,
    isSensitive,
    remainder,
  }
}

export const buildLocalePath = (locale: SupportedLocale, pathname: string) => {
  const { isSensitive, remainder } = parseLocalePath(pathname)

  const segments: string[] = []

  const { pathPrefix } = getLocaleConfig(locale)
  if (pathPrefix) {
    segments.push(pathPrefix)
  }

  if (isSensitive) {
    segments.push("r")
  }

  if (remainder !== "/") {
    segments.push(...remainder.slice(1).split("/"))
  }

  return segments.length > 0 ? `/${segments.join("/")}` : "/"
}

export const normalizeLocalePath = (pathname: string) => {
  const { locale } = parseLocalePath(pathname)
  return buildLocalePath(locale, pathname)
}

export const getPathLocale = (pathname: string): SupportedLocale => {
  return parseLocalePath(pathname).locale
}

/** URL の言語の接頭辞（"/en"）。接頭辞のない言語は空 */
export const toLocalePathPrefix = (locale: SupportedLocale) => {
  const { pathPrefix } = getLocaleConfig(locale)
  return pathPrefix ? `/${pathPrefix}` : ""
}

/**
 * canonical に残すクエリ（並び替え・絞り込み・トラッキング用のクエリは外して、
 * 同じ内容の URL を 1 つにまとめる）。ページ番号だけは別の内容なので残す。
 */
const toCanonicalSearch = (search: string, pathname = "") => {
  // 作品ページには一覧のページ番号がないので、?page= も外す
  if (
    new RegExp(
      String.raw`^\/(?:${PREFIXED_LOCALE_PATTERN}\/)?(?:r\/)?posts\/(?:\d+|[0-9a-f]{8}-[0-9a-f-]{27})\/?$`,
      "i",
    ).test(pathname)
  ) {
    return ""
  }
  // ジャンルの入口は ?page= でもサーバーの HTML が同じ（ページ送りは画面で読む）ので 1 つにまとめる
  if (
    new RegExp(
      String.raw`^\/(?:${PREFIXED_LOCALE_PATTERN}\/)?posts\/(?:2d|2\.5d|3d)\/?$`,
    ).test(pathname)
  ) {
    return ""
  }
  const params = new URLSearchParams(search)
  // マーケットの商品一覧（market.aipictors.com/items）は、カテゴリとタグごとの一覧を別のページとして残す
  if (
    new RegExp(String.raw`^\/(?:${PREFIXED_LOCALE_PATTERN}\/)?items\/?$`).test(
      pathname,
    )
  ) {
    const kept = new URLSearchParams()
    const category = params.get("category")
    const tag = params.get("tag")
    if (category && /^[A-Z]+$/.test(category)) kept.set("category", category)
    if (tag) kept.set("tag", tag)
    const query = kept.toString()
    return query ? `?${query}` : ""
  }
  const page = Number.parseInt(params.get("page") ?? "", 10)
  const pageQuery = Number.isFinite(page) && page > 0 ? `page=${page}` : ""
  // イベント一覧は開催予定・終了で別の一覧なので残す（終了したイベントも検索に残す）
  const eventStatus = params.get("status")
  if (
    new RegExp(String.raw`^\/(?:${PREFIXED_LOCALE_PATTERN}\/)?events\/?$`).test(
      pathname,
    ) &&
    (eventStatus === "UPCOMING" || eventStatus === "ENDED")
  ) {
    return `?status=${eventStatus}${pageQuery ? `&${pageQuery}` : ""}`
  }
  return pageQuery ? `?${pageQuery}` : ""
}

/**
 * 全年齢版と同じ内容の R18 のページ（canonical を全年齢版にまとめる）
 * 画像生成は /r/generation でも同じ画面なので、検索の評価を /generation に集める
 */
const SENSITIVE_ALIAS_PATHS = new Set(["/generation"])

/**
 * 日本語だけのページ（文言を訳していない過去のイベントの特設ページと、日本語の版しかない解説記事）。ほかの言語の URL でも開けるが、
 * canonical は日本語の URL にし、hreflang でほかの言語版を案内しない（サイトマップも日本語だけ）
 */
const JA_ONLY_PATH =
  /^\/events\/(?:aipictors-3rd-anniversary|wakiaiai4|halloween-2024|halloween-2025|vtuber-valentain-2025|blendai|ai-idol-project)(?:\/|$)/

const GUIDE_PATH = /^\/guides(?:\/([^/]+))?\/?$/

/**
 * 解説記事と一覧（/guides）の、本文のある言語。解説記事のページでなければ undefined
 */
const getGuidePathLocales = (pathname: string) => {
  const { isSensitive, remainder } = parseLocalePath(pathname)
  if (isSensitive) return undefined
  const match = GUIDE_PATH.exec(remainder)
  if (!match) return undefined
  return { slug: match[1], locales: getGuideLocales(match[1]) }
}

export const isJaOnlyPath = (pathname: string) => {
  const { isSensitive, remainder } = parseLocalePath(pathname)
  if (isSensitive) return false
  if (JA_ONLY_PATH.test(remainder)) return true
  const guide = getGuidePathLocales(pathname)
  return guide !== undefined && guide.locales.length <= 1
}

/**
 * 2 つ以上の言語の版がある解説記事と一覧（/guides）。
 * 版のある言語の URL を検索に載せ（canonical は自分）、hreflang は版のある言語どうし（x-default は英語）。
 * 版のない言語の URL は英語（なければ日本語）の本文を出し、canonical をそちらにする
 */
export const isMultilingualGuidePath = (pathname: string) =>
  (getGuidePathLocales(pathname)?.locales.length ?? 0) > 1

/**
 * 検索に載せる言語がページの種類で決まっているもの（解説記事は版のある言語）。
 * 決まっていなければ undefined
 */
export const getFixedIndexedLocales = (
  pathname: string,
): readonly SupportedLocale[] | undefined => {
  const guide = getGuidePathLocales(pathname)
  return guide && guide.locales.length > 1 ? guide.locales : undefined
}

/**
 * 作品の詳細ページ（/posts/:id、/r/posts/:id）。言語版はタイトルの訳がある言語だけ検索に載せる
 * （app/utils/content-locale-index.ts）。hreflang・サイトマップには、ページ（loader）が
 * 載せる言語を渡したときだけ出す
 */
const WORK_DETAIL_PATH =
  /^\/posts\/(?:\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i

export const isWorkDetailPath = (pathname: string) =>
  WORK_DETAIL_PATH.test(parseLocalePath(pathname).remainder)

const toCanonicalPath = (pathname: string) => {
  const { locale, isSensitive, remainder } = parseLocalePath(pathname)
  const guide = getGuidePathLocales(pathname)
  if (guide && guide.locales.length > 1) {
    return buildLocalePath(resolveGuideLocale(locale, guide.slug), remainder)
  }
  if (isJaOnlyPath(pathname)) {
    return buildLocalePath("ja", remainder)
  }
  // 古い形の検索 /search/:q は転送せずに描画するので、?tag= の検索と同じ /search にまとめる
  if (/^\/search\/[^/]+$/.test(remainder)) {
    return buildLocalePath(locale, isSensitive ? "/r/search" : "/search")
  }
  if (isSensitive && SENSITIVE_ALIAS_PATHS.has(remainder)) {
    return buildLocalePath(locale, remainder === "/" ? "/" : remainder)
  }
  return normalizeLocalePath(pathname)
}

/**
 * @param indexedLocales そのページの言語版のうち検索に載せるもの（訳のある作品・タグ）。
 * 省略すると検索に載せる全言語。作品の詳細ページは渡したときだけ hreflang を出す
 */
export const buildAlternateLocaleUrls = (
  rawPathname: string,
  siteUrl: string,
  search = "",
  indexedLocales?: readonly SupportedLocale[],
) => {
  const pathname = toCanonicalPath(rawPathname)
  const normalizedSearch = toCanonicalSearch(search ?? "", pathname)
  const toUrl = (locale: SupportedLocale) =>
    `${siteUrl}${buildLocalePath(locale, pathname)}${normalizedSearch}`
  const pageLocales = getFixedIndexedLocales(pathname) ?? indexedLocales
  const alternates = buildLocaleAlternates(toUrl, pageLocales)
  const { locale } = parseLocalePath(rawPathname)

  return {
    /** 日本語だけのページ。hreflang を出さない */
    isJaOnly: isJaOnlyPath(pathname),
    /**
     * 各言語版を hreflang で互いに案内する。日本語だけのページ・載せる言語を渡されていない作品の詳細ページ・
     * 今の言語版が検索に載らないページ（訳のない作品・タグ）・ほかの言語版がないページは出さない
     */
    hasLocaleAlternates:
      !isJaOnlyPath(pathname) &&
      (pageLocales !== undefined || !isWorkDetailPath(pathname)) &&
      (pageLocales === undefined || pageLocales.includes(locale)) &&
      alternates.filter((item) => item.hreflang !== "x-default").length > 1,
    canonical: `${siteUrl}${normalizeLocalePath(pathname)}${normalizedSearch}`,
    /** hreflang に出す各言語版の URL。最後の x-default は対応していない言語の人に出す URL */
    alternates,
  }
}

/**
 * hreflang に出す、各言語版と x-default の URL（ページの <link> とサイトマップで同じものを使う）
 * @param indexedLocales 検索に載せる言語版（省略すると検索に載せる全言語）
 */
export const buildLocaleAlternates = (
  toUrl: (locale: SupportedLocale) => string,
  indexedLocales?: readonly SupportedLocale[],
): { hreflang: string; href: string }[] => {
  // 検索に載せていない言語（isIndexed: false）・訳のない言語版は案内しない
  const locales = LOCALES.filter(
    (locale) =>
      locale.isIndexed &&
      (indexedLocales === undefined || indexedLocales.includes(locale.code)),
  )
  if (locales.length === 0) return []
  // x-default は英語版。英語版を載せないページ（英語の訳のない作品）は最初の言語（日本語）
  const xDefault = locales.some(
    (locale) => locale.code === INTERNATIONAL_LOCALE,
  )
    ? INTERNATIONAL_LOCALE
    : locales[0].code
  return [
    ...locales.map((locale) => ({
      hreflang: locale.hreflang,
      href: toUrl(locale.code),
    })),
    { hreflang: "x-default", href: toUrl(xDefault) },
  ]
}
