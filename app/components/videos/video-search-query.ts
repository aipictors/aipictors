import { graphql, type ResultOf } from "gql.tada"

export const VideoSearchWorkFragment = graphql(
  `fragment VideoSearchWork on WorkNode @_unmask {
    id
    title
    enTitle
    titleTranslations { locale text }
    sourceLocale
    rating
    model
    likesCount
    viewsCount
    commentsCount
    createdAt
    url
    videoDurationSeconds
    smallThumbnailImageURL
    smallThumbnailImageWidth
    smallThumbnailImageHeight
    largeThumbnailImageURL
    largeThumbnailImageWidth
    largeThumbnailImageHeight
    user {
      id
      name
      iconUrl
    }
  }`,
)

export type VideoSearchWork = ResultOf<typeof VideoSearchWorkFragment>

export const VideoSearchWorksQuery = graphql(
  `query VideoSearchWorks($offset: Int!, $limit: Int!, $where: WorksWhereInput!) {
    works(offset: $offset, limit: $limit, where: $where) {
      ...VideoSearchWork
    }
    worksCount(where: $where)
  }`,
  [VideoSearchWorkFragment],
)

/** 入口（動画の総数・人気の動画のタグ・動画 AI の候補） */
export const VideoSearchEntryQuery = graphql(
  `query VideoSearchEntry($totalWhere: WorksWhereInput!, $tagSourceWhere: WorksWhereInput!) {
    totalCount: worksCount(where: $totalWhere)
    tagSource: works(offset: 0, limit: 80, where: $tagSourceWhere) {
      id
      tagNames
    }
    aiModels(offset: 0, limit: 400, where: {}) {
      id
      name
      workModelId
    }
  }`,
)

/**
 * 年齢区分を指定しても別の区分が返ることがあるので、区分でも確かめる
 */
export const filterVideoWorksByRatings = (
  works: readonly VideoSearchWork[],
  ratings: readonly string[],
) => works.filter((work) => ratings.includes(work.rating ?? ""))
