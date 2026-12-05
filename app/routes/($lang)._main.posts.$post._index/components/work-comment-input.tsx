import { useLingui } from "@lingui/react/macro"
import { Button } from "~/components/ui/button"
import { Loader2Icon, SendHorizontalIcon } from "lucide-react"
import { useContext, useState, useEffect, useRef } from "react"
import { useMutation, useQuery } from "@apollo/client/index"
import { toast } from "sonner"
import { useBoolean } from "usehooks-ts"
import { AutoResizeTextarea } from "~/components/auto-resize-textarea"
import {
  CommentFieldWithStamp,
  commentFieldTextareaClassName,
  commentFieldTextareaMinHeight,
} from "~/components/comment-field-with-stamp"
import { graphql } from "gql.tada"
import { AuthContext } from "~/contexts/auth-context"
import type { Comment } from "~/routes/($lang)._main.posts.$post._index/components/work-comment-list-utils"
import { WorkCommentFragment } from "~/routes/($lang)._main.posts.$post._index/components/work-comment-fragment"
import { StickerDialog } from "~/routes/($lang)._main.posts.$post._index/components/sticker-dialog"
import { StickerButtonFragment } from "~/routes/($lang)._main.posts.$post._index/components/sticker-button"
import { WorkCommentQuickStickers } from "~/routes/($lang)._main.posts.$post._index/components/work-comment-quick-stickers"
import { usePinnedStickers } from "~/hooks/use-pinned-stickers"
import {
  readRecentStickerIds,
  recordRecentStickerId,
  sortStickersByRecent,
} from "~/utils/sticker-recent"
import { UserAvatarWithFrame } from "~/components/user/user-avatar-with-frame"
import { toIconImageUrl } from "~/utils/with-icon-url-fallback"
import { getApolloErrorMessage } from "~/utils/get-apollo-error-message"

type Props = {
  targetCommentId: string
  /** 返信への返信のとき、返した先の返信 */
  replyToCommentId?: string
  iconUrl: string
  onReplyCompleted: (reply: Comment) => void
  isWorkOwnerBlocked?: boolean
}

/**
 * 返信コメント入力欄
 */
