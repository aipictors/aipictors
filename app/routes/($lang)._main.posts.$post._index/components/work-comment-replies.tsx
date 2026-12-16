import { useLingui } from "@lingui/react/macro"
import type { FragmentOf } from "gql.tada"
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react"
import { useState } from "react"
import type { CommentListItemFragment } from "~/routes/($lang)._main.posts.$post._index/components/work-comment-list-queries"
import type { Comment } from "~/routes/($lang)._main.posts.$post._index/components/work-comment-list-utils"
import { WorkCommentResponse } from "~/routes/($lang)._main.posts.$post._index/components/work-comment-response"
import type {
  WorkCommentListProps,
  WorkCommentListState,
} from "~/routes/($lang)._main.posts.$post._index/hooks/use-work-comment-list"
import {
  buildReplyTree,
  INITIAL_NESTED_REPLIES,
  INITIAL_ROOT_REPLIES,
  MAX_REPLY_INDENT_DEPTH,
  MORE_REPLIES_STEP,
  type ReplyTreeNode,
} from "~/routes/($lang)._main.posts.$post._index/utils/comment-reply-tree"
import { cn } from "~/lib/utils"
import { withIconUrlFallback } from "~/utils/with-icon-url-fallback"

type Props = Pick<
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
  Pick<WorkCommentListProps, "isWorkOwnerBlocked" | "workOwnerIconImageURL"> & {
    comment: FragmentOf<typeof CommentListItemFragment>
  }

/**
 * コメントへの返信をツリーで出す（返信への返信は返した先の下に字下げして、古い順に下へ進む）。
 * 「返信を非表示」で畳め（最初は表示）、多いときは途中まで出して「続きを見る」で足す
 */
export function WorkCommentReplies(props: Props) {
  const { comment } = props
  const hidden = new Set(props.hideCommentIds)
  const replies: Comment[] = [
    ...(comment.responses ?? []),
    ...(props.showNewReplyComments ?? []).filter(
      (reply) => reply.replyTargetId === comment.id,
    ),
  ].filter((reply) => !hidden.has(reply.id))

  const tree = buildReplyTree(replies)
  if (tree.length === 0) return null

  const names = new Map(replies.map((reply) => [reply.id, reply.user?.name]))

  return (
    <ReplyList
      {...props}
      nodes={tree}
      total={replies.length}
      depth={0}
      names={names}
    />
  )
}

type ListProps = Props & {
  nodes: ReplyTreeNode<Comment>[]
  /** この下にある返信の数（孫以下も含む。「返信を非表示」に出す） */
  total: number
  depth: number
  names: Map<string, string | undefined>
}

