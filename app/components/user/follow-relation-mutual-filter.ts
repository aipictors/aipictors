/**
 * フォロー中・フォロワーの一覧の相互フォローでの絞り込み
 * all: すべて、mutual: 相互の人だけ、notMutual: 相互でない人だけ
 */
export type MutualFilter = "all" | "mutual" | "notMutual"

export const MUTUAL_FILTER_OPTIONS: MutualFilter[] = [
  "all",
  "mutual",
  "notMutual",
]

/**
 * URL の値を絞り込みに直す（知らない値はすべて）
 */
export function toMutualFilter(value: string | null): MutualFilter {
  return value === "mutual" || value === "notMutual" ? value : "all"
}

/**
 * API の isMutual に渡す値（すべてのときは渡さない）
 */
export function toIsMutual(filter: MutualFilter): boolean | undefined {
  if (filter === "mutual") {
    return true
  }
  if (filter === "notMutual") {
    return false
  }
  return undefined
}
