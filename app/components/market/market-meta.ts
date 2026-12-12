import { MARKET_ORIGIN } from "~/lib/market/market-host"

const DESCRIPTION =
  "AIで作ったイラスト・マンガ・写真集・壁紙を、プレミアムコインで売り買いできる Aipictors のマーケット。売上はクリエイター報酬として換金できます。"

/** マーケットのページの title・description・OGP */
export const marketMeta = (props: {
  title?: string
  description?: string
  path?: string
  image?: string | null
  noindex?: boolean
}) => {
  const title = props.title
    ? `${props.title} - Aipictors マーケット`
    : "Aipictors マーケット | AI作品の販売・購入"
  const description = (props.description || DESCRIPTION).slice(0, 160)
  const url = `${MARKET_ORIGIN}${props.path ?? "/"}`
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "Aipictors マーケット" },
    ...(props.image ? [{ property: "og:image", content: props.image }] : []),
    { name: "twitter:card", content: "summary_large_image" },
    { tagName: "link", rel: "canonical", href: url },
    ...(props.noindex ? [{ name: "robots", content: "noindex" }] : []),
  ]
}

export const marketHomeMeta = () => marketMeta({ path: "/" })