function ReplyList(props: ListProps) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(true)
  const [limit, setLimit] = useState(
    props.depth === 0 ? INITIAL_ROOT_REPLIES : INITIAL_NESTED_REPLIES,
  )
  const total = props.total
  const shown = props.nodes.slice(0, limit)
  const rest = props.nodes.length - shown.length
  // 深くなりすぎたら字下げをやめて同じ深さに並べる（スマホで本文が細くならないように）
  const indent = props.depth < MAX_REPLY_INDENT_DEPTH

  return (
    <div
      className={cn(
        // 上（親のコメント・返信）との間と、下（返信）との間を同じにする
        "flex flex-col",
        props.depth === 0 ? "gap-4" : "gap-3",
        indent && "ml-5 md:ml-[52px]",
      )}
      data-testid="comment-reply-list"
      data-depth={props.depth}
    >
      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        className="flex min-h-6 w-fit items-center gap-1 text-foreground text-xs hover:underline"
        aria-expanded={isOpen}
        data-testid="comment-replies-toggle"
      >
        {isOpen ? (
          <ChevronUpIcon className="size-3.5" />
        ) : (
          <ChevronDownIcon className="size-3.5" />
        )}
        {isOpen ? t`返信を非表示（${total}件）` : t`返信を表示（${total}件）`}
      </button>
      {isOpen && (
        <div className="space-y-4">
          {shown.map((node) => (
            <ReplyItem key={node.reply.id} {...props} node={node} />
          ))}
          {rest > 0 && (
            <button
              type="button"
              onClick={() => setLimit((value) => value + MORE_REPLIES_STEP)}
              className="flex min-h-6 items-center gap-1 pl-4 text-foreground text-xs hover:underline"
              data-testid="comment-replies-more"
            >
              <ChevronDownIcon className="size-3.5" />
              {t`続きを見る（残り${rest}件）`}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function ReplyItem(props: ListProps & { node: ReplyTreeNode<Comment> }) {
  const {
    appContext,
    canceledCommentIds,
    comment,
    likedCommentIds,
    moderationSummaryMap,
    node,
  } = props
  const reply = node.reply
  const isLiked = reply.isLiked && !canceledCommentIds.includes(reply.id)
  // 字下げの上限より深い返信は、誰への返信か分かるように返信先の名前を出す
  const replyToUserName =
    props.depth >= MAX_REPLY_INDENT_DEPTH && reply.replyToCommentId
      ? props.names.get(reply.replyToCommentId)
      : undefined

  return (
    <div className="space-y-3">
      <WorkCommentResponse
        isNested
        userId={reply.user?.id ?? ""}
        userIsWithdrawn={reply.user?.isWithdrawn}
        isMine={reply.user?.id === appContext.userId}
        createdAt={reply.createdAt}
        stickerImageURL={reply.sticker?.imageUrl ?? ""}
        stickerTitle={reply.sticker?.title}
        stickerEnTitle={reply.sticker?.enTitle}
        stickerId={reply.sticker?.id}
        stickerAccessType={reply.sticker?.accessType}
        isStickerDownloadable={reply.sticker?.isDownloaded}
        isWorkOwnerLiked={reply.isWorkOwnerLiked}
        workOwnerIconImageURL={withIconUrlFallback(props.workOwnerIconImageURL)}
        isDisabledCommentLike={!appContext.isLoggedIn}
        isLoadingCommentLike={
          props.isCreatingCommentLike || props.isDeletingCommentLike
        }
        text={reply.text}
        userIconImageURL={withIconUrlFallback(reply.user?.iconUrl)}
        userAvatarFrame={reply.user?.avatarFrame}
        isLiked={isLiked}
        isMuted={Boolean(reply.isMuted)}
        isSensitive={Boolean(reply.isSensitive)}
        moderationSummary={moderationSummaryMap.get(reply.id) ?? null}
        isNowLiked={likedCommentIds.includes(reply.id)}
        likesCount={
          reply.likesCount - (canceledCommentIds.includes(reply.id) ? 1 : 0)
        }
        onCreateCommentLike={() => props.onCreateCommentLike(reply.id)}
        onDeleteCommentLike={() => props.onDeleteCommentLike(reply.id)}
        userName={reply.user?.name}
        userEnName={reply.user?.enName}
        userIsOfficial={reply.user?.isOfficial}
        userIsModerator={reply.user?.isModerator}
        userCommentBadge={reply.user?.commentBadge}
        replyId={reply.id}
        targetCommentId={comment.id}
        replyToUserName={replyToUserName}
        iconUrl={withIconUrlFallback(props.userIcon)}
        onDeleteComment={() => props.onDeleteComment(reply.id)}
        isWorkOwnerBlocked={props.isWorkOwnerBlocked}
        onReplyCompleted={(created) => {
          props.setNewReplyComments([
            ...props.newReplyComments,
            {
              ...created,
              // 返した先が分からない応答でも、この返信の下に出す
              replyToCommentId: created.replyToCommentId ?? reply.id,
              replyTargetId: comment.id,
            },
          ])
        }}
      />
      {node.children.length > 0 && (
        <ReplyList
          {...props}
          nodes={node.children}
          total={node.descendantCount}
          depth={props.depth + 1}
        />
      )}
    </div>
  )
}
