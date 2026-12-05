import { afterEach, beforeEach, expect, mock, test } from "bun:test"
import { loader } from "~/routes/api.generation-recipes/route"

const store = new Map<string, Response>()
const fakeCache = {
  match: async (key: string) => store.get(key)?.clone(),
  put: async (key: string, response: Response) => {
    store.set(key, response)
  },
  delete: async (key: string) => store.delete(key),
}

let apiCalls = 0
const realFetch = globalThis.fetch

beforeEach(() => {
  store.clear()
  apiCalls = 0
  ;(globalThis as unknown as { caches: unknown }).caches = {
    default: fakeCache,
  }
  globalThis.fetch = mock(async () => {
    apiCalls++
    return new Response(
      JSON.stringify({
        error: null,
        data: { id: "abc123", kind: "generation" },
      }),
    )
  }) as unknown as typeof fetch
})

afterEach(() => {
  globalThis.fetch = realFetch
  delete (globalThis as unknown as { caches?: unknown }).caches
})

const call = () =>
  loader({
    request: new Request(
      "https://www.aipictors.com/api/generation-recipes?workId=123",
    ),
    context: {},
    params: {},
  } as never) as Promise<Response>

test("作品の構成は 2 回目から API に聞かない", async () => {
  const first = await (await call()).json()
  const second = await (await call()).json()
  expect(first).toEqual(second)
  expect(second.data.id).toBe("abc123")
  expect(apiCalls).toBe(1)
})
