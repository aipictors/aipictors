import { describe, expect, test } from "bun:test"
import {
  applyGenerationTasks,
  emptyGenerationDoneState,
  shouldOpenGenerationHistory,
  shouldPollGenerationDone,
  toGenerationDoneOrigin,
  withGenerationDoneOpened,
  withGenerationPageEntered,
  withGenerationRequested,
} from "~/utils/generation-done-store"

const active = (nanoid: string) => ({ nanoid, status: "IN_PROGRESS", imageUrl: null })
const done = (nanoid: string) => ({ nanoid, status: "DONE", imageUrl: "https://x/y.webp" })

describe("generation-done-store", () => {
  test("頼んでいなければ確認しない", () => {
    expect(shouldPollGenerationDone(emptyGenerationDoneState(), 1000)).toBe(false)
    const s = withGenerationRequested(emptyGenerationDoneState(), "/generation", 1000)
    expect(shouldPollGenerationDone(s, 2000)).toBe(true)
  })
  test("頼んだページでスタジオ/テキストを分ける", () => {
    expect(toGenerationDoneOrigin("/generation/studio")).toBe("studio")
    expect(toGenerationDoneOrigin("/generation")).toBe("text")
  })
  test("生成中だったものが終わると赤丸（未確認）になる", () => {
    let s = withGenerationRequested(emptyGenerationDoneState(), "/generation", 0)
    s = applyGenerationTasks(s, [active("a")], 5000)
    expect(s.watching).toEqual(["a"])
    s = applyGenerationTasks(s, [done("a")], 40000)
    expect(s.unseen).toEqual(["a"])
    expect(s.watching).toEqual([])
    expect(s.pendingAt).toBeNull()
  })
  test("見張る前から終わっていたものは赤丸にしない", () => {
    let s = withGenerationRequested(emptyGenerationDoneState(), "/generation", 0)
    s = applyGenerationTasks(s, [done("old")], 60000)
    expect(s.unseen).toEqual([])
  })
  test("頼んですぐは生成中なしでも見るのをやめない", () => {
    const s = withGenerationRequested(emptyGenerationDoneState(), "/generation", 0)
    expect(applyGenerationTasks(s, [], 10000).pendingAt).toBe(0)
  })
  test("失敗したものは赤丸にしない", () => {
    let s = withGenerationRequested(emptyGenerationDoneState(), "/generation", 0)
    s = applyGenerationTasks(s, [active("a")], 5000)
    s = applyGenerationTasks(s, [{ nanoid: "a", status: "ERROR", imageUrl: null }], 40000)
    expect(s.unseen).toEqual([])
  })
  test("生成ページに入ると赤丸と見張りが消える", () => {
    const s = withGenerationPageEntered({ ...emptyGenerationDoneState(), unseen: ["a"], watching: ["b"] })
    expect(s.unseen).toEqual([])
    expect(s.watching).toEqual([])
  })
  test("赤丸を押すと消えて、期限内だけ履歴を開く", () => {
    const base = withGenerationRequested({ ...emptyGenerationDoneState(), unseen: ["a"] }, "/generation/studio", 0)
    const s = withGenerationDoneOpened(base, 1000)
    expect(s.unseen).toEqual([])
    expect(shouldOpenGenerationHistory(s, "studio", 2000)).toBe(true)
    expect(shouldOpenGenerationHistory(s, "text", 2000)).toBe(false)
    expect(shouldOpenGenerationHistory(s, "studio", 99999)).toBe(false)
  })
})