export function ReplyCommentInput(props: Props) {
  const { value: isOpen, setTrue: onOpen, setFalse: onClose } = useBoolean()
  const rootRef = useRef<HTMLDivElement | null>(null)

  const { t } = useLingui()

  const [createReplyComment, { loading: isCreatingReplyComment }] = useMutation(
    createResponseCommentMutation,
  )

  const [comment, setComment] = useState("")

  const replyDraftStorageKey = `aipictors:reply-comment-draft:${props.replyToCommentId ?? props.targetCommentId}`
  const skipNextDraftPersistRef = useRef(true)

  const clearReplyDraft = () => {
    if (typeof window === "undefined") {
      return
    }

    try {
      window.localStorage.removeItem(replyDraftStorageKey)
    } catch {
      // localStorage が使えなくても返信送信自体は継続する。
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    skipNextDraftPersistRef.current = true

    try {
      const stored = window.localStorage.getItem(replyDraftStorageKey)
      setComment(stored ?? "")
    } catch {
      setComment("")
    }
  }, [replyDraftStorageKey])

  useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    if (skipNextDraftPersistRef.current) {
      skipNextDraftPersistRef.current = false
      return
    }

    try {
      if (comment.trim().length === 0) {
        window.localStorage.removeItem(replyDraftStorageKey)
        return
      }

      window.localStorage.setItem(replyDraftStorageKey, comment)
    } catch {
      // localStorage が使えなくても入力・送信自体は継続する。
    }
  }, [comment, replyDraftStorageKey])

  useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    // Keep current viewport position for most replies, and only assist when the
    // editor opens near the page bottom where fixed UI may overlap it.
    const timer = window.setTimeout(() => {
      const rootElement = rootRef.current
      if (!rootElement) {
        return
      }

      const rect = rootElement.getBoundingClientRect()
      const viewportHeight = window.innerHeight
      const isNearViewportBottom = rect.bottom > viewportHeight - 24
      const pageBottomDistance =
        document.documentElement.scrollHeight -
        (window.scrollY + viewportHeight)
      const isNearPageBottom = pageBottomDistance < 220

      if (isNearViewportBottom && isNearPageBottom) {
        rootElement.scrollIntoView({ block: "end", behavior: "smooth" })
      }
    }, 80)

    return () => {
      window.clearTimeout(timer)
    }
  }, [])

  const sendComment = async (
    text: string,
    targetCommentId: string,
    stickerId?: string,
  ) => {
    try {
      if (props.targetCommentId !== undefined) {
        const commentRes = await createReplyComment({
          variables: {
            input: {
              commentId: targetCommentId,
              replyToCommentId: props.replyToCommentId,
              text: text,
              stickerId: stickerId,
            },
          },
        })

        setComment("")
        clearReplyDraft()

        if (commentRes.data) {
          props.onReplyCompleted(commentRes.data.createResponseComment)
        }
      } else {
        throw new Error(
          t`スタンプの送信に失敗しました。しばらくしてから再度お試しください。`,
        )
      }
    } catch (_e) {
      toast(
        getApolloErrorMessage(_e) ??
          t`送信に失敗しました。しばらくしてから再度お試しください。`,
      )
    }
  }

  const onComment = async () => {
    const inputComment = comment.trim()

    if (inputComment === "") {
      toast(t`コメントを入力してください`)
      return
    }

    sendComment(inputComment, props.targetCommentId)
  }

  const authContext = useContext(AuthContext)

  const { data = null } = useQuery(viewerUserQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
  })

  // 通常のコメント欄と同じ「ブックマーク／最近使った」のスタンプを入力欄の下に出す
  const { data: stickerData = null } = useQuery(viewerQuickStickersQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
  })
  const { pinnedStickers } = usePinnedStickers()
  const [recentStickerIds, setRecentStickerIds] = useState<string[]>([])
  useEffect(() => {
    setRecentStickerIds(readRecentStickerIds())
  }, [])
  const recentStickers = sortStickersByRecent(
    stickerData?.viewer?.userStickers ?? [],
    recentStickerIds,
  ).filter(
    (sticker) => !pinnedStickers.some((pinned) => pinned.id === sticker.id),
  )

  const onSendSticker = async (stickerId: string) => {
    setRecentStickerIds(recordRecentStickerId(stickerId))
    await sendComment(comment, props.targetCommentId, stickerId)
  }

  const iconUrl = data?.viewer?.user?.iconUrl ?? ""
  const avatarFrame = data?.viewer?.user?.avatarFrame ?? null
  const isDisabled = !authContext.isLoggedIn || props.isWorkOwnerBlocked

  return (
    <>
      <div ref={rootRef} className="space-y-2 pb-2 pl-12">
        <div className="flex w-full items-end gap-2">
          <div className="mb-1.5 shrink-0">
            <UserAvatarWithFrame
              alt={authContext.displayName ?? ""}
              frame={avatarFrame}
              isAnimated={false}
              sizeClassName="size-8 shrink-0"
              src={toIconImageUrl(iconUrl)}
            />
          </div>
          <CommentFieldWithStamp disabled={isDisabled} onStampClick={onOpen}>
            <AutoResizeTextarea
              onChange={(event) => {
                setComment(event.target.value)
              }}
              rows={1}
              minHeight={commentFieldTextareaMinHeight}
              className={commentFieldTextareaClassName}
              value={comment}
              placeholder={t({ message: `返信する`, context: "Write a reply" })}
              disabled={isDisabled}
              autoFocus
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault()
                  onComment()
                }
              }}
            />
          </CommentFieldWithStamp>
          <Button
            disabled={isDisabled || isCreatingReplyComment}
            variant={comment.trim().length > 0 ? "default" : "secondary"}
            onClick={onComment}
            aria-label={t`送信`}
            className="h-11 shrink-0 gap-1.5 whitespace-nowrap rounded-full px-4 text-sm"
          >
            {isCreatingReplyComment ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <>
                <SendHorizontalIcon className="size-4" />
                {t`送信`}
              </>
            )}
          </Button>
        </div>
        {!isDisabled && (
          <WorkCommentQuickStickers
            className="mt-1 ml-10"
            pinnedStickers={pinnedStickers}
            recentStickers={recentStickers}
            disabled={isCreatingReplyComment}
            onSend={(stickerId) => void onSendSticker(stickerId)}
            onOpenAll={onOpen}
          />
        )}
        {props.isWorkOwnerBlocked && (
          <p className="pl-10 text-amber-600 text-xs">
            {t`このユーザーをブロック中のため、コメントとスタンプは送信できません。`}
          </p>
        )}
      </div>
      <StickerDialog
        isOpen={isOpen}
        onClose={onClose}
        onSend={async (stickerId: string) => {
          await onSendSticker(stickerId)

          setComment("")

          onClose()
        }}
        isTargetUserBlocked={props.isWorkOwnerBlocked}
      />
    </>
  )
}

const createResponseCommentMutation = graphql(
  `mutation CreateResponseComment($input: CreateResponseCommentInput!) {
    createResponseComment(input: $input) {
      ...WorkComment
    }
  }`,
  [WorkCommentFragment],
)

const viewerUserQuery = graphql(
  `query ViewerUser {
    viewer {
      id
      user {
        id
        iconUrl
        avatarFrame {
          id
          frameType
          backgroundStyle
          overlayImageUrl
          borderPadding
        }
      }
    }
  }`,
)

const viewerQuickStickersQuery = graphql(
  `query ReplyQuickStickers {
    viewer {
      id
      userStickers(offset: 0, limit: 5, orderBy: DATE_USED) {
        ...StickerButton
      }
    }
  }`,
  [StickerButtonFragment],
)
