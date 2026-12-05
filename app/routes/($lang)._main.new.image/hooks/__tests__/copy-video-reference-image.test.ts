import { expect, test } from "bun:test"
import { copyVideoReferenceImage } from "~/routes/($lang)._main.new.image/hooks/use-post-image-submit"

const info = {
  mode: "I2V" as const,
  prompt: "p",
  durationSec: 5,
  aspect: "SQUARE" as const,
  quality: "NORMAL" as const,
  referenceImageUrl: "https://generative-files.aipictors.com/a",
}

test("参照画像は作品用に写した URL に差し替える", async () => {
  const result = await copyVideoReferenceImage(info, "token", {
    fetch: (async () => new Response(new Blob(["x"]))) as unknown as typeof fetch,
    upload: async () => "https://files.aipictors.com/copied.webp",
  })
  expect(result.referenceImageUrl).toBe("https://files.aipictors.com/copied.webp")
})

test("写せなかったときは元の URL のまま（投稿は止めない）", async () => {
  const result = await copyVideoReferenceImage(info, "token", {
    fetch: (async () => new Response("", { status: 404 })) as unknown as typeof fetch,
    upload: async () => "never",
  })
  expect(result.referenceImageUrl).toBe(info.referenceImageUrl)
  const failed = await copyVideoReferenceImage(info, "token", {
    fetch: (async () => new Response(new Blob(["x"]))) as unknown as typeof fetch,
    upload: async () => {
      throw new Error("upload")
    },
  })
  expect(failed.referenceImageUrl).toBe(info.referenceImageUrl)
})
