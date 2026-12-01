/**
 * 元に戻す・やり直すの履歴（シーンを丸ごと持つ。シーンは小さいので差分は取らない）
 *
 * ドラッグ・スライダーのように続けて変わる操作は、同じ mergeKey が続くあいだ 1 回にまとめる
 */

export type StudioHistory<T> = {
  past: T[]
  present: T
  future: T[]
  /** 最後の操作のまとめる鍵と時刻 */
  lastKey: string | null
  lastAt: number
}

export const maxHistory = 100

/** 同じ鍵の操作をまとめる間（ミリ秒） */
const mergeWindow = 1200

export const createHistory = <T>(present: T): StudioHistory<T> => ({
  past: [],
  present,
  future: [],
  lastKey: null,
  lastAt: 0,
})

/**
 * 新しい状態にする
 * @param mergeKey 続けて同じ鍵なら、履歴を増やさずに今のものを書き換える
 * @param isTransient 履歴に残さない（選択の切り替えなど）
 */
export const pushHistory = <T>(
  history: StudioHistory<T>,
  next: T,
  options: { mergeKey?: string; isTransient?: boolean; now?: number } = {},
): StudioHistory<T> => {
  if (next === history.present) return history
  const now = options.now ?? Date.now()
  if (options.isTransient) {
    return { ...history, present: next }
  }
  const isMerge =
    options.mergeKey !== undefined &&
    options.mergeKey === history.lastKey &&
    now - history.lastAt < mergeWindow
  if (isMerge) {
    return { ...history, present: next, future: [], lastAt: now }
  }
  return {
    past: [...history.past, history.present].slice(-maxHistory),
    present: next,
    future: [],
    lastKey: options.mergeKey ?? null,
    lastAt: now,
  }
}

export const undoHistory = <T>(history: StudioHistory<T>): StudioHistory<T> => {
  const previous = history.past[history.past.length - 1]
  if (previous === undefined) return history
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
    lastKey: null,
    lastAt: 0,
  }
}

export const redoHistory = <T>(history: StudioHistory<T>): StudioHistory<T> => {
  const [next, ...rest] = history.future
  if (next === undefined) return history
  return {
    past: [...history.past, history.present],
    present: next,
    future: rest,
    lastKey: null,
    lastAt: 0,
  }
}

/** まとめている操作を区切る（ドラッグを離したとき） */
export const sealHistory = <T>(history: StudioHistory<T>): StudioHistory<T> =>
  history.lastKey === null ? history : { ...history, lastKey: null }
