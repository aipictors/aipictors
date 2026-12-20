import { describe, expect, test } from "bun:test"
import {
  decodeVideoGenerationInfo,
  encodeVideoGenerationInfo,
  formatVideoGenerationParams,
  parseVideoGenerationParams,
  toVideoReferencePath,
  type VideoGenerationInfo,
} from "~/routes/($lang).video-generation._index/utils/video-generation-info"

const i2v: VideoGenerationInfo = {
  mode: "I2V",
  prompt: "メガネをくいっとする",
  durationSec: 5,
  aspect: "SQUARE",
  quality: "NORMAL",
  referenceImageUrl: "https://files.aipictors.com/ref.webp",
}

describe("video-generation-info", () => {
  test("投稿画面への受け渡し: そのまま戻る。aipictors 以外の画像やおかしな値は落とす", () => {
    expect(decodeVideoGenerationInfo(encodeVideoGenerationInfo(i2v))).toEqual(
      i2v,
    )
    expect(
      decodeVideoGenerationInfo(
        JSON.stringify({
          ...i2v,
          referenceImageUrl: "https://evil.test/a.png",
        }),
      )?.referenceImageUrl,
    ).toBeNull()
    expect(
      decodeVideoGenerationInfo(JSON.stringify({ ...i2v, mode: "X" })),
    ).toBeNull()
    expect(decodeVideoGenerationInfo("{")).toBeNull()
    expect(decodeVideoGenerationInfo(null)).toBeNull()
  })

  test("作品の生成情報の文字列: 読める形で書いて、作品ページで読み戻せる", () => {
    const text = formatVideoGenerationParams(i2v)
    expect(text).toBe(
      "Aipictors 動画生成（画像から・5秒・1:1・標準）\n参照画像: https://files.aipictors.com/ref.webp",
    )
    expect(parseVideoGenerationParams(text, i2v.prompt)).toEqual(i2v)
    const t2v = {
      ...i2v,
      mode: "T2V" as const,
      aspect: "PORTRAIT_2_3" as const,
      quality: "PRO" as const,
      referenceImageUrl: null,
    }
    expect(
      parseVideoGenerationParams(formatVideoGenerationParams(t2v), t2v.prompt),
    ).toEqual(t2v)
    expect(parseVideoGenerationParams("Steps: 20", "x")).toBeNull()
    expect(parseVideoGenerationParams(null, "x")).toBeNull()
  })

  test("参照生成の URL: 画像からは参照画像、文章からは縦横を渡す", () => {
    const params = new URLSearchParams(toVideoReferencePath(i2v).split("?")[1])
    expect(params.get("imageUrl")).toBe(i2v.referenceImageUrl)
    expect(params.get("prompt")).toBe(i2v.prompt)
    expect(params.get("sec")).toBe("5")
    expect(params.get("quality")).toBe("normal")
    const t2v = new URLSearchParams(
      toVideoReferencePath({
        ...i2v,
        mode: "T2V",
        aspect: "PORTRAIT",
        referenceImageUrl: null,
      }).split("?")[1],
    )
    expect(t2v.get("mode")).toBe("t2v")
    expect(t2v.get("aspect")).toBe("9:16")
    expect(t2v.get("imageUrl")).toBeNull()
  })
})
