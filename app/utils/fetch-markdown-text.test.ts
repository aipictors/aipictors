import { afterEach, describe, expect, mock, test } from "bun:test"
import { fetchMarkdownText } from "~/utils/fetch-markdown-text"

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe("fetchMarkdownText", () => {
  test("ブラウザに残った古い本文を使わず、毎回確かめて取得する", async () => {
    const fetchMock = mock(async () => new Response("# 更新後の本文"))
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const text = await fetchMarkdownText("https://text-files.aipictors.com/abc")

    expect(text).toBe("# 更新後の本文")
    expect(fetchMock).toHaveBeenCalledWith(
      "https://text-files.aipictors.com/abc",
      { cache: "no-cache" },
    )
  })

  test("通信が途中で切れたときは取り直す", async () => {
    let count = 0
    const fetchMock = mock(async () => {
      count++
      if (count < 3) throw new TypeError("Failed to fetch")
      return new Response("本文")
    })
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const text = await fetchMarkdownText("https://text-files.aipictors.com/r1", {
      retryDelaysMs: [0, 0, 0],
    })

    expect(text).toBe("本文")
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  test("取り直しても切れるときは例外にする（空の本文を返さない）", async () => {
    const fetchMock = mock(async () => {
      throw new TypeError("Failed to fetch")
    })
    globalThis.fetch = fetchMock as unknown as typeof fetch

    await expect(
      fetchMarkdownText("https://text-files.aipictors.com/r2", {
        retryDelaysMs: [0, 0],
      }),
    ).rejects.toThrow("Failed to fetch")
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  test("エラーのページは本文として返さない", async () => {
    const fetchMock = mock(
      async () => new Response("<html>Not Found</html>", { status: 404 }),
    )
    globalThis.fetch = fetchMock as unknown as typeof fetch

    await expect(
      fetchMarkdownText("https://text-files.aipictors.com/r3", {
        retryDelaysMs: [0],
      }),
    ).rejects.toThrow("404")
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  test("同じ本文を同時に読むときは 1 回の通信にまとめる", async () => {
    const fetchMock = mock(async () => new Response("同じ本文"))
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const [a, b] = await Promise.all([
      fetchMarkdownText("https://text-files.aipictors.com/r4"),
      fetchMarkdownText("https://text-files.aipictors.com/r4"),
    ])

    expect(a).toBe("同じ本文")
    expect(b).toBe("同じ本文")
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
