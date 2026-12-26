import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test"
import { createImageFiles } from "~/routes/($lang).generation._index/utils/create-image-files"

const originalDocument = globalThis.document
const originalWindow = globalThis.window
const originalFetch = globalThis.fetch

const makeImage = (url: string) => ({
  src: url,
  dataset: { original: url },
})

describe("createImageFiles", () => {
  beforeEach(() => {
    const images: Record<string, ReturnType<typeof makeImage>> = {
      ".img-a": makeImage("https://generative-files.aipictors.com/a"),
      ".img-b": makeImage("https://generative-files.aipictors.com/b"),
      ".img-c": makeImage("https://generative-files.aipictors.com/c"),
    }
    // biome-ignore lint/suspicious/noExplicitAny: テスト用の DOM 差し替え
    ;(globalThis as any).document = {
      querySelector: (selector: string) => images[selector] ?? null,
    }
    // biome-ignore lint/suspicious/noExplicitAny: テスト用の DOM 差し替え
    ;(globalThis as any).window = {
      location: { href: "https://www.aipictors.com/generation", origin: "https://www.aipictors.com" },
    }
    globalThis.fetch = mock(async (input: RequestInfo | URL) => {
      const url = decodeURIComponent(String(input))
      if (url.includes("/b")) {
        return new Response("not found", { status: 404 })
      }
      if (url.includes("/c")) {
        return new Response("error", { status: 500 })
      }
      return new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: { "content-type": "image/webp" },
      })
    }) as unknown as typeof fetch
  })

  afterEach(() => {
    globalThis.document = originalDocument
    globalThis.window = originalWindow
    globalThis.fetch = originalFetch
  })

  const base = {
    toSelector: (id: string) => `.img-${id}`,
    dataName: "original",
  }

  test("onMissing が無いときは 404 の画像でエラーにする", async () => {
    await expect(
      createImageFiles({ ...base, imageIds: ["a", "b"] }),
    ).rejects.toThrow("画像の取得に失敗しました")
  })

  test("onMissing があるとき 404 の画像だけ飛ばして残りを返す", async () => {
    const missing: string[] = []
    const files = await createImageFiles({
      ...base,
      imageIds: ["a", "b"],
      onMissing: (id) => {
        missing.push(id)
      },
    })
    expect(files.map((file) => file.name)).toEqual(["a.webp"])
    expect(missing).toEqual(["b"])
  })

  test("404 以外の失敗は onMissing があってもエラーにする", async () => {
    await expect(
      createImageFiles({
        ...base,
        imageIds: ["a", "c"],
        onMissing: () => {},
      }),
    ).rejects.toThrow("画像の取得に失敗しました")
  })
})
