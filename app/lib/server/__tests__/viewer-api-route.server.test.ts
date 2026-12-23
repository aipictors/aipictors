import { afterEach, describe, expect, test } from "bun:test"
import { requireViewer } from "~/lib/server/viewer-api-route.server"

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

const context = {
  cloudflare: { env: { VITE_GRAPHQL_ENDPOINT_REMIX: "https://example.test/" } },
}

const stubViewer = (currentPass: { type: string } | null, errors: boolean) => {
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        ...(errors
          ? { errors: [{ message: "現在のパスの取得に失敗しました。" }] }
          : {}),
        data: {
          viewer: {
            id: "v1",
            isModerator: false,
            currentPass,
            user: { id: "u1", mailAddress: null },
          },
        },
      }),
      { status: 200 },
    )) as unknown as typeof fetch
}

const request = (token: string) =>
  new Request("https://www.aipictors.com/api/x", {
    headers: { authorization: `Bearer ${token}` },
  })

describe("requireViewer のプラン", () => {
  test("プランを読み直しても取れなければ、無料として進めず 503 を返す", async () => {
    stubViewer(null, true)
    const result = await requireViewer(request("pass-unknown"), context)
    expect(result).toBeInstanceOf(Response)
    expect((result as Response).status).toBe(503)
  })

  test("プランなし（エラーなしの null）は無料の人としてそのまま進める", async () => {
    stubViewer(null, false)
    const result = await requireViewer(request("free-user"), context)
    expect(result).not.toBeInstanceOf(Response)
    expect((result as { currentPassType: string | null }).currentPassType).toBeNull()
  })

  test("プランが取れたらそのプランで進める", async () => {
    stubViewer({ type: "PREMIUM" }, false)
    const result = await requireViewer(request("premium-user"), context)
    expect((result as { currentPassType: string | null }).currentPassType).toBe("PREMIUM")
  })
})
