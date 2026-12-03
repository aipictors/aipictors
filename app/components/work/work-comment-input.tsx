import { useLingui } from "@lingui/react/macro"
import { useMutation, useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { Loader2Icon, SendHorizontalIcon } from "lucide-react"
import { useContext, useState } from "react"
import { toast } from "sonner"
import { useBoolean } from "usehooks-ts"
import { AutoResizeTextarea } from "~/components/auto-resize-textarea"
import {
  CommentFieldWithStamp,
  commentFieldTextareaClassName,
  commentFieldTextareaMinHeight,
} from "~/components/comment-field-with-stamp"
import { Button } from "~/components/ui/button"
import { UserAvatarWithFrame } from "~/components/user/user-avatar-with-frame"
import { StickerDialog } from "~/components/work/sticker-dialog"
import { AuthContext } from "~/contexts/auth-context"
import { getApolloErrorMessage } from "~/utils/get-apollo-error-message"
import { toIconImageUrl } from "~/utils/with-icon-url-fallback"

type Props = {
  targetCommentId: string
  onReplyCompleted: (
    id: string,
    text: string,
    stickerId: string,
    stickerImageURL: string,
  ) => void
  isWorkOwnerBlocked?: boolean
}

/**
 * 返信コメント入力欄（作品ダイアログ用）
 */
export function WorkCommentInput(props: Props): React.ReactNode {
  const authContext = useContext(AuthContext)
  const { value: isOpen, setTrue: onOpen, setFalse: onClose } = useBoolean()
  const { t } = useLingui()

  const [comment, setComment] = useState("")

  const [createResponseComment, { loading: isCreatingReplyComment }] =
    useMutation(createResponseCommentMutation)

  const sendComment = async (
    text: string,
    targetCommentId: string,
    stickerId: string,
    stickerImageURL: string,
  ) => {
    try {
      const commentRes = await createResponseComment({
        variables: {
          input: {
            commentId: targetCommentId,
            text: text,
            stickerId: stickerId,
          },
        },
      })

      setComment("")

      if (props.onReplyCompleted && commentRes.data?.createResponseComment) {
        props.onReplyCompleted(
          commentRes.data?.createResponseComment.id ?? "",
          comment,
          stickerId ?? "",
          stickerImageURL ?? "",
        )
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

    sendComment(inputComment, props.targetCommentId, "", "")
  }

  const { data = null } = useQuery(viewerUserQuery, {
    skip: authContext.isLoading,
  })

  const iconUrl = data?.viewer?.user?.iconUrl ?? ""
  const avatarFrame = data?.viewer?.user?.avatarFrame ?? null
  const isDisabled = !authContext.isLoggedIn || props.isWorkOwnerBlocked

  return (
    <>
      <div className="space-y-2 pl-16">
        <div className="flex w-full items-end gap-2">
          <div className="mr-1 mb-0.5 shrink-0">
            <UserAvatarWithFrame
              alt={authContext.displayName ?? ""}
              frame={avatarFrame}
              isAnimated={false}
              sizeClassName="size-10"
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
              placeholder={t`コメントする`}
              disabled={isDisabled}
            />
          </CommentFieldWithStamp>
          <Button
            disabled={isDisabled || isCreatingReplyComment}
            variant={"secondary"}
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
        {props.isWorkOwnerBlocked && (
          <p className="pl-14 text-amber-600 text-xs">
            {t`このユーザーをブロック中のため、コメントとスタンプは送信できません。`}
          </p>
        )}
      </div>
      <StickerDialog
        isOpen={isOpen}
        onClose={onClose}
        onSend={async (stickerId: string, stickerImageURL: string) => {
          await sendComment(
            comment,
            props.targetCommentId,
            stickerId,
            stickerImageURL,
          )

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
      id
    }
  }`,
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
