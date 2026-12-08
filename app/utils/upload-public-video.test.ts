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
afterEach(() => {
  globalThis.XMLHttpRequest = originalXhr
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

  test("ログインしていなければ送らない", async () => {
    const sent = installFakeXhr(["ok"])
    await expect(uploadPublicVideo(new Blob([]), null)).rejects.toThrow()
    expect(sent.length).toBe(0)
  })
})
