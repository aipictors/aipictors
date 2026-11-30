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
import {
  OGP_IMAGE_HEIGHT,
  OGP_IMAGE_WIDTH,
  toOgpImageUrl,
} from "~/utils/to-ogp-image-url"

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

  const baseTitle = resolveText(metaTitle, metaEnTitle)
  const pageTitle =
    pageNumber > 1
      ? i18n._({
          ...siteMessages.pagedTitle,
          values: { title: baseTitle, page: String(pageNumber) },
        })
      : baseTitle
  // 各ページはページの名前の後ろにサイト名だけ付ける。以前はキャッチコピーも付けていて、どのページも 50〜180 文字になり、
  // 検索結果ではページの名前の途中で切られていた。キャッチコピーはトップのタイトル（siteMessages.topTitle）にだけ入れる
  const title =
    pageTitle.length > 0
      ? `${pageTitle} - ${metadata.nameEN}`
      : i18n._(siteMessages.topTitle)

  // 画像の URL の変数が空（ヘッダー画像のないユーザーなど）のときも既定の画像にする（空の og:image を出していた）
  const resolvedImageUrl = metaImage?.length
    ? replacePlaceholders(metaImage)
    : metaImage
  const ogpImage = toOgpImageUrl(
    resolvedImageUrl && resolvedImageUrl.length > 0
      ? resolvedImageUrl
      : config.defaultOgpImageUrl,
  )
  const imageUrl = ogpImage.url
  // 大きさを知っている画像は縦横も付ける（LINE・Facebook は初めての共有でも画像の読み込みを待たずにカードを出せる）
  const imageSizeTags: {
    property: string
    content: string
    title?: undefined
  }[] =
    ogpImage.isConverted || imageUrl === config.defaultOgpImageUrl
      ? [
          { property: "og:image:width", content: String(OGP_IMAGE_WIDTH) },
          { property: "og:image:height", content: String(OGP_IMAGE_HEIGHT) },
          { property: "og:image:type", content: "image/jpeg" },
        ]
      : []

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

  const description = truncateDescription(descriptionText)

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
    ...imageSizeTags,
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

/** description の最大の長さ（検索結果に出るのは日本語で 120 文字前後・英語で 155 文字前後） */
const DESCRIPTION_MAX_LENGTH = 155

/**
 * 長い description を切る。空白で区切る言語は単語の途中で切らない（以前は「in t...」のように切れていた）
 */
export function truncateDescription(text: string) {
  if (text.length <= DESCRIPTION_MAX_LENGTH) return text
  const cut = text.slice(0, DESCRIPTION_MAX_LENGTH - 1)
  const lastSpace = cut.lastIndexOf(" ")
  const isMidWord = /\S/.test(text.charAt(DESCRIPTION_MAX_LENGTH - 1))
  const trimmed =
    isMidWord && lastSpace >= DESCRIPTION_MAX_LENGTH - 40
      ? cut.slice(0, lastSpace)
      : cut
  return `${trimmed.replace(/[\s,.、。・|｜:：…-]+$/u, "")}…`
}

/** サイトのキャッチコピー・説明（日本語は metadata の JA と同じ文。英語などは訳のファイル） */
export const siteMessages = {
  pagedTitle: msg({ message: "{title}（{page}ページ目）", context: "meta" }),
  /** トップ（タイトルが空のページ）のタイトル。ほかのページは「ページの名前 - Aipictors」 */
  topTitle: msg({
    message: "Aipictors（AIピクターズ）- AIイラスト・AI画像の投稿・生成サイト",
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
  titleJA: "Aipictors（AIピクターズ）- AIイラスト・AI画像の投稿・生成サイト",
  titleEN: "Aipictors - AI Art Community & Free AI Image Generator",
  descriptionJA:
    "AI画像投稿サイト・生成サイト「Aipictors」で作品を公開してみよう！AIイラスト、AIフォト、AIグラビアなどプロンプトが数多く投稿されています！数十万作品の中からお気に入りの作品を見つけよう！",
  descriptionEN:
    "Discover, post, and generate AI art on Aipictors. Explore AI illustrations, prompts, rankings, and creator communities in English and Japanese.",
}
