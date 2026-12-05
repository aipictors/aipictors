import { useMutation } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import {
  ArrowDownToLine,
  CornerDownRightIcon,
  Eye,
  EyeOff,
  Heart,
  Loader2Icon,
  Reply,
  ThumbsUpIcon,
} from "lucide-react"
import React from "react"
import { toast } from "sonner"
import {
  type CommentAchievementBadge,
  CommentAchievementChip,
} from "~/components/achievements/comment-achievement-chip"
import { AutoTranslationToggle } from "~/components/auto-translated-text"
import { CommentUserLink } from "~/components/comment-user-link"
import { LinkifiedText } from "~/components/linkified-text"
import { OfficialBadge } from "~/components/official-badge"
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar"
import { Button } from "~/components/ui/button"
import { UserAvatarWithFrame } from "~/components/user/user-avatar-with-frame"
import { useAutoTranslation } from "~/hooks/use-auto-translation"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import { UserNameReading } from "~/components/user-name-reading"
import { CommentAppealDialog } from "~/routes/($lang)._main.posts.$post._index/components/comment-appeal-dialog"
import type { CommentModerationSummaryState } from "~/routes/($lang)._main.posts.$post._index/components/comment-moderation-types"
import { CommentReactions } from "~/routes/($lang)._main.posts.$post._index/components/comment-reactions"
import { CommentReportDialog } from "~/routes/($lang)._main.posts.$post._index/components/comment-report-dialog"
import { DeleteCommentConfirmDialog } from "~/routes/($lang)._main.posts.$post._index/components/delete-comment-confirm-dialog"
import { ReplyCommentInput } from "~/routes/($lang)._main.posts.$post._index/components/work-comment-input"
import type { Comment } from "~/routes/($lang)._main.posts.$post._index/components/work-comment-list-utils"
import { useIsReportedComment } from "~/routes/($lang)._main.posts.$post._index/hooks/use-reported-comment"
import { StickerInfoDialog } from "~/routes/($lang)._main.users.$user._index/components/sticker-info-dialog"
import { toResizedImageUrl } from "~/utils/resized-image-url"
import { toDateTimeText } from "~/utils/to-date-time-text"
import type { UserAvatarFramePresentation } from "~/utils/user-avatar-frame"
import { toIconImageUrl } from "~/utils/with-icon-url-fallback"

type Props = {
  /** 退会済みの人は名前・アイコンをユーザーページへのリンクにしない */
  userIsWithdrawn?: boolean | null
  isMine: boolean
  userIconImageURL?: string
  userAvatarFrame?: UserAvatarFramePresentation | null
  userName?: string
  /** ニックネームの英語表記（ローマ字など） */
  userEnName?: string | null
  userIsOfficial?: boolean
  userIsModerator?: boolean
  userCommentBadge?: CommentAchievementBadge | null
  text?: string
  createdAt: number
  /** 返信先のコメントを書いた人 */
  replyToUserName?: string | null
  replyId: string
  targetCommentId: string
  userId: string
  iconUrl: string
  isLiked: boolean
  isMuted: boolean
  isSensitive?: boolean
  likesCount: number
  workOwnerIconImageURL?: string
  isWorkOwnerLiked: boolean
  isLoadingCommentLike?: boolean
  isDisabledCommentLike?: boolean
  isNowLiked: boolean
  /* コメントで使われてるスタンプ情報 */
  stickerImageURL?: string
  stickerTitle?: string
  /** スタンプの名前の英語表記（日本語以外の画面で出す） */
  stickerEnTitle?: string | null
  stickerId?: string
  stickerAccessType?: string
  isStickerDownloadable?: boolean
  onDeleteComment: () => void
  moderationSummary?: CommentModerationSummaryState | null
  onReplyCompleted?: (reply: Comment) => void
  onCreateCommentLike: () => void
  onDeleteCommentLike: () => void
  isWorkOwnerBlocked?: boolean
  /** 返信のツリーの中（字下げは外側の枠で付ける） */
  isNested?: boolean
}

/**
 * 作品のコメントへの返信
 */
