import { afterEach, beforeEach, expect, test } from "bun:test"
import {
  getCurrentSearchParams,
  useUpdateQueryParams,
} from "~/hooks/use-update-query-params"

// preload の happy-dom の window をそのまま使い、終わったら URL を戻す
const happyDOM = (window as unknown as { happyDOM: { setURL(url: string): void } })
  .happyDOM
let originalUrl = ""

beforeEach(() => {
  originalUrl = window.location.href
  happyDOM.setURL("https://www.aipictors.com/")
})

afterEach(() => {
  happyDOM.setURL(originalUrl)
})

test("続けて絞り込みを変えても前の条件が URL に残る", () => {
  window.history.replaceState({ key: "a", idx: 0 }, "", "/new-works")
  const updateQueryParams = useUpdateQueryParams()
  // ルーターの searchParams は replaceState を知らず、空のまま
  const staleRouterParams = new URLSearchParams()

  const first = getCurrentSearchParams(staleRouterParams)
  first.set("workType", "WORK")
  updateQueryParams(first)

  const second = getCurrentSearchParams(staleRouterParams)
  second.set("timeRange", "WEEK")
  updateQueryParams(second)

  const result = getCurrentSearchParams(staleRouterParams)
  expect(result.get("workType")).toBe("WORK")
  expect(result.get("timeRange")).toBe("WEEK")
  expect(window.location.pathname).toBe("/new-works")
})

test("URL を書き換えてもルーターの履歴の state を消さない", () => {
  window.history.replaceState(
    { usr: null, key: "abc", idx: 2 },
    "",
    "/new-works",
  )
  useUpdateQueryParams()(new URLSearchParams("workType=WORK"))
  expect(window.history.state).toEqual({ usr: null, key: "abc", idx: 2 })
  expect(window.location.search).toBe("?workType=WORK")
})
