import { afterEach, beforeEach, describe, expect, test } from "bun:test"
import { fetchImageBlob } from "~/routes/($lang).generation._index/utils/download-image-file"
import { getDownloadFetchUrls } from "~/routes/($lang).generation._index/utils/get-download-proxy-url"

// window を置いたままにすると、後に走る React の描画のテストがブラウザだと思って落ちるので、各テストの間だけ置く
const globals = globalThis as { window?: unknown }
const previousWindow = globals.window

beforeEach(() => {
  globals.window = {
    location: {
      href: "https://www.aipictors.com/generation",
      origin: "https://www.aipictors.com",
    },
  }
})

afterEach(() => {
  if (previousWindow === undefined) {
    delete globals.window
  } else {
    globals.window = previousWindow
  }
})

const IMAGE =
  "https://generative-files.aipictors.com/183cb0f2-0335-4b2d-a2ab-9fead4a9e629"

describe("保存の画像を取る URL", () => {
  test("このサイトの生成画像は置き場所から直接取り、だめなら中継の Worker・このサイトの中継", () => {
    const urls = getDownloadFetchUrls(IMAGE)
    expect(urls[0]).toBe(IMAGE)
    expect(urls[1]).toStartWith(
      "https://aipictors-cors-download.aipictors.workers.dev/download?url=",
    )
    expect(urls[2]).toBe(`/api/download-image?url=${encodeURIComponent(IMAGE)}`)
  })

  test("古い形の生成画像の URL も正規化してから直接取る", () => {
    const urls = getDownloadFetchUrls(
      "https://generative.files.aipictors.com/183cb0f2-0335-4b2d-a2ab-9fead4a9e629/thumbnail?token=x",
    )
    expect(urls[0]).toBe(IMAGE)
  })

  test("ほかのサイトの画像は今までどおり中継だけ", () => {
    const urls = getDownloadFetchUrls("https://example.com/a.png")
    expect(urls).toHaveLength(1)
    expect(urls[0]).toContain("workers.dev/download?url=")
  })

  test("blob: はそのまま", () => {
    expect(getDownloadFetchUrls("blob:https://www.aipictors.com/x")).toEqual([
      "blob:https://www.aipictors.com/x",
    ])
  })
})

describe("前の URL から順に画像を取る", () => {
  test("通信エラー・エラーの応答なら次の URL を使う", async () => {
    const tried: string[] = []
    const blob = await fetchImageBlob(["a", "b", "c"], async (url) => {
      tried.push(url)
      if (url === "a") throw new TypeError("Load failed")
      if (url === "b") return new Response("x", { status: 502 })
      return new Response(new Blob(["png"], { type: "image/png" }))
    })
    expect(tried).toEqual(["a", "b", "c"])
    expect(blob.type).toBe("image/png")
  })

  test("どれもだめなら最後のエラーを投げる", async () => {
    await expect(
      fetchImageBlob(["a"], async () => {
        throw new TypeError("Load failed")
      }),
    ).rejects.toThrow("Load failed")
  })
})
