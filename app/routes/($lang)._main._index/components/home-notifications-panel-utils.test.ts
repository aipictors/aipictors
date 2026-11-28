import { describe, expect, test } from "bun:test"
import {
  EMPTY_UNREAD_COUNTS,
  toBadgeText,
  toNotificationRows,
  toNotificationSection,
  toUnreadTotal,
} from "./home-notifications-panel-utils"

// 2026-11-03 12:00 JST
const NOW = 1793674800

const liked = (id: string, workId: string, createdAt = NOW) => ({
  id,
  kind: "liked" as const,
  workId,
  createdAt,
})

describe("toNotificationRows", () => {
  test("いいねの通知を別に読んだ分も、同じ日の同じ作品のまとめに足す", () => {
    const rows = toNotificationRows(
      [liked("9", "a"), liked("8", "b")],
      EMPTY_UNREAD_COUNTS,
      [
        liked("9", "a"),
        liked("5", "a", NOW - 120),
        liked("4", "a", NOW - 60),
        liked("3", "a", NOW - 86400),
        liked("2", "c", NOW - 60),
      ],
    )
    expect(rows.map((row) => row.id)).toEqual(["9", "8"])
    expect(rows[0]?.group.map((item) => item.id)).toEqual(["9", "4", "5"])
    expect(rows[1]?.group.map((item) => item.id)).toEqual(["8"])
  })

  test("同じ日の同じ作品へのいいねを 1 行にまとめる", () => {
    const rows = toNotificationRows(
      [liked("3", "a"), liked("2", "b"), liked("1", "a", NOW - 60)],
      EMPTY_UNREAD_COUNTS,
    )
    expect(rows.map((row) => row.id)).toEqual(["3", "2"])
    expect(rows[0]?.group.map((item) => item.id)).toEqual(["3", "1"])
  })

  test("別の日のいいねはまとめない", () => {
    const rows = toNotificationRows(
      [liked("2", "a"), liked("1", "a", NOW - 86400)],
      EMPTY_UNREAD_COUNTS,
    )
    expect(rows).toHaveLength(2)
  })

  test("種類ごとの未読数の分だけ、新しいものから未読にする", () => {
    const rows = toNotificationRows(
      [
        { id: "4", kind: "reply" as const, createdAt: NOW },
        { id: "3", kind: "comment" as const, createdAt: NOW },
        { id: "2", kind: "reply" as const, createdAt: NOW },
        { id: "1", kind: "comment" as const, createdAt: NOW },
      ],
      { ...EMPTY_UNREAD_COUNTS, reply: 1, comment: 2 },
    )
    expect(rows.map((row) => row.isUnread)).toEqual([true, true, false, true])
  })

  test("まとめたいいねに未読が 1 つでもあれば未読にする", () => {
    const rows = toNotificationRows(
      [liked("2", "a"), liked("1", "a", NOW - 60)],
      { ...EMPTY_UNREAD_COUNTS, liked: 1 },
    )
    expect(rows[0]?.isUnread).toBe(true)
  })

  test("コインのお知らせは未読にしない", () => {
    const rows = toNotificationRows(
      [{ id: "1", kind: "coin" as const, createdAt: NOW }],
      { ...EMPTY_UNREAD_COUNTS, liked: 5 },
    )
    expect(rows[0]?.isUnread).toBe(false)
  })
})

describe("toNotificationSection", () => {
  test("JST の日付で分ける", () => {
    expect(toNotificationSection(NOW, NOW)).toBe("today")
    expect(toNotificationSection(NOW - 86400, NOW)).toBe("yesterday")
    expect(toNotificationSection(NOW - 3 * 86400, NOW)).toBe("week")
    expect(toNotificationSection(NOW - 8 * 86400, NOW)).toBe("older")
  })
})

test("ベルの数字", () => {
  expect(
    toUnreadTotal({ ...EMPTY_UNREAD_COUNTS, liked: 2, moderation: 1 }),
  ).toBe(3)
  expect(toBadgeText(100)).toBe("99+")
  expect(toBadgeText(3)).toBe("3")
})

describe("推されたお知らせの未読", () => {
  const coin = (id: string, message: string) => ({
    id,
    kind: "coin" as const,
    workId: null,
    createdAt: NOW,
    message,
  })

  test("推されたお知らせだけ support の数だけ未読にする（コインの付与は未読にしない）", () => {
    const rows = toNotificationRows(
      [
        coin("1", "Aさんがあなたを推しました（フリーコイン 10）"),
        coin("2", "ログインボーナスでフリーコインを 10 枚受け取りました"),
        coin("3", "Bさんがあなたを推しました（プレミアムコイン 5）"),
        coin("4", "Cさんがあなたを推しました（フリーコイン 10）"),
      ],
      { ...EMPTY_UNREAD_COUNTS, support: 2 },
    )
    expect(rows.map((row) => row.isUnread)).toEqual([true, false, true, false])
  })

  test("ベルの数字に推されたお知らせを含める", () => {
    expect(toUnreadTotal({ ...EMPTY_UNREAD_COUNTS, liked: 1, support: 2 })).toBe(
      3,
    )
  })
})
