/**
 * コメントの返信をツリーにする（返信への返信）。
 * 返信はどれもスレッドの最初のコメントに付いていて、replyToCommentId が返した先の返信。
 * 返した先が一覧にない（消された・非表示・ミュート）ときは最初のコメントへの返信として並べる
 */

export type ReplyLike = {
  id: string
  createdAt: number
  replyToCommentId?: string | null
}

export type ReplyTreeNode<T extends ReplyLike> = {
  reply: T
  children: ReplyTreeNode<T>[]
  /** 下に付いている返信の数（孫以下も含む） */
  descendantCount: number
}

/** ツリーで字下げする深さの上限。これより深い返信は同じ深さに並べ、返信先の名前を出す */
export const MAX_REPLY_INDENT_DEPTH = 3

/** 最初に出す返信の数（最初のコメントの下・返信の下）と、「続きを見る」で足す数 */
export const INITIAL_ROOT_REPLIES = 5
export const INITIAL_NESTED_REPLIES = 3
export const MORE_REPLIES_STEP = 10

export const buildReplyTree = <T extends ReplyLike>(
  replies: T[],
): ReplyTreeNode<T>[] => {
  // 同じ返信が二重に来ても 1 つにする（投稿直後の仮表示と一覧の両方にあるとき）
  const unique = new Map<string, T>()
  for (const reply of replies) {
    if (!unique.has(reply.id)) unique.set(reply.id, reply)
  }
  // 古い順（下に進んでいく）
  const sorted = [...unique.values()].sort(
    (a, b) => a.createdAt - b.createdAt || Number(a.id) - Number(b.id),
  )
  const nodes = new Map<string, ReplyTreeNode<T>>(
    sorted.map((reply) => [
      reply.id,
      { reply, children: [], descendantCount: 0 },
    ]),
  )
  const roots: ReplyTreeNode<T>[] = []
  for (const reply of sorted) {
    const node = nodes.get(reply.id)
    if (!node) continue
    const parentId = reply.replyToCommentId ?? null
    const parent =
      parentId !== null && parentId !== reply.id ? nodes.get(parentId) : null
    // 返した先が自分より新しい（循環・時刻のずれ）ときも最初のコメントの下に置く
    if (parent && parent.reply.createdAt <= reply.createdAt) {
      parent.children.push(node)
    } else {
      roots.push(node)
    }
  }
  const count = (node: ReplyTreeNode<T>): number => {
    node.descendantCount = node.children.reduce(
      (sum, child) => sum + 1 + count(child),
      0,
    )
    return node.descendantCount
  }
  for (const node of roots) count(node)
  return roots
}

/** ツリーに含まれる返信の数 */
export const countReplyTree = <T extends ReplyLike>(nodes: ReplyTreeNode<T>[]) =>
  nodes.reduce((sum, node) => sum + 1 + node.descendantCount, 0)
