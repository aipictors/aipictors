import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { ApolloLink, execute, gql, Observable } from "@apollo/client/index"
import { createAuthRetryLink } from "~/lib/auth-retry-link"

const hadWindow = "window" in globalThis

beforeAll(() => {
  if (!hadWindow) Object.assign(globalThis, { window: globalThis })
})

afterAll(() => {
  if (!hadWindow) Reflect.deleteProperty(globalThis, "window")
})

const run = (
  query: ReturnType<typeof gql>,
  responses: object[],
  canRecover = true,
) => {
  let calls = 0
  let recovered = 0
  const link = createAuthRetryLink({
    recoverSession: async () => {
      recovered += 1
      return canRecover
    },
    wait: async () => {},
  })
  const terminal = new ApolloLink(
    () =>
      new Observable((observer) => {
        const response = responses[Math.min(calls, responses.length - 1)]
        calls += 1
        observer.next(response)
        observer.complete()
      }),
  )
  return new Promise<{ calls: number; recovered: number; result: any }>(
    (resolve) => {
      execute(link.concat(terminal), { query }).subscribe({
        next: (result) => resolve({ calls, recovered, result }),
      })
    },
  )
}

const mutation = gql`mutation A { a }`
const query = gql`query B { b }`
const unauthenticated = {
  errors: [{ message: "x", extensions: { code: "UNAUTHENTICATED" } }],
}
const unavailable = {
  errors: [
    {
      message: "x",
      extensions: { code: "UNAVAILABLE", reason: "AUTH_UNAVAILABLE" },
    },
  ],
}
const ok = { data: { a: 1 } }

describe("createAuthRetryLink", () => {
  test("ログインの確認が抜けたら、確かめ直して 1 回だけ送り直す", async () => {
    const { calls, result } = await run(mutation, [unauthenticated, ok])
    expect(calls).toBe(2)
    expect(result.data.a).toBe(1)
  })

  test("送り直しても断られたら、そのエラーを返して止まる", async () => {
    const { calls, result } = await run(mutation, [unauthenticated])
    expect(calls).toBe(2)
    expect(result.errors).toHaveLength(1)
  })

  test("ログインしていない人は送り直さない", async () => {
    const { calls } = await run(mutation, [unauthenticated], false)
    expect(calls).toBe(1)
  })

  test("サーバーが確かめられなかった書き込みは、待って送り直す", async () => {
    const { calls, recovered } = await run(mutation, [unavailable, ok])
    expect(calls).toBe(2)
    expect(recovered).toBe(0)
  })

  test("読み取りの取り直しは retry-query-link に任せる", async () => {
    expect((await run(query, [unavailable, ok])).calls).toBe(1)
  })

  test("ほかのエラーは送り直さない（書き込みが二重にならない）", async () => {
    const other = { errors: [{ message: "コイン残高が不足しています。" }] }
    expect((await run(mutation, [other])).calls).toBe(1)
  })
})
