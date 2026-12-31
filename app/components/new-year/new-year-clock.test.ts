import { describe, expect, test } from "bun:test"
import {
  CELEBRATION_MS,
  getNewYearPhase,
  getPreviewSeconds,
  NEW_YEAR_AT,
} from "~/components/new-year/new-year-clock"

const at = (seconds: number) => NEW_YEAR_AT + seconds * 1000
const phase = (now: number, openedAt = -3600) =>
  getNewYearPhase(at(now), NEW_YEAR_AT, at(openedAt))

describe("年越しのカウントダウン", () => {
  test("日本時間の 0:00", () => {
    expect(new Date(NEW_YEAR_AT).toISOString()).toBe("2026-12-31T15:00:00.000Z")
  })

  test("残り 1 分までは出さない", () => {
    expect(phase(-61)).toEqual({ type: "waiting" })
    expect(phase(-60)).toEqual({ type: "counting", seconds: 60 })
    expect(phase(-0.5)).toEqual({ type: "counting", seconds: 1 })
  })

  test("0 になったら花火を出して、終わったら消える", () => {
    expect(phase(0)).toEqual({ type: "celebrating" })
    expect(phase(CELEBRATION_MS / 1000)).toEqual({ type: "over" })
  })

  test("年が明けて 1 分以内に開いた人には、開いたときから出す", () => {
    expect(phase(50, 40)).toEqual({ type: "celebrating" })
    expect(phase(62, 61)).toEqual({ type: "over" })
  })

  test("確認用の指定", () => {
    expect(getPreviewSeconds("")).toBeNull()
    expect(getPreviewSeconds("?newyear-preview=5")).toBe(5)
    expect(getPreviewSeconds("?newyear-preview=abc")).toBe(15)
  })
})
