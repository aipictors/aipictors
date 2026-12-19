import { DEFAULT_LOCALE } from "~/lib/i18n/locales"

/**
 * お知らせ（microCMS は日本語だけ）のほかの言語の版。
 * R2（assets.aipictors.com）の releases/i18n/ に置く:
 * - <お知らせの id>/<言語>.json … { title, description（Markdown）, thumbnailUrl? }（本文の画像も言語ごとの URL にしておく）
 * - index.<言語>.json … { [お知らせの id]: { title, excerpt?, coverUrl? } }（一覧・トップのカード用）
 * その言語の版がなければ英語の版、それもなければ日本語のまま（タイトルが「日本語 / English」なら英語の部分）
 */
const RELEASE_I18N_BASE_URL = "https://assets.aipictors.com/releases/i18n"

export type ReleaseTranslation = {
  title: string
  description: string
  thumbnailUrl?: string | null
}

export type ReleaseTitleIndex = Record<
  string,
  { title: string; excerpt?: string | null; coverUrl?: string | null }
>

const FETCH_TIMEOUT_MS = 2500

const fetchJson = async (url: string): Promise<unknown> => {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      // 拠点に 5 分置く（訳を差し替えても数分で反映）
      cf: { cacheTtl: 300, cacheEverything: true },
    } as RequestInit)
    if (!response.ok) return null
    return await response.json()
  } catch {
    return null
  }
}

const isTranslation = (value: unknown): value is ReleaseTranslation =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as ReleaseTranslation).title === "string" &&
  typeof (value as ReleaseTranslation).description === "string"

/** 訳を探す順（その言語 → 英語）。日本語は訳を使わない */
const toLookupLocales = (locale: string) =>
  locale === DEFAULT_LOCALE ? [] : locale === "en" ? ["en"] : [locale, "en"]

export async function fetchReleaseTranslation(
  id: string,
  locale: string,
): Promise<ReleaseTranslation | null> {
  for (const lookup of toLookupLocales(locale)) {
    const value = await fetchJson(
      `${RELEASE_I18N_BASE_URL}/${encodeURIComponent(id)}/${lookup}.json`,
    )
    if (isTranslation(value)) return value
  }
  return null
}

const indexCache = new Map<
  string,
  { expiresAt: number; value: ReleaseTitleIndex }
>()
const INDEX_CACHE_MS = 60 * 1000

/** 一覧・トップのカード用のタイトルの表（その言語の表に英語の表を重ねたもの） */
export async function fetchReleaseTitleIndex(
  locale: string,
): Promise<ReleaseTitleIndex> {
  const lookups = toLookupLocales(locale)
  if (lookups.length === 0) return {}
  const cached = indexCache.get(locale)
  if (cached !== undefined && cached.expiresAt > Date.now()) {
    return cached.value
  }
  const tables = await Promise.all(
    lookups.map((lookup) =>
      fetchJson(`${RELEASE_I18N_BASE_URL}/index.${lookup}.json`),
    ),
  )
  const value: ReleaseTitleIndex = {}
  // 英語を先に入れて、その言語で上書きする
  for (const table of [...tables].reverse()) {
    if (typeof table !== "object" || table === null) continue
    for (const [id, entry] of Object.entries(table)) {
      if (typeof entry?.title === "string") value[id] = entry
    }
  }
  indexCache.set(locale, { expiresAt: Date.now() + INDEX_CACHE_MS, value })
  return value
}

const JAPANESE_PATTERN = /[぀-ヿ㐀-鿿]/

/**
 * 訳のないお知らせのタイトル。日本語以外では「日本語 / English」の英語の部分を出す（なければそのまま）
 */
export const toFallbackReleaseTitle = (title: string, locale: string) => {
  if (locale === DEFAULT_LOCALE) return title
  const separatorIndex = title.lastIndexOf(" / ")
  if (separatorIndex === -1) return title
  const english = title.slice(separatorIndex + 3).trim()
  return english.length > 0 && !JAPANESE_PATTERN.test(english) ? english : title
}

/** 一覧・トップのお知らせのタイトルをその言語にする */
export const localizeReleaseTitle = (
  release: { id: string; title: string },
  locale: string,
  index: ReleaseTitleIndex,
) => index[release.id]?.title ?? toFallbackReleaseTitle(release.title, locale)

/** 一覧のカード（タイトル・冒頭・表紙）をその言語にする */
export const localizeReleaseCard = <
  T extends {
    id: string
    title: string
    excerpt: string
    coverUrl: string | null
  },
>(
  card: T,
  locale: string,
  index: ReleaseTitleIndex,
): T => {
  const entry = index[card.id]
  if (entry === undefined) {
    return { ...card, title: toFallbackReleaseTitle(card.title, locale) }
  }
  return {
    ...card,
    title: entry.title,
    excerpt: entry.excerpt ?? card.excerpt,
    coverUrl: entry.coverUrl ?? card.coverUrl,
  }
}
