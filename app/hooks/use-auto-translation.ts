import { useEffect, useState } from "react"
import { useContentText } from "~/hooks/use-content-text"
import { getLocaleConfig, INTERNATIONAL_LOCALE } from "~/lib/i18n/locales"
import {
  isProbablyInLocale,
  shouldAutoTranslate,
  splitForTranslation,
  translateAutomatically,
} from "~/utils/auto-translate"
import { parseLocalePath, type SupportedLocale } from "~/utils/locale-path"
import { translateText } from "~/utils/translate-text"

export type AutoTranslation = {
  /** 画面に出す文（訳があって原文に切り替えていなければ訳） */
  text: string
  /** 訳がある（「翻訳済み · 原文を表示」を出す） */
  isTranslated: boolean
  /** 原文を出している */
  isShowingOriginal: boolean
  /** 訳と原文を切り替える */
  toggle: () => void
  /** まだ訳がなく、押せば訳せる（「〇〇語に翻訳」を出す） */
  canTranslate: boolean
  /** 押して訳しているところ */
  isTranslating: boolean
  /** 押して訳す。訳せなかったら false */
  translate: () => Promise<boolean>
}

export type AutoTranslations = Omit<AutoTranslation, "text"> & {
  texts: string[]
}

type Options = {
  /**
   * 前もって用意した訳（API の titleTranslations など）。原文と違えば最初から訳を出し、原文に切り替えられる。
   * texts と同じ順。訳がないものは null
   */
  preTranslated?: readonly (string | null | undefined)[]
  /** 表示している言語と違う文を自動で訳す（/api/translate。R18 のページは訳さない） */
  auto?: boolean
  /** 訳がないとき「〇〇語に翻訳」で訳せるようにする */
  manual?: boolean
}

/** Google 翻訳に渡す言語のコード（中国語だけ地域で書く） */
const toGoogleLanguage = (locale: SupportedLocale) =>
  locale.startsWith("zh") ? getLocaleConfig(locale).intlLocale : locale

const translateWithAppsScript = (text: string, locale: SupportedLocale) =>
  translateText({
    text,
    sourceLanguage: "auto",
    targetLanguage: toGoogleLanguage(locale),
  }).catch(() => "")

/**
 * 押して訳す。日本語・英語はまず /api/translate（訳はサーバーに残る）、
 * 訳せなかったとき（自動の訳の失敗が残っている・1 ページの上限など）とほかの言語は Apps Script
 */
const translateChunkOnDemand = async (
  text: string,
  locale: SupportedLocale,
) => {
  if (locale === "ja" || locale === INTERNATIONAL_LOCALE) {
    const result = await translateAutomatically(text, locale)
    if (result.trim().length > 0) return result
  }
  return translateWithAppsScript(text, locale)
}

/**
 * 押して訳す。長い文は行の切れ目で分けて訳し、つなげ直す（1 つでも訳せなければ訳せなかった扱い）
 */
const translateOnDemand = async (text: string, locale: SupportedLocale) => {
  const chunks = splitForTranslation(text)
  if (chunks.length === 1) return translateChunkOnDemand(text, locale)
  const results = await Promise.all(
    chunks.map(async (chunk) => {
      // 改行だけのかたまりや、行末の改行は訳に渡さず残す
      const body = chunk.replace(/\n+$/, "")
      const tail = chunk.slice(body.length)
      if (body.trim() === "") return chunk
      const translated = await translateChunkOnDemand(body, locale)
      return translated.trim() === "" ? null : `${translated}${tail}`
    }),
  )
  return results.some((result) => result === null) ? "" : results.join("")
}

/**
 * 利用者が書いた文（作品のタイトルと説明・コメント・プロフィール文など）の訳と原文の切り替え。
 * 訳す先は表示している言語。いくつかの文（タイトルと説明など）を 1 つのボタンでまとめて切り替えられる
 */
export function useAutoTranslations(
  texts: readonly (string | null | undefined)[],
  options: Options = {},
): AutoTranslations {
  const t = useContentText()
  const locale = t.locale as SupportedLocale
  const sources = texts.map((text) => text ?? "")
  const key = `${locale}\n${sources.join("\u0000")}`

  const preTranslated = sources.map((source, index) => {
    const value = options.preTranslated?.[index]?.trim()
    return value && value !== source.trim() ? value : null
  })
  const hasPreTranslation = preTranslated.some((value) => value !== null)

  const [translated, setTranslated] = useState<{
    key: string
    values: (string | null)[]
  } | null>(null)
  const [isShowingOriginal, setIsShowingOriginal] = useState(false)
  const [isTranslating, setIsTranslating] = useState(false)

  // 別の文（別の作品・言語）になったら、前の訳と切り替えを残さない
  useEffect(() => {
    setIsShowingOriginal(false)
    setIsTranslating(false)
  }, [key])

  const shouldAutoTranslateAny =
    options.auto === true &&
    !hasPreTranslation &&
    sources.some((source) => shouldAutoTranslate(source, locale))

  useEffect(() => {
    if (!shouldAutoTranslateAny) return
    if (parseLocalePath(window.location.pathname).isSensitive) return
    let isCanceled = false
    void Promise.all(
      sources.map((source) =>
        shouldAutoTranslate(source, locale)
          ? translateAutomatically(source, locale)
          : Promise.resolve(""),
      ),
    ).then((results) => {
      if (isCanceled || results.every((result) => result.length === 0)) return
      setTranslated({ key, values: results.map((value) => value || null) })
    })
    return () => {
      isCanceled = true
    }
    // key に sources と locale が入っている
  }, [shouldAutoTranslateAny, key])

  const fetched = translated?.key === key ? translated.values : null
  const values = hasPreTranslation ? preTranslated : fetched
  const isTranslated = values?.some((value) => value !== null) ?? false

  const translatableIndexes = sources
    .map((source, index) => ({ source, index }))
    .filter(
      ({ source }) =>
        source.trim().length > 0 && !isProbablyInLocale(source, locale),
    )
    .map(({ index }) => index)

  const translate = async () => {
    if (translatableIndexes.length === 0) return false
    setIsTranslating(true)
    try {
      const results = await Promise.all(
        sources.map((source, index) =>
          translatableIndexes.includes(index)
            ? translateOnDemand(source, locale)
            : Promise.resolve(""),
        ),
      )
      if (results.every((result) => result.trim().length === 0)) return false
      setTranslated({
        key,
        values: results.map((value) => value.trim() || null),
      })
      setIsShowingOriginal(false)
      return true
    } finally {
      setIsTranslating(false)
    }
  }

  return {
    texts: sources.map((source, index) => {
      const value = values?.[index]
      return value && !isShowingOriginal ? value : source
    }),
    isTranslated,
    isShowingOriginal,
    toggle: () => setIsShowingOriginal((value) => !value),
    canTranslate:
      options.manual === true &&
      !isTranslated &&
      translatableIndexes.length > 0,
    isTranslating,
    translate,
  }
}

/**
 * 利用者が書いた文（プロフィール文・リクエストの文・AI評価コメントなど）を訳す。
 * 何も渡さなければ今までどおり、日本語以外の画面で日本語の文を自動で訳す
 */
export function useAutoTranslation(
  text: string | null | undefined,
  options?: Options,
): AutoTranslation {
  const t = useContentText()
  const { texts, ...rest } = useAutoTranslations(
    [text],
    options ?? { auto: t.isEnglish },
  )
  return { ...rest, text: texts[0] ?? "" }
}
