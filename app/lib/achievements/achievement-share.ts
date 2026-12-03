import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { usesEnglishContent } from "~/lib/i18n/locales"

/**
 * 実績のシェア（カード画像・シェア用 URL・各 SNS の投稿画面）
 */

const CARD_ORIGIN = "https://card.aipictors.com"

const SITE_ORIGIN = "https://www.aipictors.com"

/** カードに書く言語（実績の名前が日本語と英語だけなので、この 2 つから選ぶ） */
export type AchievementCardLang = "ja" | "en"

export const ACHIEVEMENT_CARD_LANGS: readonly AchievementCardLang[] = [
  "ja",
  "en",
]

/** 画面の言語（params.lang や言語コード）から、カードの初期の言語。日本語以外は英語 */
export const toAchievementCardLang = (
  lang: string | null | undefined,
): AchievementCardLang => (usesEnglishContent(lang) ? "en" : "ja")

/**
 * シェアカードの画像（card.aipictors.com の Worker で作る）。
 * 達成数と日付を URL に入れて、増えたら（日が変わったら）X などが新しい画像を取り直すようにする。
 * card.aipictors.com のキャッシュはクエリ文字列を見ないので、パスに入れる
 */
export function toAchievementShareCardUrl(props: {
  userId: string
  unlockedCount: number
  highlight?: string | null
  /** カードの言語（省略は日本語。英語はバージョンの末尾に -en を付けて別の画像にする） */
  lang?: AchievementCardLang
  now?: Date
}) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo" })
    .format(props.now ?? new Date())
    .replaceAll("-", "")
  const version = `${props.unlockedCount}-${day}${props.lang === "en" ? "-en" : ""}`
  const highlight = props.highlight ? `/${props.highlight}` : ""
  return `${CARD_ORIGIN}/achievements/${props.userId}/${version}${highlight}.png`
}

/**
 * シェアするページ（開くとカードが大きく出る）。
 * 英語のカードは英語のページ（/en/…）にして、開いたとき・リンクのプレビューも同じ言語にそろえる
 */
export function toAchievementSharePageUrl(props: {
  userId: string
  highlight?: string | null
  lang?: AchievementCardLang
}) {
  const params = new URLSearchParams({ user: props.userId })
  if (props.highlight) params.set("highlight", props.highlight)
  const prefix = props.lang === "en" ? "/en" : ""
  return `${SITE_ORIGIN}${prefix}/achievements?${params.toString()}`
}

/** シェアの文（画面の言語で書く） */
export function toAchievementShareText(
  i18n: I18n,
  props: {
    level: number
    unlockedCount: number
    totalCount: number
    highlightName?: string | null
  },
) {
  const { level, unlockedCount, totalCount, highlightName } = props
  if (highlightName) {
    return i18n._(
      msg`Aipictorsで実績「${highlightName}」を達成しました🏅（実績 ${unlockedCount}/${totalCount}・Lv.${level}）\n#Aipictors #Aipictors実績`,
    )
  }
  return i18n._(
    msg`Aipictorsの実績 ${unlockedCount}/${totalCount} を達成！実績レベル Lv.${level}🏅\n#Aipictors #Aipictors実績`,
  )
}

export function toShareIntentUrls(props: { text: string; url: string }) {
  const text = encodeURIComponent(props.text)
  const url = encodeURIComponent(props.url)
  const textWithUrl = encodeURIComponent(`${props.text}\n${props.url}`)
  return {
    x: `https://x.com/intent/post?text=${text}&url=${url}`,
    bluesky: `https://bsky.app/intent/compose?text=${textWithUrl}`,
    line: `https://social-plugins.line.me/lineit/share?url=${url}&text=${text}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
    threads: `https://www.threads.net/intent/post?text=${textWithUrl}`,
  }
}