export function WorkCommentResponse(props: Props) {
  const { t, i18n } = useLingui()
  // 日本語以外の画面では、スタンプの英語の名前をホバー・詳細に出す（付いていなければ今まで通り）
  const stickerEnName =
    i18n.locale !== DEFAULT_LOCALE ? props.stickerEnTitle?.trim() || null : null

  const [deleteMutation, { loading: isDeleteLoading }] = useMutation(
    deleteCommentMutation,
  )

  const isReportedByViewer = useIsReportedComment(props.replyId)
  const [showReportedComment, setShowReportedComment] = React.useState(false)
  const [openReplyInput, setOpenReplyInput] = React.useState(false)
  const [showMutedComment, setShowMutedComment] = React.useState(false)
  const [showSensitiveComment, setShowSensitiveComment] = React.useState(false)

  // 表示中の言語と違う返信は自動で訳す（R18 のページは「〇〇語に翻訳」を押したときだけ）。どちらも原文に戻せる
  const translation = useAutoTranslation(props.text, {
    auto: true,
    manual: true,
  })

  const onDeleteComment = async () => {
    props.onDeleteComment()
    try {
      await deleteMutation({
        variables: {
          input: {
            commentId: props.replyId,
          },
        },
      })
    } catch (e) {
      console.error(e)
      toast.error(t`既に削除済みの可能性があります、しばらくしたら反映されます`)
    }
  }

  // 自分が通報したコメントは畳む（表示ボタンで見られる）
  if (isReportedByViewer && !showReportedComment) {
    return (
      <div className="flex items-center space-x-4 rounded-lg border p-2 pl-16">
        <EyeOff className="size-5 text-gray-400" />
        <p className="flex-1 text-sm">{t`報告した返信です`}</p>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowReportedComment(true)}
        >
          <Eye className="mr-2 size-4" />
          {t`表示`}
        </Button>
      </div>
    )
  }

  // ミュートされたコメントの表示
  if (props.isMuted && !showMutedComment) {
    return (
      <div className="flex items-center space-x-4 rounded-lg border p-2 pl-16">
        <EyeOff className="size-5 text-gray-400" />
        <div className="flex-1">
          <p className="text-sm">{t`ミュートしているユーザの返信です`}</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowMutedComment(true)}
        >
          <Eye className="mr-2 size-4" />
          {t`表示`}
        </Button>
      </div>
    )
  }

  // センシティブなコメントの表示
  if (props.isSensitive && !showSensitiveComment) {
    return (
      <div className="flex items-center space-x-4 rounded-lg border p-2 pl-16">
        <EyeOff className="size-5 text-gray-400" />
        <div className="flex-1">
          <p className="text-sm">
            {t`隠し付き（もしくはセンシティブ）な返信です`}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowSensitiveComment(true)}
        >
          <Eye className="mr-2 size-4" />
          {t`表示`}
        </Button>
      </div>
    )
  }

  return (
    <>
      <div
        className={cn(
          // 親のコメントの本文の位置より右に下げて、コメントと返信の差をはっきりさせる
          "flex items-start gap-3 border-border border-l-2 pl-4",
          !props.isNested && "ml-5 md:ml-[52px]",
          props.isMuted &&
            "border-gray-300 border-l-2 pl-[66px] opacity-60 dark:border-gray-700",
        )}
      >
        <CommentUserLink
          className="block size-10 shrink-0"
          userId={props.userId}
          isWithdrawn={props.userIsWithdrawn}
        >
          <UserAvatarWithFrame
            alt={props.userName ?? ""}
            frame={props.userAvatarFrame}
            isAnimated={false}
            sizeClassName="size-10"
            src={props.userIconImageURL}
          />
        </CommentUserLink>
        <div className="min-w-0 flex-1 space-y-1.5">
          {props.replyToUserName && (
            <p className="flex items-center gap-1 text-muted-foreground text-xs">
              <CornerDownRightIcon className="size-3 shrink-0" />
              <span className="truncate">
                {t`${props.replyToUserName} さんのコメントへの返信`}
              </span>
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-2">
            <CommentUserLink
              userId={props.userId}
              isWithdrawn={props.userIsWithdrawn}
            >
              <p className="font-semibold text-base hover:underline">
                {props.userName}
              </p>
            </CommentUserLink>
            <UserNameReading name={props.userName} enName={props.userEnName} />
            <OfficialBadge
              isOfficial={props.userIsOfficial}
              isModerator={props.userIsModerator}
            />
            <CommentAchievementChip
              userId={props.userId}
              badge={props.userCommentBadge}
            />
            <span className="text-muted-foreground text-xs">
              {toDateTimeText(props.createdAt, true)}
            </span>
            {props.isMuted && (
              <div className="flex items-center space-x-1">
                <EyeOff className="size-3 text-gray-400" />
                <span className="text-gray-500 text-xs dark:text-gray-400">
                  {t`ミュート中`}
                </span>
              </div>
            )}
          </div>
          <div className="space-y-2">
            <p className="overflow-hidden whitespace-pre-wrap break-words text-[15px] leading-relaxed">
              <LinkifiedText text={translation.text ?? ""} onlyAipictors />
            </p>
            {props.moderationSummary?.moderationStatus === "REJECTED" && (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-2 text-amber-900 text-xs">
                <p>
                  {props.moderationSummary.userNotice ??
                    t`この返信は審査により他のユーザーには表示されていません。`}
                </p>
                {props.moderationSummary.appealedAt && (
                  <p className="mt-1 opacity-80">
                    {t`異議申し立てを受け付けています。確認をお待ちください。`}
                  </p>
                )}
              </div>
            )}
            <AutoTranslationToggle translation={translation} />
          </div>
          {props.stickerImageURL && props.stickerAccessType === "PUBLIC" && (
            <Link
              className="group block w-32 overflow-hidden rounded-md"
              to={`/stickers/${props.stickerId}`}
              aria-label={stickerEnName ?? t`スタンプ`}
              title={stickerEnName ?? undefined}
            >
              <img
                className="aspect-square w-32 overflow-hidden rounded-md object-contain transition-transform duration-300 group-hover:scale-105"
                alt=""
                src={toResizedImageUrl(props.stickerImageURL, 240)}
                // スタンプは正方形。大きさを先に決めておき、読み込み後にコメント欄が伸びて下がずれないようにする
                width={128}
                height={128}
                loading="lazy"
                decoding="async"
              />
            </Link>
          )}
          {props.stickerImageURL && props.stickerAccessType !== "PUBLIC" && (
            <img
              className="aspect-square w-32 object-contain"
              alt=""
              src={toResizedImageUrl(props.stickerImageURL, 240)}
              width={128}
              height={128}
              loading="lazy"
              decoding="async"
            />
          )}
          {/* スマホではスタンプのすぐ下のボタンを押そうとしてスタンプ（押すとスタンプのページへ移る）を押しやすいので、間を空けてボタンを大きくする */}
          <div
            className={cn(
              "-ml-2 flex flex-wrap items-center gap-x-1 text-muted-foreground",
              props.stickerImageURL && "mt-2 md:mt-0",
            )}
          >
            {props.isWorkOwnerLiked && (
              <div className="relative">
                <Avatar className="relative size-4">
                  <AvatarImage
                    src={toIconImageUrl(props.workOwnerIconImageURL)}
                    alt=""
                  />
                  <AvatarFallback />
                </Avatar>
                <Heart
                  className={"absolute right-0 bottom-0 fill-rose-500"}
                  size={"8"}
                />
              </div>
            )}
            {
              <div className="flex items-center">
                <Button
                  size={"sm"}
                  variant={"ghost"}
                  onClick={
                    props.isLiked
                      ? props.onDeleteCommentLike
                      : props.onCreateCommentLike
                  }
                  disabled={props.isDisabledCommentLike}
                  className={"h-7 gap-1 px-2 text-xs"}
                  aria-label={t`いいね`}
                >
                  <ThumbsUpIcon
                    className={cn(
                      "size-3",
                      props.isLiked || props.isNowLiked
                        ? "fill-black dark:fill-white"
                        : "",
                    )}
                  />
                  {props.likesCount + (props.isNowLiked ? 1 : 0) > 0 && (
                    <p className="cursor-pointer text-xs">
                      {props.likesCount + (props.isNowLiked ? 1 : 0)}
                    </p>
                  )}
                </Button>
              </div>
            }
            <CommentReactions commentId={props.replyId} isMine={props.isMine} />
            {props.isMine ? (
              isDeleteLoading ? (
                <Loader2Icon className="mr-2 size-4 animate-spin" />
              ) : (
                <DeleteCommentConfirmDialog onDeleteComment={onDeleteComment} />
              )
            ) : (
              <>
                {props.stickerImageURL &&
                  props.stickerAccessType === "PUBLIC" && (
                    <StickerInfoDialog
                      isDownloaded={props.isStickerDownloadable ?? false}
                      stickerId={props.stickerId ?? ""}
                      title={stickerEnName ?? props.stickerTitle ?? ""}
                      imageUrl={props.stickerImageURL}
                    >
                      <button
                        type="button"
                        aria-label={t`スタンプの詳細`}
                        className="inline-flex size-7 items-center justify-center rounded-md hover:bg-muted hover:text-foreground"
                      >
                        <ArrowDownToLine className="size-3.5" />
                      </button>
                    </StickerInfoDialog>
                  )}
                <CommentReportDialog
                  commentId={props.replyId}
                  iconOnly
                  buttonClassName="h-7 text-muted-foreground hover:text-foreground"
                />
                <Button
                  type="button"
                  size="sm"
                  variant={openReplyInput ? "secondary" : "ghost"}
                  className="h-10 gap-1 px-4 text-xs md:h-7 md:px-2"
                  onClick={() => setOpenReplyInput(!openReplyInput)}
                >
                  <Reply className="size-3" />
                  {openReplyInput ? t`閉じる` : t`返信`}
                </Button>
              </>
            )}
            {props.isMuted && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowMutedComment(false)}
              >
                <EyeOff className="mr-1 size-3" />
                {t`非表示`}
              </Button>
            )}
            {props.isSensitive && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowSensitiveComment(false)}
              >
                <EyeOff className="mr-1 size-3" />
                {t`非表示`}
              </Button>
            )}
            {props.isMine && props.moderationSummary?.canAppeal && (
              <CommentAppealDialog commentId={props.replyId} />
            )}
          </div>
        </div>
      </div>
      {!props.isMine && openReplyInput && (
        <ReplyCommentInput
          targetCommentId={props.targetCommentId}
          replyToCommentId={props.replyId}
          onReplyCompleted={(reply) => {
            props.onReplyCompleted?.(reply)
          }}
          iconUrl={props.iconUrl}
          isWorkOwnerBlocked={props.isWorkOwnerBlocked}
        />
      )}
    </>
  )
}

const deleteCommentMutation = graphql(
  `mutation DeleteComment($input: DeleteCommentInput!) {
    deleteComment(input: $input) {
      id
    }
  }`,
)
