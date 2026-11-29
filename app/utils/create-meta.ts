import { config, type MetaData } from "~/config"
import { getLocaleInfo, LOCALES } from "~/i18n/locales"
import { translate } from "~/i18n/runtime"
import { toLocale } from "~/utils/locale-path"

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
    description: metaDescription = metadata.descriptionJA,
    enDescription: metaEnDescription,
    image: metaImage = config.defaultOgpImageUrl,
    isIndex: metaIndex = true,
    isTop = false,
  } = data

  const locale = toLocale(lang)
  const isJa = locale === "ja"
  // 日本語以外は英語の文を元に、翻訳ファイルの訳を使う（訳がなければ英語）
  const localize = (ja: string | undefined, en: string | undefined) => {
    if (isJa) return ja ?? ""
    const enText = en && en.length > 0 ? en : (ja ?? "")
    return ja && ja.length > 0 ? translate(locale, ja, enText) : enText
  }
  const siteTitle = isJa
    ? metadata.titleJA
    : `${metadata.nameEN} - ${localize(metadata.catchphraseJA, metadata.catchphraseEN)}`

  // テンプレートを動的に置換
  const pageTitle = localize(metaTitle, metaEnTitle)
  const title = replacePlaceholders(
    pageTitle.length > 0
      ? `${pageTitle} - ${isJa ? metadata.nameJA : metadata.nameEN} - ${
          isJa
            ? metadata.catchphraseJA
            : localize(metadata.catchphraseJA, metadata.catchphraseEN)
        }`
      : siteTitle,
  )

  const imageUrl = metaImage?.length
    ? replacePlaceholders(metaImage)
    : metaImage

  // 改行や連続した空白は検索結果のスニペットで崩れるので 1 つの空白にまとめる
  const normalizeText = (text: string) => text.replace(/\s+/g, " ").trim()
  const descriptionText = normalizeText(
    replacePlaceholders(
      isJa
        ? metaDescription || ""
        : metaEnDescription
          ? localize(metaDescription, metaEnDescription)
          : localize(metadata.descriptionJA, metadata.descriptionEN),
    ),
  )

  const description =
    descriptionText.length > 155
      ? `${descriptionText.substring(0, 152)}...`
      : descriptionText

  const metaTags = [
    { title: title },
    {
      name: "robots",
      content: metaIndex
        ? "index, follow, max-image-preview:large"
        : "noindex, nofollow",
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
      content: isJa ? metadata.nameJA : metadata.nameEN,
    },
    {
      property: "og:locale",
      content: getLocaleInfo(locale).ogLocale,
    },
    ...LOCALES.filter((item) => item.code !== locale).map((item) => ({
      property: "og:locale:alternate",
      content: item.ogLocale,
    })),
    { property: "og:type", content: isTop ? "website" : "article" },
    // og:url は root の Layout で canonical と同じ URL を出力する
  ]

  return metaTags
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
