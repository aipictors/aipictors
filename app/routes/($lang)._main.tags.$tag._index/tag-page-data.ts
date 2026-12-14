import { graphql } from "gql.tada"
import { PhotoAlbumWorkFragment } from "~/components/responsive-photo-works-album"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import { loaderClient } from "~/lib/loader-client"
import {
  TAG_PAGE_SIZE,
  type TagPagePeriod,
  type TagPageStyle,
  type TagPageWorkType,
  toPeriodStartDate,
} from "~/routes/($lang)._main.tags.$tag._index/tag-page-query"

/**
 * タグページの作品の取得（全年齢 /tags/:tag と R18 /r/tags/:tag で共通）
 */

type TagWork = NonNullable<Awaited<ReturnType<typeof fetchTagWorks>>>[number]

type TagWorksFilter = {
  tagName: string
  orderBy: IntrospectionEnum<"WorkOrderBy">
  sort: "ASC" | "DESC"
  ratings: ("G" | "R15" | "R18" | "R18G")[]
  hasPrompt: boolean
  isSensitive: boolean
  period?: TagPagePeriod | null
  workType?: TagPageWorkType | null
  style?: TagPageStyle | null
  isFollowing?: boolean
}

/**
 * tagWorks の条件（サーバーの一覧と、ブラウザで読むフォロー中の一覧で同じ条件にする）
 */
export const toTagWorksWhere = (props: TagWorksFilter) => ({
  tagNames: [props.tagName],
  orderBy: props.orderBy,
  sort: props.sort,
  ratings: props.ratings,
  ...(props.hasPrompt && { hasPrompt: true, isPromptPublic: true }),
  ...(props.isSensitive && { isSensitive: true }),
  ...(props.period && {
    createdAtAfter: toPeriodStartDate(props.period),
  }),
  ...(props.workType && { workTypes: [props.workType] }),
  ...(props.style && { style: props.style }),
  ...(props.isFollowing && { isFollowing: true }),
  isNowCreatedAt: true,
})

export async function fetchTagWorks(
  props: Omit<TagWorksFilter, "isFollowing"> & { page: number },
) {
  const resp = await loaderClient.query({
    query: tagPageWorksQuery,
    variables: {
      offset: props.page * TAG_PAGE_SIZE,
      limit: TAG_PAGE_SIZE,
      where: toTagWorksWhere(props),
    },
  })
  return resp.data.tagWorks
}

/** 「今週の人気」の帯に出す件数（今週の新着の数もこの件数まで数える） */
export const TAG_WEEKLY_LIMIT = 24

/**
 * この 1 週間に投稿された作品のいいね順（上の帯「今週の人気」と、今週の新着の数）。
 * 期間で絞った一覧（?period=week）の 1 ページ目と同じ条件なので、API が並べた結果（日付で丸めた条件ごとに数時間）を共有する
 */
export async function fetchTagWeeklyWorks(props: {
  tagName: string
  ratings: ("G" | "R15" | "R18" | "R18G")[]
  isSensitive: boolean
}) {
  const resp = await loaderClient.query({
    query: tagPageWeeklyWorksQuery,
    variables: {
      offset: 0,
      limit: TAG_WEEKLY_LIMIT,
      where: {
        tagNames: [props.tagName],
        orderBy: "LIKES_COUNT",
        sort: "DESC",
        ratings: props.ratings,
        ...(props.isSensitive && { isSensitive: true }),
        createdAtAfter: toPeriodStartDate("week"),
        isNowCreatedAt: true,
      },
    },
  })
  return resp.data.tagWorks
}

/** 作品に付けたモデルが分からない・その他のときの名前（CustomModel、CustomModel(その他) など。数えない） */
const isUnknownModelName = (name: string) =>
  /^(?:custommodel|不明|unknown|その他|other)/i.test(name)

/**
 * 一覧の作品でよく使われているモデル（プロンプトを公開している作品だけ API がモデル名を返す）
 */
