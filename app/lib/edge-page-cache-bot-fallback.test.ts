import { afterEach, beforeEach, describe, expect, test } from "bun:test"
import { createEdgePageCache } from "~/lib/edge-page-cache"
import { getGridLayout } from "~/utils/grid-layout"
import { getLayoutHint } from "~/utils/layout-hint"

const store = new Map<string, Response>()

beforeEach(() => {
  store.clear()
  ;(globalThis as unknown as { caches: unknown }).caches = {
    default: {
      match: async (request: Request) => store.get(request.url)?.clone(),
      put: async (request: Request, response: Response) => {
        store.set(request.url, response)
      },
      delete: async (request: Request) => store.delete(request.url),
    },
  }
})

// 他のテストファイルに偽のキャッシュを残さない（検索のテストが偽のキャッシュに当たって落ちる）
afterEach(() => {
  delete (globalThis as unknown as { caches?: unknown }).caches
})

const GOOGLEBOT =
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"

/** 配信のキャッシュの前段（Snippet）が付ける見分けのヘッダーをそろえたリクエスト */
const toRequest = (userAgent: string) => {
  const base = new Request("https://www.aipictors.com/posts/1", {
    headers: { "user-agent": userAgent, "accept-language": "ja" },
  })
  const headers = new Headers(base.headers)
  headers.set("x-aip-locale", "ja")
  headers.set("x-aip-layout", getLayoutHint(base))
  headers.set("x-aip-grid", getGridLayout(base))
  return new Request(base.url, { headers })
}

const runHandle = async (
  version: string,
  userAgent: string,
  html: string,
) => {
  const pending: Promise<unknown>[] = []
  const response = await createEdgePageCache(version).handle(
    { request: toRequest(userAgent), waitUntil: (p) => pending.push(p) },
    async () =>
      new Response(html, {
        headers: {
          "content-type": "text/html",
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600",
        },
      }),
  )
  await Promise.all(pending)
  return response
}

describe("クローラー向けの控え（BOT-FALLBACK）", () => {
  test("デプロイ後にクローラーへ前の版を返しても、配信のキャッシュには保存させない", async () => {
    // 前の版のときにクローラーが来て控えが残る
    await runHandle("old", GOOGLEBOT, "old html")

    const response = await runHandle("new", GOOGLEBOT, "new html")

    expect(response.headers.get("X-Edge-Cache")).toBe("BOT-FALLBACK")
    expect(await response.text()).toBe("old html")
    // 保存されると、ふつうの閲覧者にも消えた manifest を指す古いページが 1 時間出る
    expect(response.headers.get("CDN-Cache-Control")).toBeNull()
    expect(response.headers.get("Cache-Control")).toBe("private, no-store")
  })

  test("ふつうの閲覧者には今の版を作って返し、配信のキャッシュに保存する", async () => {
    await runHandle("old", GOOGLEBOT, "old html")

    const response = await runHandle(
      "new",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
      "new html",
    )

    expect(response.headers.get("X-Edge-Cache")).toBe("MISS")
    expect(await response.text()).toBe("new html")
    expect(response.headers.get("CDN-Cache-Control")).toContain("max-age=")
  })
})
