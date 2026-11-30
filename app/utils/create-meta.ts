import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { config, type MetaData, type MetaText } from "~/config"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import {
  DEFAULT_LOCALE,
  getLocaleConfig,
  isIndexedLocale,
  LOCALES,
  toLocaleFromLang,
  UNINDEXED_LOCALE_ROBOTS,
} from "~/lib/i18n/locales"

/**
 * 記述子の文の変数（{title} など）に埋める値。渡されなかった変数は空にする（{{title}} の置き換えと同じ）
 */
const toMessageValues = (
  descriptor: MessageDescriptor,
  dynamicData: { [key: string]: string } | undefined,
) => {
  const values: Record<string, string> = {}
  for (const [, name] of (descriptor.message ?? "").matchAll(/\{(\w+)\}/g)) {
    values[name] = dynamicData?.[name] || ""
  }
  return values
}

export function createMeta(
  data: MetaData,
  dynamicData?: { [key: string]: string },
  lang?: string,
) {
  const replacePlaceholders = (str: string) => {
    if (!dynamicData) return str
    return str.replace(/{{(.*?)}}/g, (_, key) => dynamicData[key.trim()] || "")
  }

  const {
    title: metaTitle,
    enTitle: metaEnTitle,
    description: metaDescription,
    enDescription: metaEnDescription,
    image: metaImage = config.defaultOgpImageUrl,
    isIndex: metaIndex = true,
    isTop = false,
    pageNumber = 1,
  } = data

  const locale = toLocaleFromLang(lang)
  const i18n = getLinguiI18n(locale)
  const isDefault = locale === DEFAULT_LOCALE

  // 記述子（固定の文）はその言語の訳、文字列（投稿者の文など）は日本語以外では英語の値
  const resolveText = (
    text: MetaText | undefined,
    enText: string | undefined,
  ): string => {
    if (text !== undefined && typeof text !== "string") {
      return i18n._({ ...text, values: toMessageValues(text, dynamicData) })
    }
    if (isDefault) return replacePlaceholders(text ?? "")
    return replacePlaceholders(
      enText && enText.length > 0 ? enText : (text ?? ""),
    )
  }

  const catchphrase = i18n._(siteMessages.catchphrase)
  const baseTitle = resolveText(metaTitle, metaEnTitle)
  const pageTitle =
    pageNumber > 1
      ? i18n._({
          ...siteMessages.pagedTitle,
          values: { title: baseTitle, page: String(pageNumber) },
        })
      : baseTitle
  const title =
    pageTitle.length > 0
      ? `${pageTitle} - ${metadata.nameEN} - ${catchphrase}`
      : `${metadata.nameEN} - ${catchphrase}`

  const imageUrl = metaImage?.length
    ? replacePlaceholders(metaImage)
    : metaImage

  // 改行や連続した空白は検索結果のスニペットで崩れるので 1 つの空白にまとめる
  const normalizeText = (text: string) => text.replace(/\s+/g, " ").trim()
  // description がないときと、日本語以外で英語の値がないときはサイトの説明
  const descriptionText = normalizeText(
    metaDescription !== undefined &&
      (typeof metaDescription !== "string" || isDefault)
      ? resolveText(metaDescription, undefined)
      : metaEnDescription && !isDefault
        ? replacePlaceholders(metaEnDescription)
        : i18n._(siteMessages.description),
  )

  const description =
    descriptionText.length > 155
      ? `${descriptionText.substring(0, 152)}...`
      : descriptionText

  const metaTags = [
    { title: title },
    {
      name: "robots",
      content: !metaIndex
        ? "noindex, nofollow"
        : isIndexedLocale(locale)
          ? "index, follow, max-image-preview:large"
          : UNINDEXED_LOCALE_ROBOTS,
    },
    { name: "description", content: description },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: imageUrl },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:image", content: imageUrl },
    {
      property: "og:site_name",
      content: metadata.nameEN,
    },
    {
      property: "og:locale",
      content: getLocaleConfig(locale).ogLocale,
    },
    ...LOCALES.filter((item) => item.code !== locale && item.isIndexed).map(
      (item) => ({
        property: "og:locale:alternate",
        content: item.ogLocale,
      }),
    ),
    { property: "og:type", content: isTop ? "website" : "article" },
    // og:url は root の Layout で canonical と同じ URL を出力する
  ]

  return metaTags
}

/** サイトのキャッチコピー・説明（日本語は metadata の JA と同じ文。英語などは訳のファイル） */
export const siteMessages = {
  pagedTitle: msg({ message: "{title}（{page}ページ目）", context: "meta" }),
  catchphrase: msg({
    message: "AI画像投稿サイト・生成サイト",
    context: "meta",
  }),
  description: msg({
    message:
      "AI画像投稿サイト・生成サイト「Aipictors」で作品を公開してみよう！AIイラスト、AIフォト、AIグラビアなどプロンプトが数多く投稿されています！数十万作品の中からお気に入りの作品を見つけよう！",
    context: "meta",
  }),
}

// サイトのメタ情報
export const metadata = {
  nameJA: "Aipictors",
  nameEN: "Aipictors",
  get titleJA() {
    return `${this.nameJA} - ${this.catchphraseJA}`
  },
  get titleEN() {
    return `${this.nameEN} - ${this.catchphraseEN}`
  },
  catchphraseJA: "AI画像投稿サイト・生成サイト",
  catchphraseEN: "AI Illustration & Generation",
  descriptionJA:
    "AI画像投稿サイト・生成サイト「Aipictors」で作品を公開してみよう！AIイラスト、AIフォト、AIグラビアなどプロンプトが数多く投稿されています！数十万作品の中からお気に入りの作品を見つけよう！",
  descriptionEN:
    "Discover, post, and generate AI art on Aipictors. Explore AI illustrations, prompts, rankings, and creator communities in English and Japanese.",
}
