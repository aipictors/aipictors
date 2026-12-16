import { requestNotificationPath } from "~/lib/open-requests-api"
import {
  loraTrainingNotificationPath,
  planModerationNotificationPath,
} from "~/utils/request-notification-text"
import type { NotificationPanelKind } from "~/routes/($lang)._main._index/components/home-notifications-panel-utils"
import { isEmptyComment } from "~/utils/empty-comment"
import { toPopularWorksPathFromNotification } from "~/utils/popular-works-date"

export type PanelSupport = {
  freeCoinAmount: number
  premiumCoinAmount: number
  totalPt: number
}

export type PanelReply = {
  id: string
  text?: string | null
  sticker?: { imageUrl?: string | null } | null
}

export type PanelUser = {
  id: string
  name: string
  iconUrl?: string | null
  isFollowee?: boolean
}

export type PanelWork = {
  id: string
  title?: string | null
  enTitle?: string | null
  smallThumbnailImageURL?: string | null
}

/** 返信先のコメント（返信の通知で、何への返信か分かるように出す） */
export type PanelParentComment = {
  text?: string | null
  sticker?: { imageUrl?: string | null } | null
  user?: { id: string; name: string } | null
}

export type PanelItem = {
  id: string
  kind: NotificationPanelKind
  createdAt: number
  workId: string | null
  work: PanelWork | null
  user: PanelUser | null
  message: string | null
  stickerUrl: string | null
  isNotReplied: boolean
  support: PanelSupport | null
  replyTargetCommentId: string | null
  myReplies: PanelReply[]
  parentComment: PanelParentComment | null
  requestId?: string | null
  /** いいねの通知 1 件に含まれるいいねの数（匿名いいねは数件が 1 件にまとまることがある。ふつうは 1） */
  likeCount?: number
  /** フォローの通知で、このフォローで相互になった（こちらが先にフォローしていた） */
  isMutual?: boolean
}

/** 通知ノード（種類で持っている項目が違う） */
type PanelNode = {
  __typename?: string
  id: string
  createdAt: number
  message?: string | null
  /** 有料リクエストの message（別名で取る） */
  requestMessage?: string | null
  work?: PanelWork | null
  user?: PanelUser | null
  sticker?: { imageUrl?: string | null } | null
  myReplies?: PanelReply[] | null
  /** 本人がこのコメントにいいねしたか */
  isLikedByMe?: boolean | null
  support?: PanelSupport | null
  replyTargetCommentId?: string | null
  comment?: PanelParentComment | null
  requestId?: string | null
  /** いいねの通知にまとまっているいいねの数 */
  count?: number | null
  isMutual?: boolean | null
}

const KIND_BY_TYPENAME: Record<string, NotificationPanelKind> = {
  LikedWorkNotificationNode: "liked",
  WorkCommentNotificationNode: "comment",
  WorkCommentReplyNotificationNode: "reply",
  FollowNotificationNode: "follow",
  WorkAwardNotificationNode: "award",
  RequestNotificationNode: "request",
}

/** GraphQL の通知ノードを、パネルで扱う形にそろえる */
const toPanelItem = (node: PanelNode): PanelItem | null => {
  const nodeKind = KIND_BY_TYPENAME[node.__typename ?? ""]
  if (nodeKind === undefined) return null
  // コインのお知らせは作品のない入賞のノードで返ってくる
  const kind = nodeKind === "award" && !node.work ? "coin" : nodeKind
  if (kind === "liked" && !node.work) return null
  if (kind === "follow" && !node.user) return null
  return {
    id: node.id,
    kind,
    createdAt: node.createdAt,
    workId: node.work?.id ?? null,
    work: node.work ?? null,
    user: node.user ?? null,
    message: node.message ?? node.requestMessage ?? null,
    stickerUrl: node.sticker?.imageUrl ?? null,
    // コメントへのいいね（👍）も返事したものとして扱う
    isNotReplied:
      kind === "comment" &&
      (node.myReplies?.length ?? 0) === 0 &&
      node.isLikedByMe !== true,
    support: node.support ?? null,
    replyTargetCommentId: node.replyTargetCommentId ?? null,
    myReplies: node.myReplies ?? [],
    parentComment: kind === "reply" ? (node.comment ?? null) : null,
    requestId: node.requestId ?? null,
    likeCount: kind === "liked" ? Math.max(1, node.count ?? 1) : 1,
    isMutual: kind === "follow" && node.isMutual === true,
  }
}

export const toPanelItems = (nodes: unknown): PanelItem[] =>
  ((nodes ?? []) as PanelNode[])
    .map(toPanelItem)
    .filter((item) => item !== null)
    // 本文もスタンプも推しも無いコメントの通知（オリジナルでない作品のプレミアムの推しだけのもの）は出さない
    .filter(
      (item) =>
        (item.kind !== "comment" && item.kind !== "reply") ||
        !isEmptyComment({
          text: item.message,
          sticker: item.stickerUrl,
          support: item.support,
        }),
    )
    .sort((a, b) => b.createdAt - a.createdAt)

/**
 * 推し由来の通知（推しを表示しない設定の人には出さない）
 * - 本文もスタンプもない、推しだけのコメント
 * - 推しについてのコインのお知らせ
 * 本文のあるコメントは残す（推しの印だけ行の側で外す）
 */
export const isCoinSupportNotification = (item: PanelItem) => {
  if (item.kind === "comment" || item.kind === "reply") {
    return (
      (item.support?.totalPt ?? 0) > 0 &&
      (item.message ?? "").trim().length === 0 &&
      item.stickerUrl === null
    )
  }
  if (item.kind === "coin") {
    return /推し|推され|応援/.test(item.message ?? "")
  }
  return false
}

export const TAB_WHERE = {
  ALL: { excludeCoin: true, includeRequests: true },
  COMMENT: { type: "WORK_COMMENT" },
  REPLY: { type: "COMMENT_REPLY" },
  LIKED: { type: "LIKED_WORK" },
  FOLLOW: { type: "FOLLOW" },
  AWARD: { type: "WORK_AWARD" },
  COIN: { type: "LIKED_WORKS_SUMMARY" },
} as const

export const toRowHref = (item: PanelItem) => {
  if (item.kind === "follow") {
    return item.user ? `/users/${item.user.id}` : null
  }
  if (item.kind === "request") {
    return (
      loraTrainingNotificationPath(item.message) ??
      planModerationNotificationPath(item.message) ??
      // commentId 0 は依頼ではないお知らせ（著作権の申請など）
      requestNotificationPath(item.requestId === "0" ? null : item.requestId)
    )
  }
  if (item.kind === "coin") {
    // 推しのお知らせは推してくれた人のページへ（匿名・送った人を記録する前のものは user がない）
    if (item.user) return `/users/${item.user.id}`
    return item.message?.startsWith("🏅") ? "/achievements" : null
  }
  // 「今日の人気作品に選ばれました」は、その日の人気作品の一覧へ
  if (item.kind === "award") {
    const popularPath = toPopularWorksPathFromNotification(item.message)
    if (popularPath !== null) return popularPath
  }
  return item.work ? `/posts/${item.work.id}` : null
}
