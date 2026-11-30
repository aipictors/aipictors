import { createContentText } from "~/hooks/use-content-text"
import {
  DEFAULT_LOCALE,
  LOCALES,
  type SupportedLocale,
} from "~/lib/i18n/locales"
import { toSafeUserEventDescriptionHtml } from "~/utils/user-event-description-html"

/**
 * イベント（運営の AppEventNode・利用者の UserEventNode）の題名・説明を画面の言語で出す。
 * 訳は API の titleTranslations / descriptionTranslations（aipictors-cron の cron-translate が訳す）。
 * 決め方は useContentText と同じ（その言語の訳 → 原文がその言語なら原文 → 英語の訳）で、
 * どれもなければ今までどおり原文（日本語）のまま出す
 */

type Translation = { readonly locale: string; readonly text: string }

export type EventTextSource = {
  readonly title: string
  readonly description?: string | null
  readonly sourceLocale?: string | null
  readonly titleTranslations?: readonly Translation[] | null
  readonly descriptionTranslations?: readonly Translation[] | null
}

/** 画面の言語の題名（訳がなければ原文） */
export const localizeEventTitle = (
  locale: string,
  event: EventTextSource,
): string =>
  createContentText(locale).text(event.title, null, {
    translations: event.titleTranslations,
    sourceLocale: event.sourceLocale,
  }) || event.title

/**
 * 画面の言語の説明。translated は原文と違う文（訳）を返したとき。
 * 運営のイベントの説明は HTML なので、訳を使うときは呼ぶ側で toSafeUserEventDescriptionHtml を通す
 */
export const localizeEventDescription = (
  locale: string,
  event: EventTextSource,
): { text: string; translated: boolean } => {
  const original = event.description ?? ""
  const text =
    createContentText(locale).text(original, null, {
      translations: event.descriptionTranslations,
      sourceLocale: event.sourceLocale,
    }) || original
  return { text, translated: text.trim() !== original.trim() }
}

/** 運営のイベントの説明（HTML）。訳を使うときは文字として安全な HTML にする（タグは外し、改行は残す） */
export const localizeOfficialEventDescriptionHtml = (
  locale: string,
  event: EventTextSource,
): string => {
  const { text, translated } = localizeEventDescription(locale, event)
  return translated ? toSafeUserEventDescriptionHtml(text) : text
}

/**
 * イベントの詳細ページを検索に載せる言語（作品の getIndexedWorkLocales と同じ考え方）。
 * 日本語は必ず。ほかはその言語の題名の訳がある（API の titleTranslations を全言語の分で）か、原文がその言語のもの
 */
export const getIndexedEventLocales = (event: {
  readonly title: string
  readonly sourceLocale?: string | null
  readonly titleTranslations?: readonly Translation[] | null
}): SupportedLocale[] => {
  const hasTitle = event.title.trim().length > 0
  return LOCALES.filter(
    (locale) =>
      locale.isIndexed &&
      (locale.code === DEFAULT_LOCALE ||
        (hasTitle &&
          (event.sourceLocale === locale.code ||
            (event.titleTranslations?.some(
              (item) =>
                item.locale === locale.code && item.text.trim().length > 0,
            ) ??
              false)))),
  ).map((locale) => locale.code)
}
