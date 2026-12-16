import { graphql } from "gql.tada"

const PanelLikedFragment = graphql(
  `fragment PanelLiked on LikedWorkNotificationNode @_unmask {
    id
    createdAt
    count
    work { id title enTitle smallThumbnailImageURL }
    user { id name iconUrl }
  }`,
)

const PanelCommentFragment = graphql(
  `fragment PanelComment on WorkCommentNotificationNode @_unmask {
    id
    createdAt
    message
    work { id title enTitle smallThumbnailImageURL }
    user { id name iconUrl }
    sticker { id imageUrl }
    myReplies { id text sticker { id imageUrl } }
    isLikedByMe
    support { freeCoinAmount premiumCoinAmount totalPt }
    replyTargetCommentId
  }`,
)

const PanelReplyFragment = graphql(
  `fragment PanelReply on WorkCommentReplyNotificationNode @_unmask {
    id
    createdAt
    message
    work { id title enTitle smallThumbnailImageURL }
    user { id name iconUrl }
    sticker { id imageUrl }
    support { freeCoinAmount premiumCoinAmount totalPt }
    replyTargetCommentId
    comment { id text sticker { id imageUrl } user { id name } }
  }`,
)

const PanelFollowFragment = graphql(
  `fragment PanelFollow on FollowNotificationNode @_unmask {
    id
    createdAt
    isMutual
    user { id name iconUrl isFollowee }
  }`,
)

const PanelAwardFragment = graphql(
  `fragment PanelAward on WorkAwardNotificationNode @_unmask {
    id
    createdAt
    message
    work { id title enTitle smallThumbnailImageURL }
    user { id name iconUrl }
  }`,
)

// message はここだけ String! で、ほかの種類の message（String）と同じ名前だと一覧の問い合わせ全体が検証で弾かれるので別名で取る
const PanelRequestFragment = graphql(
  `fragment PanelRequest on RequestNotificationNode @_unmask {
    id
    createdAt
    requestMessage: message
    requestId
    user { id name iconUrl }
  }`,
)

export const panelNotificationsQuery = graphql(
  `query PanelNotifications($offset: Int!, $limit: Int!, $where: NotificationsWhereInput) {
    viewer {
      id
      notifications(offset: $offset, limit: $limit, where: $where) {
        __typename
        ... on LikedWorkNotificationNode { ...PanelLiked }
        ... on WorkCommentNotificationNode { ...PanelComment }
        ... on WorkCommentReplyNotificationNode { ...PanelReply }
        ... on FollowNotificationNode { ...PanelFollow }
        ... on WorkAwardNotificationNode { ...PanelAward }
        ... on RequestNotificationNode { ...PanelRequest }
      }
    }
  }`,
  [
    PanelLikedFragment,
    PanelCommentFragment,
    PanelReplyFragment,
    PanelFollowFragment,
    PanelAwardFragment,
    PanelRequestFragment,
  ],
)

export const panelMessagesQuery = graphql(
  `query PanelMessages($limit: Int!) {
    viewer {
      id
      supportMessages(offset: 0, limit: $limit) {
        id
        text
        createdAt
        user { id iconUrl }
      }
    }
  }`,
)
