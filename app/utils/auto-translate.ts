import { DEFAULT_LOCALE, INTERNATIONAL_LOCALE } from "~/lib/i18n/locales"
import type { SupportedLocale } from "~/utils/locale-path"

const JAPANESE = /[぀-ヿ㐀-䶿一-鿿]/
/** /api/translate に 1 回で送る数と、1 つの文の長さ（サーバーと同じ） */
const MAX_TEXTS_PER_REQUEST = 50
const MAX_TEXT_LENGTH = 3000
/** 1 ページで訳す数（訳はサーバーに残るが、まだ訳していない文は Apps Script の 1 日の回数を使う） */
const MAX_TEXTS_PER_PAGE = 150

/**
 * 自動で翻訳する文か。英語のページの日本語、日本語のページの英語など（漢字かなのない文）を訳す
 */
export const shouldAutoTranslate = (
  text: string | null | undefined,
  locale: SupportedLocale,
): boolean => {
  if (!text) return false
  const isJapanese = JAPANESE.test(text)
  if (locale !== DEFAULT_LOCALE) return isJapanese
  return !isJapanese && /\p{L}{3}/u.test(text)
}

const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/u
const HAN = /\p{Script=Han}/u
/** ラテン文字の言語（英語・スペイン語など）の文に出ない文字 */
const NON_LATIN_LETTER =
  /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\p{Script=Hangul}\p{Script=Cyrillic}\p{Script=Thai}\p{Script=Devanagari}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Greek}]/u

/**
 * 文がすでにその言語らしいか（「〇〇語に翻訳」を出さない）。文字の種類だけで見るので、
 * ラテン文字の言語どうし（英語の画面のスペイン語など）は見分けず、英語の画面だけ「英語らしい」とする。
 * 文字がない文（絵文字だけなど）は訳すものがないので true
 */
export const isProbablyInLocale = (
  text: string,
  locale: SupportedLocale,
): boolean => {
  if (!/\p{L}/u.test(text)) return true
  switch (locale) {
    case "ja":
      return KANA.test(text) || HAN.test(text)
    case "zh-Hant":
    case "zh-Hans":
      return HAN.test(text) && !KANA.test(text)
    case "ko":
      return /\p{Script=Hangul}/u.test(text)
    case "ru":
      return /\p{Script=Cyrillic}/u.test(text)
    case "th":
      return /\p{Script=Thai}/u.test(text)
    case "hi":
      return /\p{Script=Devanagari}/u.test(text)
    case INTERNATIONAL_LOCALE:
      return !NON_LATIN_LETTER.test(text)
    default:
      return false
  }
}

type Pending = {
  text: string
  target: SupportedLocale
  resolve: (value: string) => void
}

const cache = new Map<string, Promise<string>>()
let pending: Pending[] = []
let timer: ReturnType<typeof setTimeout> | null = null
let requestedCount = 0

/** まとめて 1 回で訳す。訳せなかった文は空 */
const translateBatch = async (batch: Pending[]) => {
  const translations = await fetch("/api/translate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      texts: batch.map((item) => item.text),
      target: batch[0].target,
    }),
  })
    .then((response) => (response.ok ? response.json() : null))
    .then(
      (json) =>
        (json as { data?: { translations?: unknown } } | null)?.data
          ?.translations,
    )
    .catch(() => null)
  batch.forEach((item, index) => {
    const value = Array.isArray(translations) ? translations[index] : null
    item.resolve(typeof value === "string" ? value : "")
  })
}

const flush = () => {
  timer = null
  const items = pending
  pending = []
  for (const target of ["ja", "en"] as const) {
    const targetItems = items.filter((item) => item.target === target)
    for (let i = 0; i < targetItems.length; i += MAX_TEXTS_PER_REQUEST) {
      void translateBatch(targetItems.slice(i, i + MAX_TEXTS_PER_REQUEST))
    }
  }
}

/**
 * 利用者が書いた文を訳す（同じ文は 1 回だけ、近いタイミングのものはまとめる）。訳せなければ空文字
 */
export const translateAutomatically = (
  text: string,
  locale: SupportedLocale,
): Promise<string> => {
  // /api/translate は日本語と英語だけ。日本語以外の言語のページは英語に訳す（投稿者の文と同じ）
  const target =
    locale === DEFAULT_LOCALE ? DEFAULT_LOCALE : INTERNATIONAL_LOCALE
  const trimmed = text.trim()
  const key = `${target}:${trimmed}`
  const cached = cache.get(key)
  if (cached) return cached
  if (
    trimmed === "" ||
    requestedCount >= MAX_TEXTS_PER_PAGE ||
    trimmed.length > MAX_TEXT_LENGTH
  ) {
    return Promise.resolve("")
  }
  requestedCount += 1
  const promise = new Promise<string>((resolve) => {
    pending.push({ text: trimmed, target, resolve })
    timer ??= setTimeout(flush, 80)
  })
  cache.set(key, promise)
  return promise
}

/** 押して訳すとき 1 回で送る長さ（/api/translate と Apps Script の 1 つの文の上限より短く） */
export const ON_DEMAND_CHUNK_LENGTH = 1500

/**
 * 長い文（1 万文字までのキャプションなど）を、行の切れ目で訳せる長さに分ける。
 * 1 行が長すぎるときだけ途中で切る。つなげ直すと元の文に戻る（区切りの改行は前のかたまりの終わりに残す）
 */
export const splitForTranslation = (
  text: string,
  maxLength: number = ON_DEMAND_CHUNK_LENGTH,
): string[] => {
  if (text.length <= maxLength) return [text]
  const chunks: string[] = []
  let current = ""
  for (const line of text.match(/[^\n]*\n|[^\n]+$/g) ?? []) {
    if (current.length + line.length <= maxLength) {
      current += line
      continue
    }
    if (current !== "") chunks.push(current)
    current = ""
    for (let i = 0; i < line.length; i += maxLength) {
      const piece = line.slice(i, i + maxLength)
      if (piece.length === maxLength) chunks.push(piece)
      else current = piece
    }
  }
  if (current !== "") chunks.push(current)
  return chunks
}
