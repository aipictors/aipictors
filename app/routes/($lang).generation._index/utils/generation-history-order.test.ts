import { describe, expect, test } from "bun:test"
import {
  GENERATION_HISTORY_OLDEST_FIRST_STORAGE_KEY,
  readHistoryOldestFirst,
  writeHistoryOldestFirst,
} from "./generation-history-order"

const createStorage = () => {
  const values = new Map<string, string>()
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
    removeItem: (key: string) => {
      values.delete(key)
    },
  }
}

describe("生成履歴の古い順", () => {
  test("古い順を覚えて、画面を作り直しても古い順のまま読める", () => {
    const storage = createStorage()
    expect(readHistoryOldestFirst(storage)).toBe(false)
    writeHistoryOldestFirst(true, storage)
    expect(readHistoryOldestFirst(storage)).toBe(true)
  })

  test("新しい順に戻したら消す", () => {
    const storage = createStorage()
    writeHistoryOldestFirst(true, storage)
    writeHistoryOldestFirst(false, storage)
    expect(storage.values.has(GENERATION_HISTORY_OLDEST_FIRST_STORAGE_KEY)).toBe(
      false,
    )
    expect(readHistoryOldestFirst(storage)).toBe(false)
  })

  test("保存先が使えないときは新しい順で、例外を出さない", () => {
    const broken = {
      getItem: () => {
        throw new Error("denied")
      },
      setItem: () => {
        throw new Error("denied")
      },
      removeItem: () => {
        throw new Error("denied")
      },
    }
    expect(readHistoryOldestFirst(broken)).toBe(false)
    expect(() => writeHistoryOldestFirst(true, broken)).not.toThrow()
    expect(readHistoryOldestFirst(null)).toBe(false)
  })
})