export const collectModels = (
  works: { id: string; model?: string | null }[],
) => {
  const counts = new Map<string, number>()
  const seen = new Set<string>()
  for (const work of works) {
    if (seen.has(work.id)) continue
    seen.add(work.id)
    const name = work.model?.trim()
    if (!name || isUnknownModelName(name)) continue
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return Array.from(counts.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }))
}

export async function fetchTagWorksCount(
  tagName: string,
  ratings: ("G" | "R15" | "R18" | "R18G")[],
) {
  const resp = await loaderClient.query({
    query: tagPageWorksCountQuery,
    variables: { where: { tagName, ratings } },
  })
  return resp.data.tagWorksCount
}

/**
 * 一覧に出ている作品のタグから、よく一緒に付けられているタグを数える（英語名は作品の enTagNames から）
 */
export const collectRelatedTags = (
  works: Pick<TagWork, "tagNames" | "enTagNames">[],
  tagName: string,
) => {
  const counts = new Map<string, number>()
  const enNames = new Map<string, string>()
  const current = tagName.toLowerCase()
  for (const work of works) {
    const seen = new Set<string>()
    work.tagNames.forEach((name, index) => {
      const trimmed = name.trim()
      if (trimmed.length === 0 || trimmed.toLowerCase() === current) return
      const enName = work.enTagNames?.[index]?.trim()
      if (enName && !enNames.has(trimmed)) enNames.set(trimmed, enName)
      if (seen.has(trimmed)) return
      seen.add(trimmed)
      counts.set(trimmed, (counts.get(trimmed) ?? 0) + 1)
    })
  }
  return Array.from(counts.entries())
    .filter(([, count]) => count >= 2 || works.length < 8)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 24)
    .map(([name, count]) => ({
      name,
      enName: enNames.get(name) ?? null,
      count,
    }))
}

/**
 * 一覧に出ている作品の投稿者（作品数の多い順）
 */
export const collectCreators = (works: TagWork[]) => {
  const creators = new Map<
    string,
    { id: string; name: string; iconUrl: string | null; count: number }
  >()
  for (const work of works) {
    if (!work.user) continue
    const current = creators.get(work.user.id)
    if (current) {
      current.count += 1
    } else {
      creators.set(work.user.id, {
        id: work.user.id,
        name: work.user.name,
        iconUrl: work.user.iconUrl ?? null,
        count: 1,
      })
    }
  }
  return Array.from(creators.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
}

/**
 * 上の枠の数字・今週の人気・よく使われるモデル（全年齢と R18 のタグページで共通）
 */
export const toTagHighlights = (
  works: { id: string; model?: string | null }[],
  weeklyWorks: Awaited<ReturnType<typeof fetchTagWeeklyWorks>>,
) => ({
  // TAG_WEEKLY_LIMIT 件まで数える（それ以上は「24件以上」）
  weeklyCount: weeklyWorks.length,
  weeklyWorks: weeklyWorks
    .slice(0, 8)
    .map(({ model: _model, ...work }) => work),
  models: collectModels([...works, ...weeklyWorks]),
})

export const tagPageWorksQuery = graphql(
  `query TagPageWorks($offset: Int!, $limit: Int!, $where: WorksWhereInput) {
    tagWorks(offset: $offset, limit: $limit, where: $where) {
      ...PhotoAlbumWork
      tagNames
      enTagNames
      createdAt
      model
    }
  }`,
  [PhotoAlbumWorkFragment],
)

const tagPageWeeklyWorksQuery = graphql(
  `query TagPageWeeklyWorks($offset: Int!, $limit: Int!, $where: WorksWhereInput) {
    tagWorks(offset: $offset, limit: $limit, where: $where) {
      id
      title
      enTitle
      titleTranslations { locale text }
      sourceLocale
      type
      rating
      smallThumbnailImageURL
      smallThumbnailImageWidth
      smallThumbnailImageHeight
      thumbnailImagePosition
      likesCount
      createdAt
      model
      user {
        id
        name
        iconUrl
      }
    }
  }`,
)

const tagPageWorksCountQuery = graphql(
  `query TagPageWorksCount($where: TagWorksCountWhereInput!) {
    tagWorksCount(where: $where)
  }`,
)
