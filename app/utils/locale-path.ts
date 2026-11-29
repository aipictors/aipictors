import {
  isSupportedLocale,
  LOCALE_CODES,
  LOCALE_PREFIX_PATTERN,
  LOCALES,
  type SupportedLocale,
} from "~/i18n/locales"

export type { SupportedLocale } from "~/i18n/locales"

type LocalePathState = {
  locale: SupportedLocale
  isSensitive: boolean
  remainder: string
}

/** パスの先頭の言語（/en /ko など）にあう正規表現の一部 */
const LOCALE_SEGMENT = `(?:${LOCALE_PREFIX_PATTERN})`

/**
 * 「/言語/」があってもなくてもよい、の正規表現（先頭の ^ のあとに置く）。
 * 例: new RegExp(`^${OPTIONAL_LOCALE_PREFIX}/posts/\\d+$`)
 */
export const OPTIONAL_LOCALE_PREFIX = `(?:/${LOCALE_SEGMENT})?`

/** OPTIONAL_LOCALE_PREFIX に /ja も含めたもの（/ja/… は言語なしの URL へ転送される） */
export const OPTIONAL_ANY_LOCALE_PREFIX = `(?:/(?:ja|${LOCALE_PREFIX_PATTERN}))?`

/** 先頭の言語（/ja・/en・/ko …）。外すときに使う: pathname.replace(ANY_LOCALE_PATH, "") */
export const ANY_LOCALE_PATH = new RegExp(
  `^/(?:ja|${LOCALE_PREFIX_PATTERN})(?=/|$)`,
)

/** 日本語以外の言語の URL（/en、/ko/… など）か */
export const FOREIGN_LOCALE_PATH = new RegExp(`^/${LOCALE_SEGMENT}(?=/|$)`)

/** params.lang など、URL の言語の部分を言語にする（ないとき・知らない値は日本語） */
export const toLocale = (value: string | null | undefined): SupportedLocale =>
  isSupportedLocale(value) ? value : "ja"

/** 日本語以外の画面か（投稿者が書いた内容は英語の欄を出す・英語の文を元にする） */
export const isForeignLocale = (locale: SupportedLocale) => locale !== "ja"

/**
 * 投稿者が書いた内容・英語の文を使うかを決める言語。日本語以外の画面はすべて英語の内容を使う
 * （作品タイトルなどは日本語と英語しかないため）
 */
export const toContentLang = (
  value: SupportedLocale | string | null | undefined,
): "ja" | "en" => (toLocale(value) === "ja" ? "ja" : "en")

/** URL の先頭に付ける言語（日本語は付けない） */
export const localePrefix = (locale: SupportedLocale) =>
  locale === "ja" ? "" : `/${locale}`

/**
 * ブラウザの言語設定（Accept-Language）から表示言語を決める。
 * Cloudflare の Transform Rules（services/edge-snippets/README.md）と同じ決め方にする
 * （配信のキャッシュは、ここと Transform Rules の結果が同じときだけ保存する）。
 *
 * 1. 先頭がサイトの言語（zh-TW・zh-HK は繁体字、ほかの zh は簡体字）ならその言語
 * 2. 日本語を含まない海外のブラウザは英語
 * 3. 言語設定を送らない検索エンジンなどは日本語（/en・/ko などは URL のまま読める）
 */
export const toLocaleFromAcceptLanguage = (
  acceptLanguage: string | null | undefined,
): SupportedLocale => {
  const header = (acceptLanguage ?? "").toLowerCase().trim()
  if (header === "*") return "ja"
  if (/^zh-(?:tw|hk|mo|hant)/.test(header)) return "zh-hant"
  if (header.startsWith("zh")) return "zh-hans"
  const two = header.slice(0, 2)
  if (two !== "ja" && two !== "zh" && isSupportedLocale(two)) {
    return two
  }
  if (header.length > 0 && !header.includes("ja")) return "en"
  return "ja"
}

const normalizeRemainder = (remainder: string) => {
  if (remainder.length === 0 || remainder === "/") {
    return "/"
  }

  return remainder.startsWith("/") ? remainder : `/${remainder}`
}

