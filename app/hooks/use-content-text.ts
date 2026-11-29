import { useLocation } from "@remix-run/react"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { getPathLocale } from "~/utils/locale-path"

const JAPANESE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u

export const containsJapanese = (text: string) => JAPANESE.test(text)

type EnText = string | null | undefined

/** 投稿者が書いた文を画面の言語に合わせる */
export const createContentText = (isEnglish: boolean) => {
  const toEnglish = (jaText: EnText, enText: EnText) => {
    const en = enText?.trim()
    if (en && !containsJapanese(en)) return en
    const ja = jaText?.trim()
    return ja && !containsJapanese(ja) ? ja : null
  }

  return {
    isEnglish,
    workTitle: (title: string, enTitle: EnText) =>
      isEnglish ? (toEnglish(title, enTitle) ?? "Untitled") : title,
    text: (jaText: EnText, enText?: EnText) =>
      isEnglish ? (toEnglish(jaText, enText) ?? "") : (jaText ?? ""),
    tag: (name: string, enName: EnText) =>
      isEnglish ? toEnglish(name, enName) : name,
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
 * 日本語の画面は日本語、ほかの言語は英語の訳（日本語・英語以外の言語に訳がなければ英語。docs/i18n.md）
 */
export function useContentText(): ContentText {
  const { pathname } = useLocation()
  return createContentText(getPathLocale(pathname) !== DEFAULT_LOCALE)
}
