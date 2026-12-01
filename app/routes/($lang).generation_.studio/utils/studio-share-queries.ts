import { graphql } from "gql.tada"

/**
 * 3Dスタジオのシーン・素材の公開（API は aipictors-system の interface/fields/studio-scene）
 */

export const studioSceneCardFields = graphql(
  `fragment StudioSceneCardFields on StudioSceneNode @_unmask {
    id
    nanoid
    kind
    title
    description
    thumbnailUrl
    rating
    license
    likesCount
    usesCount
    createdAt
    tags
    isLiked
    isMine
    isPublic
    isHidden
    user {
      id
      login
      name
      iconUrl
    }
  }`,
)

export const studioScenesQuery = graphql(
  `query StudioScenes($offset: Int!, $limit: Int!, $where: StudioScenesWhereInput) {
    studioScenes(offset: $offset, limit: $limit, where: $where) {
      ...StudioSceneCardFields
    }
    studioScenesCount(where: $where)
  }`,
  [studioSceneCardFields],
)

export const studioSceneQuery = graphql(
  `query StudioScene($nanoid: String!) {
    studioScene(nanoid: $nanoid) {
      ...StudioSceneCardFields
      sceneJson
      updatedAt
    }
  }`,
  [studioSceneCardFields],
)

export const studioSceneTagsQuery = graphql(
  `query StudioSceneTags($search: String!, $limit: Int) {
    studioSceneTags(search: $search, limit: $limit) {
      name
      count
    }
  }`,
)

export const createStudioSceneMutation = graphql(
  `mutation CreateStudioScene($input: CreateStudioSceneInput!) {
    createStudioScene(input: $input) {
      id
      nanoid
    }
  }`,
)

export const deleteStudioSceneMutation = graphql(
  `mutation DeleteStudioScene($nanoid: String!) {
    deleteStudioScene(nanoid: $nanoid)
  }`,
)

export const likeStudioSceneMutation = graphql(
  `mutation LikeStudioScene($nanoid: String!) {
    likeStudioScene(nanoid: $nanoid)
  }`,
)

export const unlikeStudioSceneMutation = graphql(
  `mutation UnlikeStudioScene($nanoid: String!) {
    unlikeStudioScene(nanoid: $nanoid)
  }`,
)

export const recordStudioSceneUseMutation = graphql(
  `mutation RecordStudioSceneUse($nanoid: String!) {
    recordStudioSceneUse(nanoid: $nanoid)
  }`,
)

export const reportStudioSceneMutation = graphql(
  `mutation ReportStudioScene($input: ReportStudioSceneInput!) {
    reportStudioScene(input: $input)
  }`,
)

export const studioShareViewerTokenQuery = graphql(
  `query StudioShareViewerToken {
    viewer {
      id
      token
    }
  }`,
)
