import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import {
  DEFAULT_LOCALE,
  getLocaleConfig,
  LOCALES,
  toLocaleFromPathPrefix,
} from "~/lib/i18n/locales"
import { MARKET_ORIGIN } from "~/lib/market/market-host"
import { buildLocalePath } from "~/utils/locale-path"

/** OGP カードを作る Worker（aipictors-share-card の src/market.ts） */
const CARD_ORIGIN = "https://card.aipictors.com/market"

const DESCRIPTION_MAX = 155

export const marketSiteName = (i18n: I18n) =>
  i18n._(msg({ message: "Aipictors マーケット", context: "meta" }))

export const marketDefaultDescription = (i18n: I18n) =>
  i18n._(
    msg({
      message:
        "AIで作ったイラスト・マンガ・写真集・壁紙を、プレミアムコインで売り買いできる Aipictors のマーケット。クリエイターは投稿した作品からすぐ出品でき、売上は換金できます。",
      context: "meta",
    }),
  )

/** OGP カードの文言の言語（日本語のほかは英語） */
const cardSuffix = (lang: string | undefined) =>
  (toLocaleFromPathPrefix(lang) ?? DEFAULT_LOCALE) === DEFAULT_LOCALE
    ? ""
    : "-en"

/** 今日（日本時間）。マーケット全体のカードは 1 日ごとに新着の表紙が入れ替わる */
const todayKey = () =>
  new Date(Date.now() + 9 * 3600 * 1000)
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "")

export const marketSiteCardUrl = (lang: string | undefined) =>
  `${CARD_ORIGIN}/site/${todayKey()}${cardSuffix(lang)}.png`

export const marketProductCardUrl = (
  lang: string | undefined,
  product: { id: string; updatedAt: number },
) =>
  `${CARD_ORIGIN}/products/${product.id}/${product.updatedAt}${cardSuffix(lang)}.png`

export const marketSellerCardUrl = (lang: string | undefined, userId: string) =>
  `${CARD_ORIGIN}/sellers/${userId}/${todayKey()}${cardSuffix(lang)}.png`

/** マーケットのページの絶対 URL（言語の接頭辞付き） */
export const marketUrl = (lang: string | undefined, path: string) =>
  `${MARKET_ORIGIN}${buildLocalePath(toLocaleFromPathPrefix(lang) ?? DEFAULT_LOCALE, path)}`

const clip = (text: string, max: number) => {
  const flat = text.replace(/\s+/g, " ").trim()
  return [...flat].length > max
    ? `${[...flat].slice(0, max - 1).join("")}…`
    : flat
}

/**
 * マーケットのページの title・description・OGP・X のカード。
 * canonical・og:url・hreflang は root の Layout がマーケットのドメインで出す（app/root.tsx）
 */
export const marketMeta = (props: {
  /** ルートの params.lang */
  lang: string | undefined
  /** ページの名前（省略するとマーケットのトップの題） */
  title?: string
  description?: string
  /** og:image（1200×630）。省略するとマーケット全体のカード */
  image?: string | null
  imageAlt?: string
  type?: "website" | "article" | "profile"
  noindex?: boolean
}) => {
  const i18n = getLinguiI18nForLang(props.lang)
  const locale = toLocaleFromPathPrefix(props.lang) ?? DEFAULT_LOCALE
  const siteName = marketSiteName(i18n)
  const title = props.title
    ? `${clip(props.title, 60)} - ${siteName}`
    : i18n._(
        msg({
          message: "Aipictors マーケット | AIイラスト・画像集の販売と購入",
          context: "meta",
        }),
      )
  const description = clip(
    props.description || marketDefaultDescription(i18n),
    DESCRIPTION_MAX,
  )
  const image = props.image ?? marketSiteCardUrl(props.lang)
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: props.type ?? "website" },
    { property: "og:site_name", content: siteName },
    { property: "og:locale", content: getLocaleConfig(locale).ogLocale },
    ...LOCALES.filter((item) => item.code !== locale && item.isIndexed).map(
      (item) => ({ property: "og:locale:alternate", content: item.ogLocale }),
    ),
    { property: "og:image", content: image },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:type", content: "image/png" },
    { property: "og:image:alt", content: props.imageAlt ?? title },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
    ...(props.noindex ? [{ name: "robots", content: "noindex" }] : []),
  ]
}

/** マーケットのトップの meta（www のトップと同じルート） */
export const marketHomeMeta = (lang: string | undefined) => marketMeta({ lang })
