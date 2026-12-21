import { graphql } from "gql.tada"

export const VideoGenerationTaskFields = graphql(
  `fragment VideoGenerationTaskFields on VideoGenerationTask @_unmask {
    id
    nanoid
    mode
    quality
    durationSec
    width
    height
    prompt
    status
    progress
    aspect
    isFree
    costCoins
    resultUrl
    thumbUrl
    startImageUrl
    engine
    error
    createdAt
  }`,
)

export const VideoGenerationConfigQuery = graphql(
  `query VideoGenerationConfig {
    videoGenerationConfig {
      enabled
      maxPending
      usedToday
      perDay
      canUse
      canUsePro
      maxSec
      maxSecPro
      durations
      freeSlotMaxSec
      premiumOnly
      queueLength
      freePerMonth
      freeUsedThisMonth
      freeLeftThisMonth
      suspendedUntil
      h3Available
      nsfwAvailable
      nsfwT2vAvailable
      costs {
        quality
        durationSec
        coins
      }
    }
  }`,
)

export const VideoGenerationTasksQuery = graphql(
  `query VideoGenerationTasks($limit: Int, $offset: Int) {
    videoGenerationTasks(limit: $limit, offset: $offset) {
      ...VideoGenerationTaskFields
    }
  }`,
  [VideoGenerationTaskFields],
)

export const CreateVideoGenerationTaskMutation = graphql(
  `mutation CreateVideoGenerationTask($input: CreateVideoGenerationTaskInput!) {
    createVideoGenerationTask(input: $input) {
      ...VideoGenerationTaskFields
    }
  }`,
  [VideoGenerationTaskFields],
)

export const CancelVideoGenerationTaskMutation = graphql(
  `mutation CancelVideoGenerationTask($input: CancelVideoGenerationTaskInput!) {
    cancelVideoGenerationTask(input: $input) {
      ...VideoGenerationTaskFields
    }
  }`,
  [VideoGenerationTaskFields],
)

export const DeleteVideoGenerationTaskMutation = graphql(
  `mutation DeleteVideoGenerationTask($input: DeleteVideoGenerationTaskInput!) {
    deleteVideoGenerationTask(input: $input)
  }`,
)

/** 機能フラグだけを軽く見る（生成ページの入口用） */
export const VideoGenerationEnabledQuery = graphql(
  `query VideoGenerationEnabled {
    videoGenerationConfig {
      enabled
    }
  }`,
)
