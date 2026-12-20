import { afterEach, describe, expect, test } from "bun:test"
import { uploadPublicVideo } from "~/utils/upload-public-video"

type Behavior = "ok" | "network-error" | "server-error"

/** 送るたびに behaviors を先頭から 1 つずつ使う、XMLHttpRequest の代わり */
const installFakeXhr = (behaviors: Behavior[]) => {
  const sent: number[] = []
  class FakeXhr {
    upload: { onprogress?: (e: unknown) => void; onload?: () => void } = {}
    onload?: () => void
    onerror?: () => void
    status = 0
    responseText = ""
    open() {}
    setRequestHeader() {}
    abort() {}
    send(body: Blob) {
      sent.push(body.size)
      const behavior = behaviors.shift() ?? "ok"
      queueMicrotask(() => {
        if (behavior === "network-error") {
          this.onerror?.()
          return
        }
        this.upload.onprogress?.({
          lengthComputable: true,
          loaded: body.size / 2,
          total: body.size,
        })
        this.upload.onprogress?.({
          lengthComputable: true,
          loaded: body.size,
          total: body.size,
        })
        this.upload.onload?.()
        if (behavior === "server-error") {
          this.status = 502
          this.responseText = JSON.stringify({ error: "bad", data: null })
        } else {
          this.status = 200
          this.responseText = JSON.stringify({
            error: null,
            data: { uid: "u1", url: "https://iframe.videodelivery.net/u1" },
          })
        }
        this.onload?.()
      })
    }
  }
  globalThis.XMLHttpRequest = FakeXhr as unknown as typeof XMLHttpRequest
  return sent
}

const originalXhr = globalThis.XMLHttpRequest
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.XMLHttpRequest = originalXhr
  globalThis.fetch = originalFetch
})

describe("uploadPublicVideo", () => {
  test("送った量で進み具合を返し、URL を返す", async () => {
    installFakeXhr(["ok"])
    const ratios: number[] = []
    const result = await uploadPublicVideo(
      new Blob([new Uint8Array(1000)], { type: "video/mp4" }),
      "token",
      { onProgress: (r) => ratios.push(r) },
    )
    expect(result).toEqual({ uid: "u1", url: "https://iframe.videodelivery.net/u1" })
    expect(ratios).toEqual([0.5, 1, 1])
  })

  test("通信が切れたら 1 回だけ送り直す", async () => {
    const sent = installFakeXhr(["network-error", "ok"])
    const result = await uploadPublicVideo(
      new Blob([new Uint8Array(10)], { type: "video/mp4" }),
      "token",
    )
    expect(result.uid).toBe("u1")
    expect(sent.length).toBe(2)
  })

  test("2 回続けて失敗したら理由を返す", async () => {
    const sent = installFakeXhr(["server-error", "server-error"])
    await expect(
      uploadPublicVideo(new Blob([new Uint8Array(10)]), "token"),
    ).rejects.toThrow("bad")
    expect(sent.length).toBe(2)
  })

  test("長さが分かっていれば Stream に直接送る（アップロード先をもらってから送る）", async () => {
    const sent = installFakeXhr(["ok"])
    const requests: string[] = []
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      requests.push(`${String(input)} ${String(init?.body)}`)
      return new Response(
        JSON.stringify({
          error: null,
          data: {
            uid: "d1",
            uploadURL: "https://upload.videodelivery.net/d1",
            url: "https://iframe.videodelivery.net/d1",
          },
        }),
        { status: 200 },
      )
    }) as unknown as typeof fetch
    const result = await uploadPublicVideo(
      new Blob([new Uint8Array(10)], { type: "video/mp4" }),
      "token",
      { durationSeconds: 200 },
    )
    expect(result).toEqual({ uid: "d1", url: "https://iframe.videodelivery.net/d1" })
    expect(requests).toEqual([
      '/api/stream-direct-upload {"sizeBytes":10,"durationSeconds":200}',
    ])
    expect(sent.length).toBe(1)
  })

  test("直接送るときに途中で切れたら、アップロード先をもらい直して 1 回だけ送り直す", async () => {
    const sent = installFakeXhr(["network-error", "ok"])
    let count = 0
    globalThis.fetch = (async () => {
      count += 1
      return new Response(
        JSON.stringify({
          error: null,
          data: {
            uid: `d${count}`,
            uploadURL: `https://upload.videodelivery.net/d${count}`,
            url: `https://iframe.videodelivery.net/d${count}`,
          },
        }),
        { status: 200 },
      )
    }) as unknown as typeof fetch
    const result = await uploadPublicVideo(new Blob([new Uint8Array(10)]), "token", {
      durationSeconds: 30,
    })
    expect(result.uid).toBe("d2")
    expect(count).toBe(2)
    expect(sent.length).toBe(2)
  })

  test("回数・長さの上限で断られたら、その理由で止める（Worker 経由で送り直さない）", async () => {
    const sent = installFakeXhr(["ok"])
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ error: "本日の動画のアップロードは5回までです", data: null }),
        { status: 429 },
      )) as unknown as typeof fetch
    await expect(
      uploadPublicVideo(new Blob([new Uint8Array(10)]), "token", { durationSeconds: 30 }),
    ).rejects.toThrow("5回まで")
    expect(sent.length).toBe(0)
  })

  test("アップロード先をもらえない（API の不調）ときは Worker を通して送る", async () => {
    const sent = installFakeXhr(["ok"])
    globalThis.fetch = (async () =>
      new Response("{}", { status: 502 })) as unknown as typeof fetch
    const result = await uploadPublicVideo(new Blob([new Uint8Array(10)]), "token", {
      durationSeconds: 30,
    })
    expect(result.uid).toBe("u1")
    expect(sent.length).toBe(1)
  })

  test("ログインしていなければ送らない", async () => {
    const sent = installFakeXhr(["ok"])
    await expect(uploadPublicVideo(new Blob([]), null)).rejects.toThrow()
    expect(sent.length).toBe(0)
  })
})
