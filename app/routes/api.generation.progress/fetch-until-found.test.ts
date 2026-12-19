import { describe, expect, test } from "bun:test"
import { fetchUntilFound } from "./fetch-until-found"

const delay = <T>(ms: number, value: T) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(value), ms))

describe("fetchUntilFound", () => {
  test("生成中と答えたサーバーがあれば遅いサーバーを待たずに返す", async () => {
    const started = Date.now()
    const results = await fetchUntilFound(["a", "b", "c"], (endpoint) =>
      endpoint === "b"
        ? delay(10, { active: true, progress: 0.5 })
        : delay(500, null),
    )
    expect(Date.now() - started).toBeLessThan(300)
    expect(results[1]?.active).toBe(true)
  })

  test("どこにも無ければ全部の答えを待つ", async () => {
    const results = await fetchUntilFound(["a", "b"], (endpoint) =>
      endpoint === "a" ? delay(5, null) : delay(30, { completed: true }),
    )
    expect(results).toEqual([null, { completed: true }])
  })

  test("台数 0 は空で返す", async () => {
    expect(await fetchUntilFound([], async () => null)).toEqual([])
  })
})
