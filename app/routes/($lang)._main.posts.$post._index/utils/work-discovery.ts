import type { FragmentOf } from "gql.tada"
import type { PhotoAlbumListWorkFragment } from "~/components/responsive-photo-works-album"
import { trimTitleTranslations } from "~/utils/trim-title-translations"
import type { SupportedLocale } from "~/lib/i18n/locales"
import type { StyleCreatorItem } from "~/components/style-creators/style-creator-card"

/**
 * 作品ページの下の一覧（おすすめ・この絵柄が好きなら・前日ランキング・同じお題・同じモデル・新着・人気のタグ）。取得は work-discovery.server.ts
 */

export type DiscoveryRating = "G" | "R15" | "R18" | "R18G"

type DiscoveryWork = FragmentOf<typeof PhotoAlbumListWorkFragment>

export type WorkDiscovery = {
  tagName: string | null
  /** tagName の英語名（ない・古いキャッシュでは null か undefined） */
  tagEnName?: string | null
  /** tagName の画面の言語の名前（API の localizedTagNames。取っていない・古いキャッシュでは undefined） */
  tagLocalizedName?: string | null
  tagWorks: DiscoveryWork[]
  awardDate: { year: number; month: number; day: number } | null
  awardWorks: DiscoveryWork[]
  theme: { title: string; enTitle?: string | null; dateText: string } | null
  themeWorks: DiscoveryWork[]
  /** 同じモデルの作品（モデルが分からない作品は null） */
  modelName: string | null
  modelWorks: DiscoveryWork[]
  newWorks: DiscoveryWork[]
  hotTags: string[]
  /** hotTags と同じ順の英語名（ない・古いキャッシュでは null か undefined） */
  hotTagEnNames?: (string | null)[]
  /** hotTags と同じ順の名前の訳（全言語。古いキャッシュにはない） */
  hotTagTranslations?: ({ locale: string; text: string }[] | null)[]
  /** この絵柄が好きなら: 作者と絵柄・よく描くものが近い作家（作者ごとに同じ。古いキャッシュにはない） */
  styleCreators?: StyleCreatorItem[]
}

/**
 * おすすめに使うタグ。同じ作品ページは毎回同じタグにする（配信のキャッシュと HTML がずれないように）。
 * 作品の番号でタグを散らして、同じ作者の作品が全部同じタグの一覧にならないようにする
 */
export function pickDiscoveryTag(
  workId: string,
  tagNames: string[],
): string | null {
  if (tagNames.length === 0) return null
  const seed = Number.parseInt(workId.replace(/\D/g, "").slice(-6) || "0", 10)
  return tagNames[seed % tagNames.length] ?? null
}

/** 全年齢の作品は全年齢、R15 の作品は全年齢と R15、R18 の作品は R18 と R18G を並べる */
export function toDiscoveryRatings(
  rating: DiscoveryRating | null,
): DiscoveryRating[] {
  if (rating === "R18" || rating === "R18G") return ["R18", "R18G"]
  if (rating === "R15") return ["G", "R15"]
  return ["G"]
}

/** 一覧の作品の題名の訳を、この画面の言語と英語の分だけにする（HTML に 16 言語分を載せない） */
export const trimDiscoveryTranslations = (
  discovery: WorkDiscovery,
  locale: SupportedLocale,
): WorkDiscovery => ({
  ...discovery,
  tagWorks: trimTitleTranslations(discovery.tagWorks, locale),
  awardWorks: trimTitleTranslations(discovery.awardWorks, locale),
  themeWorks: trimTitleTranslations(discovery.themeWorks, locale),
  modelWorks: trimTitleTranslations(discovery.modelWorks, locale),
  newWorks: trimTitleTranslations(discovery.newWorks, locale),
  styleCreators: discovery.styleCreators?.map((creator) => ({
    ...creator,
    works: trimTitleTranslations(creator.works, locale),
  })),
})
