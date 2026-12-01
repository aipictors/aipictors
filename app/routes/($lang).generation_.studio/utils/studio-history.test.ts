import { describe, expect, test } from "bun:test"
import {
  createHistory,
  maxHistory,
  pushHistory,
  redoHistory,
  sealHistory,
  undoHistory,
} from "~/routes/($lang).generation_.studio/utils/studio-history"

describe("元に戻す・やり直す", () => {
  test("戻して、やり直せる", () => {
    let history = createHistory(0)
    history = pushHistory(history, 1, { now: 0 })
    history = pushHistory(history, 2, { now: 5000 })
    history = undoHistory(history)
    expect(history.present).toBe(1)
    history = undoHistory(history)
    expect(history.present).toBe(0)
    expect(undoHistory(history)).toBe(history)
    history = redoHistory(history)
    expect(history.present).toBe(1)
  })

  test("新しく変えると、やり直しは消える", () => {
    let history = createHistory(0)
    history = pushHistory(history, 1, { now: 0 })
    history = undoHistory(history)
    history = pushHistory(history, 5, { now: 100 })
    expect(history.future).toEqual([])
    expect(redoHistory(history)).toBe(history)
  })

  test("同じ鍵の操作が続くあいだは 1 回にまとめる（ドラッグ）", () => {
    let history = createHistory(0)
    history = pushHistory(history, 1, { mergeKey: "move:a", now: 0 })
    history = pushHistory(history, 2, { mergeKey: "move:a", now: 100 })
    history = pushHistory(history, 3, { mergeKey: "move:a", now: 200 })
    expect(history.past).toEqual([0])
    expect(undoHistory(history).present).toBe(0)
  })

  test("指を離したら（seal）、同じ鍵でも次は別の操作", () => {
    let history = createHistory(0)
    history = pushHistory(history, 1, { mergeKey: "move:a", now: 0 })
    history = sealHistory(history)
    history = pushHistory(history, 2, { mergeKey: "move:a", now: 100 })
    expect(history.past).toEqual([0, 1])
  })

  test("選択の切り替えなどは履歴に残さない", () => {
    let history = createHistory(0)
    history = pushHistory(history, 1, { isTransient: true })
    expect(history.past).toEqual([])
    expect(history.present).toBe(1)
  })

  test("履歴は上限まで", () => {
    let history = createHistory(0)
    for (let i = 1; i <= maxHistory + 20; i += 1) {
      history = pushHistory(history, i, { now: i * 10000 })
    }
    expect(history.past.length).toBe(maxHistory)
  })
})
