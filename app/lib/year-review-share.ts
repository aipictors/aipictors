import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { usesEnglishContent } from "~/lib/i18n/locales"

/**
 * 2026年の振り返りのシェア（OGP カード・シェア用 URL・シェアの文）
 */

const CARD_ORIGIN = "https://card.aipictors.com"

const SITE_ORIGIN = "https://www.aipictors.com"

export const YEAR_REVIEW_YEAR = 2026

/**
 * カードの画像（card.aipictors.com の Worker で作る）。
 * 投稿数と日付を version に入れて、増えたら（日が変わったら）X などが新しい画像を取り直すようにする。
 * 英語のカードは version の末尾に -en を付けて別の画像にする
 */
export function toYearReviewCardUrl(props: {
  userId: string
  worksCount: number
  lang?: string | null
  now?: Date
}) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo" })
    .format(props.now ?? new Date())
    .replaceAll("-", "")
  const suffix = usesEnglishContent(props.lang) ? "-en" : ""
  return `${CARD_ORIGIN}/review-${YEAR_REVIEW_YEAR}/${props.userId}/${props.worksCount}-${day}${suffix}.png`
}

/** シェアするページ（開くとカードが大きく出る）。英語の画面は /en/… にそろえる */
export function toYearReviewPageUrl(props: {
  userId: string
  lang?: string | null
}) {
  const prefix = usesEnglishContent(props.lang) ? "/en" : ""
  return `${SITE_ORIGIN}${prefix}/review-${YEAR_REVIEW_YEAR}/${props.userId}`
}

export function toYearReviewShareText(
  i18n: I18n,
  props: { worksCount: number; likesCount: number },
) {
  const { worksCount, likesCount } = props
  if (worksCount === 0) {
    return i18n._(
      msg`Aipictorsの2026年の振り返りを見てみよう📅\n#Aipictors #Aipictors2026`,
    )
  }
  return i18n._(
    msg`Aipictorsの2026年の振り返り：投稿 ${worksCount} 作品、もらったいいね ${likesCount}💗\n#Aipictors #Aipictors2026`,
  )
}
