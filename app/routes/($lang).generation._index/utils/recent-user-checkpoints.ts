import type { SelectedUserCheckpoint } from "~/lib/user-models/generation"

/**
 * 生成画面の「最近使ったモデル」に並べるみんなのモデル（チェックポイント）
 */
export type RecentUserCheckpoint = Pick<
  SelectedUserCheckpoint,
  "id" | "name" | "baseModel" | "thumbnailUrl" | "rating"
>

export const RECENT_USER_CHECKPOINTS_LIMIT = 8

/**
 * 選んだモデルを先頭に入れる（同じモデルは前のものを消し、上限を超えた古いものは捨てる）
 */
export function pushRecentUserCheckpoint(
  list: RecentUserCheckpoint[] | null | undefined,
  entry: RecentUserCheckpoint,
  limit = RECENT_USER_CHECKPOINTS_LIMIT,
): RecentUserCheckpoint[] {
  const rest = (Array.isArray(list) ? list : []).filter(
    (item) => item && item.id !== entry.id,
  )
  return [entry, ...rest].slice(0, limit)
}
