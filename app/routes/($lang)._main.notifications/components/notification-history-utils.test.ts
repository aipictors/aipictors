import { describe, expect, test } from "bun:test"
import { pickNewNotifications } from "./notification-history-utils"

describe("pickNewNotifications", () => {
  test("一覧にない通知だけを新しい順のまま返す", () => {
    const current = [{ id: "3" }, { id: "2" }, { id: "1" }]
    const fetched = [{ id: "5" }, { id: "4" }, { id: "3" }, { id: "2" }]
    expect(pickNewNotifications(current, fetched)).toEqual([
      { id: "5" },
      { id: "4" },
    ])
  })

  test("増えていなければ空", () => {
    const current = [{ id: "2" }, { id: "1" }]
    expect(pickNewNotifications(current, [{ id: "2" }, { id: "1" }])).toEqual([])
  })

  test("一覧が空なら取り直した分をすべて返す", () => {
    expect(pickNewNotifications([], [{ id: "1" }])).toEqual([{ id: "1" }])
  })
})
