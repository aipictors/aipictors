/**
 * 生成履歴の「古い順」を覚えておく（sessionStorage）
 * 画像を開いてから戻ると履歴の一覧が作り直され、ページ番号は残るのに並びだけ新しい順に戻っていた
 */

export const GENERATION_HISTORY_OLDEST_FIRST_STORAGE_KEY =
  "generation.history.oldestFirst"

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">

const getSessionStorage = (): StorageLike | null => {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage
  } catch {
    return null
  }
}

/**
 * 覚えている並びが古い順か（読めないときは新しい順）
 */
export function readHistoryOldestFirst(
  storage: StorageLike | null = getSessionStorage(),
): boolean {
  try {
    return (
      storage?.getItem(GENERATION_HISTORY_OLDEST_FIRST_STORAGE_KEY) === "1"
    )
  } catch {
    return false
  }
}

/**
 * 並びを覚える（新しい順は消す）
 */
export function writeHistoryOldestFirst(
  value: boolean,
  storage: StorageLike | null = getSessionStorage(),
): void {
  try {
    if (value) {
      storage?.setItem(GENERATION_HISTORY_OLDEST_FIRST_STORAGE_KEY, "1")
    } else {
      storage?.removeItem(GENERATION_HISTORY_OLDEST_FIRST_STORAGE_KEY)
    }
  } catch {
    // 保存できない（プライベートモードなど）ときは、覚えないだけ
  }
}
