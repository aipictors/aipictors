import type { I18n } from "@lingui/core"
import type {
  BreadcrumbList,
  CollectionPage,
  ProfilePage,
  VisualArtwork,
  WebSite,
  WithContext,
} from "schema-dts"
import {
  marketDefaultDescription,
  marketSiteName,
} from "~/components/market/market-meta"
import { getLocaleConfig, type SupportedLocale } from "~/lib/i18n/locales"
import {
  type MarketProduct,
  type MarketUsers,
  isAdultRating,
  marketCategoryLabel,
} from "~/lib/market/market-api"
import { MARKET_ORIGIN, WWW_ORIGIN } from "~/lib/market/market-host"
import { buildLocalePath } from "~/utils/locale-path"

/**
 * マーケットの構造化データ（schema.org）。
 * 価格はプレミアムコインで、通貨（ISO 4217）ではないので Product・Offer は使わず、作品（VisualArtwork）として出す
 */

const url = (locale: SupportedLocale, path: string) =>
  `${MARKET_ORIGIN}${buildLocalePath(locale, path)}`

const toIso = (unixSeconds: number | null) =>
  unixSeconds ? new Date(unixSeconds * 1000).toISOString() : undefined

export const marketWebSiteJsonLd = (
  locale: SupportedLocale,
  i18n: I18n,
): WithContext<WebSite> => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: marketSiteName(i18n),
  url: url(locale, "/"),
  description: marketDefaultDescription(i18n),
  inLanguage: getLocaleConfig(locale).hreflang,
  publisher: {
    "@type": "Organization",
    name: "Aipictors",
    url: WWW_ORIGIN,
    logo: `${WWW_ORIGIN}/icon.png`,
  },
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${url(locale, "/items")}?q={search_term_string}`,
    },
    // schema-dts は query-input を持たないので、文字列のまま足す
    ...({ "query-input": "required name=search_term_string" } as object),
  },
})

export const marketBreadcrumbJsonLd = (
  locale: SupportedLocale,
  i18n: I18n,
  items: Array<{ name: string; path: string }>,
): WithContext<BreadcrumbList> => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [{ name: marketSiteName(i18n), path: "/" }, ...items].map(
    (item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: url(locale, item.path),
    }),
  ),
})

export const marketProductJsonLd = (
  locale: SupportedLocale,
  i18n: I18n,
  product: MarketProduct,
  users: MarketUsers,
): WithContext<VisualArtwork> => {
  const user = users[product.userId]
  // R-18 の表紙は検索結果の画像に出さない
  const image = isAdultRating(product.rating)
    ? undefined
    : (product.coverUrl ?? product.sampleUrls[0] ?? undefined)
  return {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    name: product.title,
    url: url(locale, `/products/${product.id}`),
    description: product.description.slice(0, 500) || undefined,
    image,
    genre: marketCategoryLabel(product.category, i18n),
    keywords: product.tags.join(", ") || undefined,
    isFamilyFriendly: !isAdultRating(product.rating),
    contentRating: product.rating === "G" ? undefined : product.rating,
    datePublished: toIso(product.publishedAt),
    dateModified: toIso(product.updatedAt),
    inLanguage: "ja",
    author: user
      ? {
          "@type": "Person",
          name: user.name,
          url: url(locale, `/sellers/${product.userId}`),
        }
      : undefined,
    isPartOf: {
      "@type": "WebSite",
      name: marketSiteName(i18n),
      url: url(locale, "/"),
    },
  }
}

export const marketCollectionJsonLd = (
  locale: SupportedLocale,
  props: { name: string; path: string; products: MarketProduct[] },
): WithContext<CollectionPage> => ({
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: props.name,
  url: url(locale, props.path),
  inLanguage: getLocaleConfig(locale).hreflang,
  mainEntity: {
    "@type": "ItemList",
    numberOfItems: props.products.length,
    itemListElement: props.products.slice(0, 30).map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: url(locale, `/products/${product.id}`),
      name: product.title,
    })),
  },
})

export const marketSellerJsonLd = (
  locale: SupportedLocale,
  props: {
    userId: string
    name: string
    login: string
    iconUrl: string | null
    bio: string
    products: MarketProduct[]
  },
): WithContext<ProfilePage> => ({
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: url(locale, `/sellers/${props.userId}`),
  mainEntity: {
    "@type": "Person",
    name: props.name,
    image: props.iconUrl ?? undefined,
    description: props.bio || undefined,
    // Aipictors（www）のプロフィールと同じ人
    sameAs: `${WWW_ORIGIN}/users/${encodeURIComponent(props.login)}`,
  },
  hasPart: props.products.slice(0, 30).map((product) => ({
    "@type": "VisualArtwork",
    name: product.title,
    url: url(locale, `/products/${product.id}`),
  })),
})
