import type { MetaDescriptor } from "@remix-run/cloudflare"
import { usesEnglishContent } from "~/lib/i18n/locales"

/**
 * 検索に載せない作品ページの言語版の robots。作品・作者へのリンクはたどってもらう。
 * - 全年齢の作品は、タイトルの訳がない言語版（app/utils/content-locale-index.ts）
 * - R18 の作品（/en/r/posts/:id など）は、日本語以外の全言語（検索の言語版を広げない）
 * hreflang・サイトマップからも外している（app/utils/locale-path.ts）
 */
export const ENGLISH_WORK_ROBOTS = "noindex, follow"

export const isEnglishLang = (lang: string | undefined) =>
  usesEnglishContent(lang)

/**
 * 検索に載せない言語版なら robots を noindex, follow にする。
 * もともと noindex の作品（未成年を連想させる R18 など）はそのまま
 */
export const withWorkRobots = (
  metaTags: MetaDescriptor[],
  isIndexed: boolean,
): MetaDescriptor[] => {
  if (isIndexed) {
    return metaTags
  }
  return metaTags.map((tag) =>
    "name" in tag &&
    tag.name === "robots" &&
    typeof tag.content === "string" &&
    !tag.content.startsWith("noindex")
      ? { ...tag, content: ENGLISH_WORK_ROBOTS }
      : tag,
  )
}

/**
 * 日本語以外の作品ページなら robots を noindex, follow にする（R18 の作品ページ）
 */
export const withEnglishWorkRobots = (
  metaTags: MetaDescriptor[],
  lang: string | undefined,
): MetaDescriptor[] => withWorkRobots(metaTags, !isEnglishLang(lang))
