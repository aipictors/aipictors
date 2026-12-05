import { graphql } from "gql.tada"

// 作品一覧などがコメント UI 全体を読み込まずに使えるよう、フラグメントだけを分けている
export const WorkCommentFragment = graphql(
  `fragment WorkComment on CommentNode @_unmask  {
    id
    createdAt
    text
    likesCount
    isWorkOwnerLiked
    isLiked
    user {
      id
      name
      enName
      login
      isOfficial
      isModerator
      isWithdrawn
      iconUrl
      avatarFrame {
        id
        frameType
        backgroundStyle
        overlayImageUrl
        borderPadding
      }
      nanoid
      commentBadge {
        level
        achievement {
          key
          name
          enName
          tier
          isHidden
        }
      }
    }
    sticker {
      id
      imageUrl
      title
      enTitle
      isDownloaded
      likesCount
      usesCount
      downloadsCount
      accessType
    }
    isMuted
    isSensitive
    replyToCommentId
  }`,
)
