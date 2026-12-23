import { afterEach, describe, expect, test } from "bun:test"
import { verifyViewerFromGraphQL } from "~/lib/server/auth.server"

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

const viewerBody = (currentPass: { type: string } | null, errors = false) =>
  JSON.stringify({
    ...(errors ? { errors: [{ message: "現在のパスの取得に失敗しました。" }] } : {}),
    data: {
      viewer: {
        id: "v1",
        isModerator: false,
        currentPass,
        user: { id: "u1", mailAddress: null },
      },
    },
  })

const stubFetch = (bodies: string[]) => {
  let calls = 0
  globalThis.fetch = (async () => {
    const body = bodies[Math.min(calls, bodies.length - 1)]
    calls += 1
    return new Response(body, { status: 200 })
  }) as unknown as typeof fetch
  return () => calls
}

const verify = (authorization: string) =>
  verifyViewerFromGraphQL({ graphqlEndpoint: "https://example.test/", authorization })

describe("verifyViewerFromGraphQL のパス", () => {
  test("パスの取得だけ失敗したら読み直し、取れたらそのパスで覚える", async () => {
    const calls = stubFetch([
      viewerBody(null, true),
      viewerBody({ type: "PREMIUM" }),
    ])
    const viewer = await verify("token-recovered")
    expect(viewer?.currentPassType).toBe("PREMIUM")
    expect(viewer?.currentPassUnknown).toBeUndefined()
    expect(calls()).toBe(2)
    await verify("token-recovered")
    expect(calls()).toBe(2)
  })

  test("読み直してもパスが取れないときは分からない印を付け、覚えない", async () => {
    const calls = stubFetch([viewerBody(null, true)])
    const viewer = await verify("token-unknown")
    expect(viewer?.currentPassType).toBeNull()
    expect(viewer?.currentPassUnknown).toBe(true)
    expect(calls()).toBe(2)
    await verify("token-unknown")
    expect(calls()).toBe(4)
  })

  test("プランなし（エラーなしの null）は読み直さず、そのまま覚える", async () => {
    const calls = stubFetch([viewerBody(null)])
    const viewer = await verify("token-free")
    expect(viewer?.currentPassType).toBeNull()
    expect(viewer?.currentPassUnknown).toBeUndefined()
    expect(calls()).toBe(1)
    await verify("token-free")
    expect(calls()).toBe(1)
  })
})
