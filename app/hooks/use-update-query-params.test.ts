import { afterEach, expect, test } from "bun:test"
import {
  getCurrentSearchParams,
  useUpdateQueryParams,
} from "~/hooks/use-update-query-params"

const globalWithWindow = globalThis as { window?: unknown }
// テストの preload が入れた window（DOM）を、終わったら元に戻す
const originalWindow = globalWithWindow.window

/** location と history だけの window（replaceState で URL と state を書き換える） */
const installWindow = (url: string, state: unknown) => {
  const current = new URL(url)
  const fakeWindow = {
    location: {
      get pathname() {
        return current.pathname
      },
      get search() {
        return current.search
      },
    },
    history: {
      state,
      replaceState(nextState: unknown, _title: string, nextUrl: string) {
        this.state = nextState
        const next = new URL(nextUrl, current)
        current.pathname = next.pathname
        current.search = next.search
      },
    },
  }
  globalWithWindow.window = fakeWindow
  return fakeWindow
}

afterEach(() => {
  globalWithWindow.window = originalWindow
})

test("続けて絞り込みを変えても前の条件が URL に残る", () => {
  installWindow("https://www.aipictors.com/new-works", { key: "a", idx: 0 })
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
})

test("URL を書き換えてもルーターの履歴の state を消さない", () => {
  const fakeWindow = installWindow("https://www.aipictors.com/new-works", {
    usr: null,
    key: "abc",
    idx: 2,
  })
  useUpdateQueryParams()(new URLSearchParams("workType=WORK"))
  expect(fakeWindow.history.state).toEqual({ usr: null, key: "abc", idx: 2 })
})

test("サーバーでは渡された値を使う", () => {
  globalWithWindow.window = undefined
  expect(
    getCurrentSearchParams(new URLSearchParams("page=2")).get("page"),
  ).toBe("2")
})
