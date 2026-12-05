/**
 * コメント一覧の並べ替え
 * - DEFAULT: 届いた順のまま、自分のコメントだけ一番上に寄せる
 * - NEWEST / OLDEST: 投稿日時
 * - POPULAR: いいねの多い順（同じなら返信の多い順、さらに新しい順）
 */
export type WorkCommentSort = "DEFAULT" | "NEWEST" | "OLDEST" | "POPULAR"

type SortableComment = {
  createdAt: number
  likesCount: number
  user?: { id: string } | null
  responses?: unknown[] | null
}

export function sortWorkComments<T extends SortableComment>(
  comments: T[],
  sort: WorkCommentSort,
  viewerUserId: string | null | undefined,
): T[] {
  if (sort === "DEFAULT") {
    if (!viewerUserId) return comments
    const mine = comments.filter((comment) => comment.user?.id === viewerUserId)
    if (mine.length === 0) return comments
    const others = comments.filter(
      (comment) => comment.user?.id !== viewerUserId,
    )
    return [...mine, ...others]
  }
  const sorted = [...comments]
  if (sort === "NEWEST") {
    sorted.sort((a, b) => b.createdAt - a.createdAt)
  } else if (sort === "OLDEST") {
    sorted.sort((a, b) => a.createdAt - b.createdAt)
  } else {
    sorted.sort(
      (a, b) =>
        b.likesCount - a.likesCount ||
        (b.responses?.length ?? 0) - (a.responses?.length ?? 0) ||
        b.createdAt - a.createdAt,
    )
  }
  return sorted
}
