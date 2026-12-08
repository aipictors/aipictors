import { msg } from "@lingui/core/macro"
import { config } from "~/config"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import {
  DEFAULT_LOCALE,
  LOCALES,
  type SupportedLocale,
} from "~/lib/i18n/locales"
import { toLocalePathPrefix } from "~/utils/locale-path"

/**
 * トップページ用のサイト全体の構造化データ（WebSite / Organization）。
 * 検索エンジンのサイト名表示・サイト内検索ボックス・ナレッジパネルの手がかりになる。
 */
export function createSiteJsonLd(lang: SupportedLocale) {
  const siteUrl = config.siteURL
  const homeUrl =
    lang === DEFAULT_LOCALE
      ? `${siteUrl}/`
      : `${siteUrl}${toLocalePathPrefix(lang)}`

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: homeUrl,
        name: "Aipictors",
        alternateName: ["AIピクターズ", "Aipictors（AIピクターズ）"],
        description: getLinguiI18n(lang)._(
          msg({
            message:
              "Aipictors（AIピクターズ）は、AIイラスト・AIフォト・プロンプトを投稿・閲覧・生成できる日本のAI画像投稿サイトです。",
            context: "meta",
          }),
        ),
        // 検索に出している全言語（以前は日本語・英語だけ）
        inLanguage: LOCALES.filter((item) => item.isIndexed).map(
          (item) => item.hreflang,
        ),
        publisher: { "@id": `${siteUrl}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteUrl}/search?tag={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "Aipictors",
        alternateName: "AIピクターズ",
        legalName: "Aipictors株式会社",
        foundingDate: "2022-11",
        email: "aipictors@gmail.com",
        url: `${siteUrl}/`,
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/icon.png`,
        },
        sameAs: [
          "https://x.com/AIPICTORS",
          "https://www.instagram.com/aipictors",
          "https://github.com/aipictors",
          "https://discord.gg/7jA2MmtvtR",
        ],
      },
    ],
  }
}
