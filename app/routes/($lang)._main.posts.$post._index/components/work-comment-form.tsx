import { useLingui } from "@lingui/react/macro"
import { useApolloClient } from "@apollo/client/index"
import { Loader2Icon, SendHorizontalIcon } from "lucide-react"
import { AutoResizeTextarea } from "~/components/auto-resize-textarea"
import {
  CommentFieldWithStamp,
  commentFieldTextareaClassName,
  commentFieldTextareaMinHeight,
} from "~/components/comment-field-with-stamp"
import { Button } from "~/components/ui/button"
import { UserAvatarWithFrame } from "~/components/user/user-avatar-with-frame"
import { prefetchViewerStickers } from "~/routes/($lang)._main.posts.$post._index/components/sticker-dialog"
import type { WorkCommentListState } from "~/routes/($lang)._main.posts.$post._index/hooks/use-work-comment-list"
import { isUserAvatarDecoration } from "~/utils/user-avatar-frame"
import { toIconImageUrl } from "~/utils/with-icon-url-fallback"

/**
 * コメントの入力欄。入力欄の中の右にスタンプボタン、入力欄の外の右に送信ボタン。
 * 「隠し付き」は使われていなかったので廃止（既にある隠し付きコメントは今までどおり伏せて表示する）。
 * 作品への推し（推し付きコメント）は終了したので、推しの欄は出さない。推しは作者の欄の「作者を推す」から
 */
export function WorkCommentForm(
  props: WorkCommentListState & { isWorkOwnerBlocked?: boolean },
) {
  const { t } = useLingui()
  const client = useApolloClient()
  const {
    appContext,
    authContext,
    comment,
    isCreatingWorkComment,
    onOpen,
    onWorkComment,
    setComment,
    userAvatarFrame,
    userIcon,
  } = props

  const isDisabled = !authContext.isLoggedIn || props.isWorkOwnerBlocked
  const canSend = comment.trim().length > 0

  return (
    <div className="flex w-full items-end gap-2">
      <div className="mr-1 mb-0.5 shrink-0">
        <UserAvatarWithFrame
          alt={appContext.displayName ?? ""}
          frame={userAvatarFrame}
          // アイコンの外にはみ出す装飾は、左端で画面の外に切れないように間を空ける
          frameClassName={
            isUserAvatarDecoration(userAvatarFrame) ? "ml-2.5" : undefined
          }
          isAnimated={false}
          sizeClassName="size-10 shrink-0"
          src={toIconImageUrl(userIcon)}
        />
      </div>
      <CommentFieldWithStamp
        disabled={isDisabled}
        onStampClick={onOpen}
        onStampPointerEnter={() => {
          if (authContext.isLoggedIn) void prefetchViewerStickers(client)
        }}
      >
        <AutoResizeTextarea
          autoResize
          minHeight={commentFieldTextareaMinHeight}
          onChange={(event) => {
            setComment(event.target.value)
          }}
          rows={1}
          value={comment}
          placeholder={
            authContext.isNotLoggedIn
              ? t`ログインするとコメントできます`
              : t`コメントする`
          }
          disabled={isDisabled}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault()
              onWorkComment()
            }
          }}
          className={commentFieldTextareaClassName}
        />
      </CommentFieldWithStamp>
      <Button
        disabled={isDisabled || isCreatingWorkComment || !canSend}
        onClick={() => void onWorkComment()}
        aria-label={t`送信`}
        className="h-11 shrink-0 gap-1.5 whitespace-nowrap rounded-full px-4 text-sm"
      >
        {isCreatingWorkComment ? (
          <Loader2Icon className="size-4 animate-spin" />
        ) : (
          <>
            <SendHorizontalIcon className="size-4" />
            {t`送信`}
          </>
        )}
      </Button>
    </div>
  )
}