export const parseLocalePath = (pathname: string): LocalePathState => {
  const segments = pathname.split("/").filter(Boolean)

  let locale: SupportedLocale = "ja"
  let isSensitive = false

  const remainingSegments = [...segments]

  if (remainingSegments[0] === "r") {
    isSensitive = true
    remainingSegments.shift()
  }

  if (isSupportedLocale(remainingSegments[0])) {
    locale = remainingSegments[0]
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

  if (locale !== "ja") {
    segments.push(locale)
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

const POSTS_DETAIL_PATH = new RegExp(
  `^${OPTIONAL_LOCALE_PREFIX}(?:/r)?/posts/(?:\\d+|[0-9a-f]{8}-[0-9a-f-]{27})/?$`,
  "i",
)
const GENRE_ENTRY_PATH = new RegExp(
  `^${OPTIONAL_LOCALE_PREFIX}/posts/(?:2d|2\\.5d|3d)/?$`,
)
const EVENTS_PATH = new RegExp(`^${OPTIONAL_LOCALE_PREFIX}/events/?$`)

/**
 * canonical に残すクエリ（並び替え・絞り込み・トラッキング用のクエリは外して、
 * 同じ内容の URL を 1 つにまとめる）。ページ番号だけは別の内容なので残す。
 */
const toCanonicalSearch = (search: string, pathname = "") => {
  // 作品ページには一覧のページ番号がないので、?page= も外す
  if (POSTS_DETAIL_PATH.test(pathname)) {
    return ""
  }
  // ジャンルの入口は ?page= でもサーバーの HTML が同じ（ページ送りは画面で読む）ので 1 つにまとめる
  if (GENRE_ENTRY_PATH.test(pathname)) {
    return ""
  }
  const params = new URLSearchParams(search)
  const page = Number.parseInt(params.get("page") ?? "", 10)
  const pageQuery = Number.isFinite(page) && page > 0 ? `page=${page}` : ""
  // イベント一覧は開催予定・終了で別の一覧なので残す（終了したイベントも検索に残す）
  const eventStatus = params.get("status")
  if (
    EVENTS_PATH.test(pathname) &&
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
 * 日本語だけのページ（解説記事）。英語の URL でも開けるが、canonical は日本語の URL にし、
 * hreflang で英語版を案内しない
 */
const JA_ONLY_PATH = /^\/guides(?:\/|$)/

export const isJaOnlyPath = (pathname: string) => {
  const { isSensitive, remainder } = parseLocalePath(pathname)
  return !isSensitive && JA_ONLY_PATH.test(remainder)
}

/**
 * 作品の詳細ページ（/posts/:id、/r/posts/:id）。英語の URL は検索に載せない（noindex）ので、
 * hreflang・サイトマップで英語版を案内しない
 */
const WORK_DETAIL_PATH =
  /^\/posts\/(?:\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i

export const isWorkDetailPath = (pathname: string) =>
  WORK_DETAIL_PATH.test(parseLocalePath(pathname).remainder)

const toCanonicalPath = (pathname: string) => {
  const { locale, isSensitive, remainder } = parseLocalePath(pathname)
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

export const buildAlternateLocaleUrls = (
  rawPathname: string,
  siteUrl: string,
  search = "",
) => {
  const pathname = toCanonicalPath(rawPathname)
  const normalizedSearch = toCanonicalSearch(search ?? "", pathname)
  const toUrl = (locale: SupportedLocale) =>
    `${siteUrl}${buildLocalePath(locale, pathname)}${normalizedSearch}`

  return {
    /** 日本語だけのページ。hreflang を出さない */
    isJaOnly: isJaOnlyPath(pathname),
    /** 各言語版を hreflang で互いに案内する（日本語だけのページ・作品の詳細ページは出さない） */
    hasLocaleAlternates: !isJaOnlyPath(pathname) && !isWorkDetailPath(pathname),
    canonical: `${siteUrl}${normalizeLocalePath(pathname)}${normalizedSearch}`,
    ja: toUrl("ja"),
    en: toUrl("en"),
    /** hreflang の一覧（全言語） */
    alternates: LOCALES.map((locale) => ({
      hreflang: locale.hreflang,
      href: toUrl(locale.code),
    })),
    // 対応していない言語の人に出す URL。日本語より英語の方が読める人が多い
    xDefault: toUrl("en"),
  }
}

export { LOCALE_CODES }
