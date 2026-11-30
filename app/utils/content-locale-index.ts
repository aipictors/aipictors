import { containsJapanese, createContentText } from "~/hooks/use-content-text"
import {
  DEFAULT_LOCALE,
  INTERNATIONAL_LOCALE,
  LOCALES,
  type SupportedLocale,
} from "~/lib/i18n/locales"
import { isMinorRelatedTag } from "~/utils/sensitive-tag-filter"

/**
 * 投稿者の文（作品のタイトル・タグ名）のページを、どの言語版で検索に載せるか。
 *
 * 訳がなく原文がそのまま出る言語版は、日本語版と同じ作品・タグの重複になるので載せない（noindex にして、
 * hreflang・サイトマップにも出さない）。日本語版は今までどおり載せる。docs/i18n.md の「検索に出す範囲」
 */

type Translation = { readonly locale: string; readonly text: string }

const hasTranslation = (
  translations: readonly Translation[] | null | undefined,
  locale: string,
) =>
  translations?.some(
    (item) => item.locale === locale && item.text.trim().length > 0,
  ) ?? false

/** 検索に載せる言語（LOCALES の順）のうち、条件に合うもの。日本語は必ず入れる */
const pickLocales = (isIndexed: (locale: SupportedLocale) => boolean) =>
  LOCALES.filter(
    (locale) =>
      locale.isIndexed &&
      (locale.code === DEFAULT_LOCALE || isIndexed(locale.code)),
  ).map((locale) => locale.code)

/**
 * 作品の詳細ページを検索に載せる言語。
 * その言語のタイトルの訳がある（API の titleTranslations）か、原文がその言語のもの。
 * 英語は英語のタイトル（enTitle）があるものも載せる
 */
export const getIndexedWorkLocales = (work: {
  readonly title: string
  readonly enTitle?: string | null
  readonly sourceLocale?: string | null
  readonly titleTranslations?: readonly Translation[] | null
}): SupportedLocale[] => {
  const hasTitle = work.title.trim().length > 0
  const enTitle = work.enTitle?.trim() ?? ""
  return pickLocales(
    (locale) =>
      hasTitle &&
      (work.sourceLocale === locale ||
        hasTranslation(work.titleTranslations, locale) ||
        (locale === INTERNATIONAL_LOCALE &&
          enTitle.length > 0 &&
          !containsJapanese(enTitle))),
  )
}

/**
 * タグのページを検索に載せる言語。その言語のタグ名の訳がある（API の nameTranslations）もの。
 * 英語は今までどおり英語名があるか、名前に日本語を含まないもの。
 * 未成年を連想させる語は訳さない方針なので、日本語版だけにする
 */
export const getIndexedTagLocales = (tag: {
  readonly name: string
  readonly enName?: string | null
  readonly nameTranslations?: readonly Translation[] | null
}): SupportedLocale[] => {
  if (isMinorRelatedTag(tag.name)) return [DEFAULT_LOCALE]
  const toEnglish = createContentText(true).tag
  return pickLocales((locale) =>
    locale === INTERNATIONAL_LOCALE
      ? toEnglish(tag.name, tag.enName ?? null) !== null
      : hasTranslation(tag.nameTranslations, locale),
  )
}
