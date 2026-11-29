import { useLocation } from "@remix-run/react"
import { useSyncExternalStore } from "react"
import type { SupportedLocale } from "~/i18n/locales"
import { hasCatalog, subscribeCatalogs, translate } from "~/i18n/runtime"
import { getPathLocale } from "~/utils/locale-path"

const JAPANESE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u

export const containsJapanese = (text: string) => JAPANESE.test(text)

type EnText = string | null | undefined

/**
 * 投稿者が書いた文の表示。英語の画面には、日本語を含む文を出さない
 * （R18 と未成年を示す語を含む作品は訳さないので、訳がないまま残る）
 */
export type TranslationFn = ((jaText: string, enText?: string) => string) & {
  /** 日本語以外の画面か（英語・韓国語など。投稿者が書いた内容は英語の欄を出す） */
  isEnglish: boolean
  /** 画面の言語 */
  locale: SupportedLocale
  /** 作品タイトル。英語で表せないときは Untitled */
  workTitle: (title: string, enTitle: EnText) => string
  /** 説明など。英語で表せないときは空 */
  text: (jaText: EnText, enText?: EnText) => string
  /** タグ名。英語で表せないときは null（タグごと出さない） */
  tag: (name: string, enName: EnText) => string | null
}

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
  }
}

const subscribeNothing = () => () => {}

/**
 * 画面の文を言語に合わせる。t("日本語", "English") で書き、ほかの言語は翻訳ファイルから引く（app/i18n/README.md）
 */
export function useTranslation(): TranslationFn {
  const { pathname } = useLocation()

  // パスに基づいて言語を決定
  const locale = getPathLocale(pathname)

  // 翻訳ファイルを読み終えたら描き直す（読む前は英語で出る）。日本語・英語はコードの文なので待たない
  useSyncExternalStore(
    locale === "ja" || locale === "en" ? subscribeNothing : subscribeCatalogs,
    () => hasCatalog(locale),
    () => hasCatalog(locale),
  )

  const t = (jaText: string, enText?: string): string =>
    translate(locale, jaText, enText)

  return Object.assign(t, createContentText(locale !== "ja"), { locale })
}
