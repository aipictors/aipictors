import type { MetaFunction } from "@remix-run/cloudflare"
import { findStyleName } from "~/components/style-creators/style-names"
import { META } from "~/config"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import type { StylesPageData } from "~/routes/($lang)._main.styles._index/utils/load-styles.server"
import { createMeta } from "~/utils/create-meta"
import { createSensitiveMeta } from "~/utils/create-sensitive-meta"

/**
 * /styles・/styles/real（R18 は /r/styles）の meta。テイストのページはテイスト名の題名・説明にする。
 * 絞り込み・2 ページ目以降・作家の少ないテイストは検索に載せない（loader の isIndexable）
 */
export const stylesMeta: MetaFunction = (props) => {
  const data = props.data as StylesPageData | undefined
  const lang = props.params.lang
  const isSensitive = data?.isSensitive === true
  const style = data?.filters.style ?? null
  const styleName = style ? findStyleName(style) : null
  const isIndex = data?.isIndexable !== false
  const base =
    styleName === null
      ? isSensitive
        ? META.STYLES_SENSITIVE
        : META.STYLES
      : isSensitive
        ? META.STYLE_DETAIL_SENSITIVE
        : META.STYLE_DETAIL
  const meta = { ...base, isIndex: base.isIndex !== false && isIndex }
  const dynamic =
    styleName === null
      ? undefined
      : { style: getLinguiI18nForLang(lang)._(styleName) }
  return isSensitive
    ? createSensitiveMeta(meta, dynamic, lang)
    : createMeta(meta, dynamic, lang)
}
