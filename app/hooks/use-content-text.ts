import { useLocation } from "@remix-run/react"
import { DEFAULT_LOCALE, INTERNATIONAL_LOCALE } from "~/lib/i18n/locales"
import { getPathLocale } from "~/utils/locale-path"

// 同じ判定の関数が utils/contains-japanese.ts にもある（React に依存しない lib・utils はそちらを使う）
const JAPANESE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u

export const containsJapanese = (text: string) => JAPANESE.test(text)

/** 文字がすべてラテン文字（英語などのアルファベット。数字・記号・絵文字は見ない） */
export const isLatinOnly = (text: string) => {
  const letters = text.match(/\p{L}/gu)
  return (
    letters !== null &&
    letters.every((letter) => /\p{Script=Latin}/u.test(letter))
  )
}

type EnText = string | null | undefined

/** API の訳（titleTranslations・descriptionTranslations・nameTranslations の 1 つ） */
type Translation = { readonly locale: string; readonly text: string }

/**
 * 投稿者の文の訳（API の titleTranslations / descriptionTranslations と sourceLocale）。
 * 作品のオブジェクトをそのまま渡せる（フィールドを取っていない一覧は今までどおり英語の欄だけで決まる）
 */
export type ContentTranslations = {
  readonly titleTranslations?: readonly Translation[] | null
  readonly sourceLocale?: string | null
}

export type TextTranslations = {
  readonly translations?: readonly Translation[] | null
  readonly sourceLocale?: string | null
}

const findText = (
  translations: readonly Translation[] | null | undefined,
  locale: string,
) => translations?.find((item) => item.locale === locale)?.text?.trim() || null

/**
 * 投稿者が書いた文を画面の言語に合わせる
 * - 引数は画面の言語（true / false は今までの「英語の画面か」。true は英語、false は日本語）
 * - 決め方: その言語の訳 → 原文がその言語なら原文（日本語の画面は訳がなければ原文）→ 英語の訳 → 日本語を含まない原文
 */
export const createContentText = (localeOrIsEnglish: string | boolean) => {
  const locale =
    typeof localeOrIsEnglish === "boolean"
      ? localeOrIsEnglish
        ? INTERNATIONAL_LOCALE
        : DEFAULT_LOCALE
      : localeOrIsEnglish
  const isEnglish = locale !== DEFAULT_LOCALE

  const toEnglish = (jaText: EnText, enText: EnText) => {
    const en = enText?.trim()
    if (en && !containsJapanese(en)) return en
    const ja = jaText?.trim()
    return ja && !containsJapanese(ja) ? ja : null
  }

  /** 訳から画面の言語の文を選ぶ。null は今までの日英の決め方に任せる */
  const fromTranslations = (
    original: EnText,
    translations: readonly Translation[] | null | undefined,
    sourceLocale: string | null | undefined,
  ) => {
    const text = original?.trim()
    if (!text) return null
    if (sourceLocale === locale) return text
    const translated = findText(translations, locale)
    if (translated) return translated
    if (!isEnglish) return text
    if (sourceLocale === INTERNATIONAL_LOCALE) return text
    return findText(translations, INTERNATIONAL_LOCALE)
  }

  return {
    isEnglish,
    locale,
    workTitle: (
      title: string,
      enTitle: EnText,
      // object との交差: 訳のフィールドを取っていない作品のオブジェクトも渡せるように（すべて省略できる型は TS の weak type の判定で弾かれる）
      translations?: (object & ContentTranslations) | null,
    ) =>
      // 日本語の画面では、英語など（ラテン文字だけ）で書いたタイトルは訳さずそのまま出す。
      // 英語のタイトルは作者が英語で見せたくて付けていることが多く、短いので日本語の人もそのまま読める
      // （自動で和訳されて困るという声。Discord 💭独り言 1585664305200889907）。キャプションは今までどおり訳を出す
      (!isEnglish && isLatinOnly(title) ? title.trim() || null : null) ??
      fromTranslations(
        title,
        translations?.titleTranslations,
        translations?.sourceLocale,
      ) ??
      (isEnglish ? (toEnglish(title, enTitle) ?? "Untitled") : title),
    text: (
      jaText: EnText,
      enText?: EnText,
      translations?: (object & TextTranslations) | null,
    ) =>
      fromTranslations(
        jaText,
        translations?.translations,
        translations?.sourceLocale,
      ) ?? (isEnglish ? (toEnglish(jaText, enText) ?? "") : (jaText ?? "")),
    /**
     * localized は API の localizedTagNames（画面の言語の訳 → 英語 → 日本語を含まない名前。出せなければ null）。
     * 取っていない（undefined）ときは translations・英語名から決める
     */
    tag: (
      name: string,
      enName: EnText,
      translations?: readonly Translation[] | null,
      localized?: string | null,
    ) => {
      if (!isEnglish) return name
      if (localized !== undefined) return localized?.trim() || null
      return findText(translations, locale) ?? toEnglish(name, enName)
    },
    /** API・ファイルの日英の値（実績の名前・集計のラベルなど）。日本語以外の画面では英語、英語がなければ元の文 */
    value: (jaText: string, enText: EnText) =>
      isEnglish ? enText?.trim() || jaText : jaText,
    /** 日本語と英語の 2 つだけを持つデータ（ファイル・API）から、画面の言語の方。日本語以外は英語 */
    pick: <T>(ja: T, en: T): T => (isEnglish ? en : ja),
  }
}

/** 投稿者が書いた文の表示（createContentText） */
export type ContentText = ReturnType<typeof createContentText>

/**
 * 投稿者が書いた文（作品のタイトル・説明・タグ・お題・API の日英の値）を画面の言語で出す。
 * 日本語の画面は日本語（英語などで書いた作品は日本語の訳があれば訳）、ほかの言語はその言語の訳 → 英語の訳
 * （訳は API の titleTranslations など。docs/i18n.md）
 */
export function useContentText(): ContentText {
  const { pathname } = useLocation()
  return createContentText(getPathLocale(pathname))
}
