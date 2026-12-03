import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { toRomajiFromKana } from "~/utils/kana-romaji"

/**
 * 名前の読み（ローマ字など）。日本語の画面では出さない。
 * - 本人が付けた英語表記（enName）があればそれ
 * - なければ、ひらがな・カタカナだけの名前のローマ字（漢字の読みは推定しない）
 * - 英語表記が名前と同じなら出さない
 */
export const toUserNameReading = (props: {
  name: string
  enName?: string | null
  locale: string
}): string | null => {
  if (props.locale === DEFAULT_LOCALE) return null
  const enName = props.enName?.trim()
  const reading =
    enName && enName.length > 0 ? enName : toRomajiFromKana(props.name)
  if (reading === null || reading === undefined) return null
  if (reading.toLowerCase() === props.name.trim().toLowerCase()) return null
  return reading
}
