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

/** 下の一覧を選ぶための作品の情報（fetchWorkDiscovery に渡す。ブラウザから /api/work-discovery にも送る） */
export type WorkDiscoveryTarget = {
  id: string
  rating: DiscoveryRating | null
  tagNames: string[]
  /** tagNames と同じ順の英語名 */
  enTagNames?: (string | null)[]
  /** tagNames と同じ順の画面の言語の名前（API の localizedTagNames） */
  localizedTagNames?: (string | null)[]
  dailyTheme: {
    id: string
    title: string
    enTitle?: string | null
    dateText: string
  } | null
  model: string | null
  /** 作者のユーザー ID（この絵柄が好きなら に使う。分からなければ null） */
  authorUserId?: string | null
}

/** 最初の HTML の描画にだけ下の一覧を渡すキー（app/lib/ssr-only-data.tsx） */
export const WORK_DISCOVERY_SSR_KEY = "work-discovery"

/**
 * 作品のデータから一覧を選ぶための情報だけを取り出す（ローダーのデータに入れて、ブラウザから一覧を取り直すときに使う）。
 * お題は表示に使う項目だけにする
 */
export function toWorkDiscoveryTarget(work: {
  id: string
  rating?: string | null
  tagNames?: string[] | null
  enTagNames?: (string | null)[] | null
  localizedTagNames?: (string | null)[] | null
  dailyTheme?: {
    id: string
    title: string
    enTitle?: string | null
    dateText: string
  } | null
  model?: string | null
  user?: { id: string } | null
}): WorkDiscoveryTarget {
  const rating = work.rating
  return {
    id: work.id,
    rating:
      rating === "G" || rating === "R15" || rating === "R18" || rating === "R18G"
        ? rating
        : null,
    tagNames: work.tagNames ?? [],
    enTagNames: work.enTagNames ?? [],
    localizedTagNames: work.localizedTagNames ?? undefined,
    dailyTheme: work.dailyTheme
      ? {
          id: work.dailyTheme.id,
          title: work.dailyTheme.title,
          enTitle: work.dailyTheme.enTitle ?? null,
          dateText: work.dailyTheme.dateText,
        }
      : null,
    model: work.model ?? null,
    authorUserId: work.user?.id ?? null,
  }
}

const isNullableStringArray = (value: unknown): value is (string | null)[] =>
  Array.isArray(value) &&
  value.length <= 64 &&
  value.every(
    (item) => item === null || (typeof item === "string" && item.length <= 100),
  )

const isShortString = (value: unknown, max = 100): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= max

/**
 * /api/work-discovery に届いた値を確かめる（ブラウザから来るので形と長さを見る。形が違えば null）
 */
export function parseWorkDiscoveryTarget(
  value: unknown,
): WorkDiscoveryTarget | null {
  if (value === null || typeof value !== "object") return null
  const v = value as Record<string, unknown>
  if (!isShortString(v.id, 20) || !/^\d+$/.test(v.id)) return null
  if (
    v.rating !== null &&
    v.rating !== "G" &&
    v.rating !== "R15" &&
    v.rating !== "R18" &&
    v.rating !== "R18G"
  ) {
    return null
  }
  if (
    !isNullableStringArray(v.tagNames) ||
    v.tagNames.some((tag) => tag === null)
  ) {
    return null
  }
  if (v.enTagNames !== undefined && !isNullableStringArray(v.enTagNames)) {
    return null
  }
  if (
    v.localizedTagNames !== undefined &&
    !isNullableStringArray(v.localizedTagNames)
  ) {
    return null
  }
  let dailyTheme: WorkDiscoveryTarget["dailyTheme"] = null
  if (v.dailyTheme !== null && v.dailyTheme !== undefined) {
    const theme = v.dailyTheme as Record<string, unknown>
    if (
      typeof theme !== "object" ||
      !isShortString(theme.id, 20) ||
      !isShortString(theme.title) ||
      !isShortString(theme.dateText, 20) ||
      (theme.enTitle != null && !isShortString(theme.enTitle))
    ) {
      return null
    }
    dailyTheme = {
      id: theme.id,
      title: theme.title,
      enTitle: (theme.enTitle as string | null | undefined) ?? null,
      dateText: theme.dateText,
    }
  }
  if (v.model !== null && v.model !== undefined && !isShortString(v.model)) {
    return null
  }
  if (
    v.authorUserId !== null &&
    v.authorUserId !== undefined &&
    !isShortString(v.authorUserId, 40)
  ) {
    return null
  }
  return {
    id: v.id,
    rating: v.rating,
    tagNames: v.tagNames as string[],
    enTagNames: v.enTagNames,
    localizedTagNames: v.localizedTagNames,
    dailyTheme,
    model: (v.model as string | null | undefined) ?? null,
    authorUserId: (v.authorUserId as string | null | undefined) ?? null,
  }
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
