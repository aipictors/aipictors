import { INTERNATIONAL_LOCALE, type SupportedLocale } from "~/lib/i18n/locales"

type Translation = { locale: string; text: string }

/**
 * 作品の一覧の `titleTranslations` を、その画面で使う言語（画面の言語と英語。~/hooks/use-content-text の決め方）だけにする。
 * 一覧は全言語の訳をキャッシュに持つが、HTML には 16 言語分を載せない（作品ページの下の一覧だけで 約 100KB 減る）
 */
export const trimTitleTranslations = <T extends { titleTranslations?: Translation[] }>(
  works: T[],
  locale: SupportedLocale,
): T[] =>
  works.map((work) =>
    work.titleTranslations && work.titleTranslations.length > 0
      ? {
          ...work,
          titleTranslations: work.titleTranslations.filter(
            (item) =>
              item.locale === locale || item.locale === INTERNATIONAL_LOCALE,
          ),
        }
      : work,
  )
