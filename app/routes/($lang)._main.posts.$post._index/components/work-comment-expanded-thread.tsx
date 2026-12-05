import type { FragmentOf } from "gql.tada"
import { WorkComment } from "~/routes/($lang)._main.posts.$post._index/components/work-comment"
import type { CommentListItemFragment } from "~/routes/($lang)._main.posts.$post._index/components/work-comment-list-queries"
import { WorkCommentReplies } from "~/routes/($lang)._main.posts.$post._index/components/work-comment-replies"
import type {
  WorkCommentListProps,
  WorkCommentListState,
} from "~/routes/($lang)._main.posts.$post._index/hooks/use-work-comment-list"
import { withIconUrlFallback } from "~/utils/with-icon-url-fallback"

/**
 * 「もっと見る」を押したあとのコメントと返信
 */
export function WorkCommentExpandedThread(
  props: Pick<
    WorkCommentListState,
    | "appContext"
    | "canceledCommentIds"
    | "isCreatingCommentLike"
    | "isDeletingCommentLike"
    | "likedCommentIds"
    | "moderationSummaryMap"
    | "newReplyComments"
    | "onCreateCommentLike"
    | "onDeleteComment"
    | "onDeleteCommentLike"
    | "setNewReplyComments"
    | "showNewReplyComments"
    | "userIcon"
    | "hideCommentIds"
  > &
    Pick<
      WorkCommentListProps,
      "isWorkOwnerBlocked" | "workOwnerIconImageURL"
    > & {
      comment: FragmentOf<typeof CommentListItemFragment>
    },
) {
  const {
    appContext,
    canceledCommentIds,
    comment,
    isCreatingCommentLike,
    isDeletingCommentLike,
    likedCommentIds,
    moderationSummaryMap,
    newReplyComments,
    onCreateCommentLike,
    onDeleteComment,
    onDeleteCommentLike,
    setNewReplyComments,
  } = props

  return (
    <div key={comment.id} className="space-y-4">
      <WorkComment
        userId={comment.user?.id ?? ""}
        userIsWithdrawn={comment.user?.isWithdrawn}
        isMine={comment.user?.id === appContext.userId}
        createdAt={comment.createdAt}
        stickerImageURL={comment.sticker?.imageUrl ?? ""}
        stickerTitle={comment.sticker?.title}
        stickerEnTitle={comment.sticker?.enTitle}
        stickerId={comment.sticker?.id}
        stickerAccessType={comment.sticker?.accessType}
        isStickerDownloadable={comment.sticker?.isDownloaded}
        isWorkOwnerLiked={comment.isWorkOwnerLiked}
        workOwnerIconImageURL={withIconUrlFallback(props.workOwnerIconImageURL)}
        userIconImageURL={withIconUrlFallback(comment.user?.iconUrl)}
        userAvatarFrame={comment.user?.avatarFrame}
        isLiked={comment.isLiked && !canceledCommentIds.includes(comment.id)}
        isMuted={Boolean(comment.isMuted)}
        isSensitive={Boolean(comment.isSensitive)}
        moderationSummary={moderationSummaryMap.get(comment.id) ?? null}
        isNowLiked={likedCommentIds.includes(comment.id)}
        likesCount={
          comment.likesCount - (canceledCommentIds.includes(comment.id) ? 1 : 0)
        }
        onCreateCommentLike={() => onCreateCommentLike(comment.id)}
        onDeleteCommentLike={() => onDeleteCommentLike(comment.id)}
        isDisabledCommentLike={!appContext.isLoggedIn}
        isLoadingCommentLike={isCreatingCommentLike || isDeletingCommentLike}
        text={comment.text}
        userName={comment.user?.name}
        userEnName={comment.user?.enName}
        userIsOfficial={comment.user?.isOfficial}
        userIsModerator={comment.user?.isModerator}
        userCommentBadge={comment.user?.commentBadge}
        commentId={comment.id}
        onDeleteComment={() => onDeleteComment(comment.id)}
        isWorkOwnerBlocked={props.isWorkOwnerBlocked}
        onReplyCompleted={(reply) => {
          setNewReplyComments([
            ...newReplyComments,
            { ...reply, replyTargetId: comment.id },
          ])
        }}
      />
      {/* 返信（返信への返信はツリーで、古い順に下へ） */}
      <WorkCommentReplies {...props} />
    </div>
  )
}
