import type { Thing, WithContext } from "schema-dts"
import { config } from "~/config"
import { toLocaleFromLang } from "~/lib/i18n/locales"
import type { PoseCard } from "~/lib/pose-library/pose-library-pages"
import {
  POSE_THUMB_SIZE,
  toPoseLocationPath,
  toPoseThumbUrl,
} from "~/lib/pose-library/pose-library-paths"
import { toLocalePathPrefix } from "~/utils/locale-path"

type Crumb = { name: string; path: string }

/**
 * ポーズ一覧の構造化データ（CollectionPage + BreadcrumbList）。
 * カテゴリのページはポーズを ImageObject の ItemList で載せる（個別のページは無いので url はカードの位置）
 */
export const createPoseLibraryJsonLd = (props: {
  lang?: string
  name: string
  description: string
  /** このページのパス（?page= も含む） */
  path: string
  /** パンくず（ホームの後ろ、このページの前） */
  parents: Crumb[]
  cards?: PoseCard[]
  categories?: Crumb[]
}): Array<WithContext<Thing>> => {
  const prefix = toLocalePathPrefix(toLocaleFromLang(props.lang))
  const toUrl = (path: string) => `${config.siteURL}${prefix}${path}`
  const crumbs = [...props.parents, { name: props.name, path: props.path }]
  const items =
    props.cards?.map((card, index) => ({
      "@type": "ListItem" as const,
      position: index + 1,
      item: {
        "@type": "ImageObject" as const,
        name: card.name,
        contentUrl: toPoseThumbUrl(card.categoryId, card.index),
        url: toUrl(toPoseLocationPath(card.categoryId, card.index)),
        width: {
          "@type": "QuantitativeValue" as const,
          value: POSE_THUMB_SIZE,
        },
        height: {
          "@type": "QuantitativeValue" as const,
          value: POSE_THUMB_SIZE,
        },
        ...(card.tags.length > 0 ? { keywords: card.tags.join(", ") } : {}),
      },
    })) ??
    props.categories?.map((category, index) => ({
      "@type": "ListItem" as const,
      position: index + 1,
      name: category.name,
      url: toUrl(category.path),
    })) ??
    []
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: props.name,
      description: props.description,
      url: toUrl(props.path),
      isPartOf: {
        "@type": "WebSite",
        name: "Aipictors",
        url: `${config.siteURL}${prefix || "/"}`,
      },
      mainEntity: { "@type": "ItemList", itemListElement: items },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Aipictors",
          item: `${config.siteURL}${prefix || "/"}`,
        },
        ...crumbs.map((crumb, index) => ({
          "@type": "ListItem" as const,
          position: index + 2,
          name: crumb.name,
          item: toUrl(crumb.path),
        })),
      ],
    },
  ]
}
