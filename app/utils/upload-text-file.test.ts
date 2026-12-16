import { describe, expect, test } from "bun:test"
import { fetchWithRetry } from "~/utils/upload-text-file"

const noWait = async () => {}

describe("テキストのアップロードの送り直し", () => {
  test("通信が切れたら送り直して、通れば その応答を返す", async () => {
    let calls = 0
    const response = await fetchWithRetry(async () => {
      calls++
      if (calls < 3) throw new TypeError("Failed to fetch")
      return new Response("ok", { status: 200 })
    }, noWait)
    expect(calls).toBe(3)
    expect(response.status).toBe(200)
  })

  test("5xx・429 は送り直し、最後の応答を返す", async () => {
    let calls = 0
    const response = await fetchWithRetry(async () => {
      calls++
      return new Response("busy", { status: calls === 1 ? 429 : 503 })
    }, noWait)
    expect(calls).toBe(3)
    expect(response.status).toBe(503)
  })

  test("4xx（認証切れなど）は送り直さない", async () => {
    let calls = 0
    const response = await fetchWithRetry(async () => {
      calls++
      return new Response("no", { status: 401 })
    }, noWait)
    expect(calls).toBe(1)
    expect(response.status).toBe(401)
  })

  test("最後まで通信が切れたらエラーを投げる", async () => {
    await expect(
      fetchWithRetry(async () => {
        throw new TypeError("Failed to fetch")
      }, noWait),
    ).rejects.toThrow("Failed to fetch")
  })
})
