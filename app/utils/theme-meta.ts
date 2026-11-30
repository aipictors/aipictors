import { msg } from "@lingui/core/macro"
import type { MetaData } from "~/config"
import { createContentText } from "~/hooks/use-content-text"
import { getLocaleConfig, toLocaleFromLang } from "~/lib/i18n/locales"
import { createMeta } from "~/utils/create-meta"
import { createSensitiveMeta } from "~/utils/create-sensitive-meta"

/**
 * お題の日・月のページ（/themes/2026/12/1・/themes/2026/12、R18 は /r/themes/…）の title・description。
 * 以前は日・月のページに meta がなく（R18 は「R18 AIイラストのお題」で全部同じ）、検索結果に出せるタイトルがなかった
 */
const messages = {
  dayTitle: msg({
    message: "お題「{theme}」のAIイラスト（{date}）",
    context: "meta",
  }),
  dayDescription: msg({
    message:
      "{date}のお題「{theme}」に投稿されたAIイラスト{count}件。Aipictorsでは毎日0時にお題が変わり、お題に沿ったAIイラストを誰でも投稿できます。",
    context: "meta",
  }),
  sensitiveDayTitle: msg({
    message: "R18お題「{theme}」のAIイラスト（{date}）",
    context: "meta",
  }),
  sensitiveDayDescription: msg({
    message:
      "{date}のお題「{theme}」に投稿された18歳以上の方向けのAIイラスト{count}件。毎日変わるお題に沿ったR18 AIイラストを見られます。",
    context: "meta",
  }),
  monthTitle: msg({
    message: "{date}のお題一覧・AIイラスト",
    context: "meta",
  }),
  monthDescription: msg({
    message:
      "{date}の毎日のお題と、お題に沿って投稿されたAIイラストの一覧です。Aipictorsでは毎日0時にお題が変わります。",
    context: "meta",
  }),
  sensitiveMonthTitle: msg({
    message: "{date}のR18お題一覧・AIイラスト",
    context: "meta",
  }),
  sensitiveMonthDescription: msg({
    message:
      "{date}の毎日のお題に沿って投稿された、18歳以上の方向けのAIイラストの一覧です。",
    context: "meta",
  }),
}

type ThemeTitle = {
  title: string
  enTitle: string | null
  titleTranslations?: readonly { locale: string; text: string }[] | null
}

export function createThemeDayMeta(props: {
  lang: string | undefined
  year: number
  month: number
  day: number
  theme: ThemeTitle | null
  worksCount: number
  page: number
  imageUrl: string | null
  isSensitive: boolean
  fallback: MetaData
}) {
  const locale = toLocaleFromLang(props.lang)
  const themeName = props.theme
    ? createContentText(locale).tag(
        props.theme.title,
        props.theme.enTitle,
        props.theme.titleTranslations,
      )
    : null
  const create = props.isSensitive ? createSensitiveMeta : createMeta
  // その言語で出せるお題の名前がなければ、お題の一覧の文にする
  if (themeName === null || themeName.length === 0) {
    return create(props.fallback, undefined, props.lang)
  }
  const date = new Intl.DateTimeFormat(getLocaleConfig(locale).intlLocale, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(props.year, props.month - 1, props.day)))
  return create(
    {
      title: props.isSensitive ? messages.sensitiveDayTitle : messages.dayTitle,
      description: props.isSensitive
        ? messages.sensitiveDayDescription
        : messages.dayDescription,
      image: props.imageUrl ?? undefined,
      isIndex: true,
      pageNumber: props.page + 1,
    },
    {
      theme: themeName,
      date,
      count: props.worksCount.toLocaleString(
        getLocaleConfig(locale).intlLocale,
      ),
    },
    props.lang,
  )
}

export function createThemeMonthMeta(props: {
  lang: string | undefined
  year: number
  month: number
  page: number
  isSensitive: boolean
}) {
  const locale = toLocaleFromLang(props.lang)
  const date = new Intl.DateTimeFormat(getLocaleConfig(locale).intlLocale, {
    year: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(props.year, props.month - 1, 1)))
  const create = props.isSensitive ? createSensitiveMeta : createMeta
  return create(
    {
      title: props.isSensitive
        ? messages.sensitiveMonthTitle
        : messages.monthTitle,
      description: props.isSensitive
        ? messages.sensitiveMonthDescription
        : messages.monthDescription,
      isIndex: true,
      pageNumber: props.page + 1,
    },
    { date },
    props.lang,
  )
}
