import { describe, expect, test } from "bun:test"
import {
  HQ_VIDEO_PART_SIZE,
  isOwnHqVideoKey,
  isValidHqVideoPart,
  startsWithFtyp,
  toHqVideoDayPrefix,
  toHqVideoIndexKey,
  toHqVideoInfo,
  toHqVideoKey,
  toHqVideoUrl,
  toJstDateKey,
  toStreamCopyBody,
  validateHqVideoRequest,
} from "~/lib/server/hq-video-upload.server"
import {
  getHqVideoDailyLimit,
  getVideoUidFromWorkUrl,
  inspectHqVideo,
  shouldAutoPlayHqVideo,
} from "~/utils/video-hq"

const MB = 1024 * 1024

describe("高画質の動画投稿", () => {
  test("日付は日本時間（UTC 15 時で翌日）", () => {
    expect(toJstDateKey(Date.UTC(2026, 11, 21, 14, 59))).toBe("20261221")
    expect(toJstDateKey(Date.UTC(2026, 11, 21, 15, 0))).toBe("20261222")
  })

  test("置き場所はユーザーと日付ごと・自分の key だけ通す", () => {
    const now = Date.UTC(2026, 11, 22, 0, 0)
    const id = "0123456789abcdef0123456789abcdef"
    const key = toHqVideoKey({ userId: "123", id, now })
    expect(key).toBe(`videos/hq/123/20261222/${id}.mp4`)
    expect(key.startsWith(toHqVideoDayPrefix("123", now))).toBe(true)
    expect(isOwnHqVideoKey(key, "123")).toBe(true)
    expect(isOwnHqVideoKey(key, "12")).toBe(false)
    expect(isOwnHqVideoKey("videos/hq/123/20261222/../x.mp4", "123")).toBe(
      false,
    )
    expect(toHqVideoUrl(key)).toBe(`https://files.aipictors.com/${key}`)
  })

  test("本数は無料 1・サブスク 3", () => {
    expect(getHqVideoDailyLimit(null)).toBe(1)
    expect(getHqVideoDailyLimit("TWO_DAYS")).toBe(1)
    expect(getHqVideoDailyLimit("LITE")).toBe(3)
    expect(getHqVideoDailyLimit("PREMIUM")).toBe(3)
  })

  test("大きさ・長さ・解像度・ビットレート", () => {
    const ok = {
      sizeBytes: 150 * MB,
      durationSeconds: 170,
      width: 2048,
      height: 1152,
    }
    expect(validateHqVideoRequest(ok, null)).toBe(null)
    expect(
      validateHqVideoRequest({ ...ok, width: 1440, height: 2560 }, null),
    ).toBe(null)
    expect(
      validateHqVideoRequest({ ...ok, width: 3840, height: 2160 }, null),
    ).not.toBe(null)
    expect(
      validateHqVideoRequest({ ...ok, sizeBytes: 201 * MB }, null),
    ).not.toBe(null)
    // 150MB を 60 秒 = 約 21Mbps は重すぎる
    expect(
      validateHqVideoRequest({ ...ok, durationSeconds: 60 }, null),
    ).not.toBe(null)
    expect(
      validateHqVideoRequest({ ...ok, durationSeconds: 250 }, null),
    ).not.toBe(null)
    expect(
      validateHqVideoRequest({ ...ok, durationSeconds: 250 }, "LITE"),
    ).toBe(null)
  })

  test("Stream への取り込みと高画質の情報", () => {
    const key = "videos/hq/1/20261222/0123456789abcdef0123456789abcdef.mp4"
    expect(toHqVideoIndexKey("ab".repeat(16))).toBe(
      `videos/hq-index/${"ab".repeat(16)}.json`,
    )
    expect(
      toHqVideoInfo({
        key,
        width: 2048,
        height: 1152,
        sizeBytes: 100 * MB,
        durationSeconds: 100,
      }),
    ).toEqual({
      url: `https://files.aipictors.com/${key}`,
      width: 2048,
      height: 1152,
      bitrate: Math.round((100 * MB * 8) / 100),
    })
    expect(toStreamCopyBody({ url: "u", userId: "5", passType: null })).toEqual(
      {
        url: "u",
        creator: "user:5",
        maxDurationSeconds: 182,
        meta: { name: "user-5.mp4", hq: "1" },
      },
    )
  })

  test("作品の url から uid", () => {
    const uid = "0123456789abcdef0123456789abcdef"
    expect(
      getVideoUidFromWorkUrl(`https://files.aipictors.com/videos/${uid}.mp4`),
    ).toBe(uid)
    expect(
      getVideoUidFromWorkUrl(`https://iframe.videodelivery.net/${uid}`),
    ).toBe(uid)
    expect(
      getVideoUidFromWorkUrl(
        `https://files.aipictors.com/videos/hq/1/20261222/${uid}.mp4`,
      ),
    ).toBe(null)
  })

  test("部分の大きさ", () => {
    const total = HQ_VIDEO_PART_SIZE * 2 + 10
    expect(
      isValidHqVideoPart({
        partNumber: 1,
        partBytes: HQ_VIDEO_PART_SIZE,
        totalBytes: total,
      }),
    ).toBe(true)
    expect(
      isValidHqVideoPart({ partNumber: 3, partBytes: 10, totalBytes: total }),
    ).toBe(true)
    expect(
      isValidHqVideoPart({ partNumber: 3, partBytes: 11, totalBytes: total }),
    ).toBe(false)
    expect(
      isValidHqVideoPart({ partNumber: 4, partBytes: 10, totalBytes: total }),
    ).toBe(false)
    expect(
      isValidHqVideoPart({ partNumber: 0, partBytes: 10, totalBytes: total }),
    ).toBe(false)
  })

  test("先頭が ftyp か", () => {
    expect(
      startsWithFtyp(new Uint8Array([0, 0, 0, 32, 0x66, 0x74, 0x79, 0x70])),
    ).toBe(true)
    expect(
      startsWithFtyp(new Uint8Array([0, 0, 0, 32, 0x6d, 0x6f, 0x6f, 0x76])),
    ).toBe(false)
  })
})

const box = (type: string, ...children: Uint8Array[]) => {
  const size = 8 + children.reduce((sum, c) => sum + c.length, 0)
  const out = new Uint8Array(size)
  new DataView(out.buffer).setUint32(0, size)
  out.set(new TextEncoder().encode(type), 4)
  let offset = 8
  for (const child of children) {
    out.set(child, offset)
    offset += child.length
  }
  return out
}
const raw = (...bytes: number[]) => new Uint8Array(bytes)
const avcC = (profile: number) => box("avcC", raw(1, profile, 0, 40))
const file = (...boxes: Uint8Array[]) => new Blob(boxes as BlobPart[])

describe("そのまま配信できる MP4 か", () => {
  const ftyp = box("ftyp", new TextEncoder().encode("isom"))
  const mdat = box("mdat", new Uint8Array(100))

  test("H.264 High + AAC（moov が後ろでも読む）", async () => {
    const moov = box(
      "moov",
      box("avc1", avcC(100)),
      box("hdlr", new TextEncoder().encode("soun")),
      box("mp4a"),
    )
    expect(await inspectHqVideo(file(ftyp, mdat, moov))).toEqual({ ok: true })
  })

  test("音声なし", async () => {
    expect(
      await inspectHqVideo(
        file(ftyp, box("moov", box("avc1", avcC(77))), mdat),
      ),
    ).toEqual({ ok: true })
  })

  test("HEVC・10bit・Opus・MP4 でないものは不可", async () => {
    expect(
      await inspectHqVideo(file(ftyp, box("moov", box("hvc1")), mdat)),
    ).toEqual({ ok: false, reason: "codec" })
    expect(
      await inspectHqVideo(
        file(ftyp, box("moov", box("avc1", avcC(110))), mdat),
      ),
    ).toEqual({ ok: false, reason: "high-bit-depth" })
    expect(
      await inspectHqVideo(
        file(
          ftyp,
          box(
            "moov",
            box("avc1", avcC(100)),
            box("hdlr", new TextEncoder().encode("soun")),
            box("Opus"),
          ),
          mdat,
        ),
      ),
    ).toEqual({ ok: false, reason: "audio" })
    expect(await inspectHqVideo(file(mdat, box("moov")))).toEqual({
      ok: false,
      reason: "not-mp4",
    })
  })
})

describe("作品ページで高画質を自動で選ぶか", () => {
  const info = { url: "u", width: 2048, height: 1152, bitrate: 10_000_000 }
  const nav = (props: { connection?: object; smooth?: boolean }) =>
    ({
      connection: props.connection,
      mediaCapabilities: {
        decodingInfo: async () => ({
          supported: true,
          smooth: props.smooth ?? true,
        }),
      },
    }) as unknown as Navigator

  test("滑らかに再生でき回線も足りるときだけ", async () => {
    expect(await shouldAutoPlayHqVideo(info, { navigator: nav({}) })).toBe(true)
    expect(
      await shouldAutoPlayHqVideo(info, { navigator: nav({ smooth: false }) }),
    ).toBe(false)
    expect(
      await shouldAutoPlayHqVideo(info, {
        navigator: nav({ connection: { saveData: true } }),
      }),
    ).toBe(false)
    expect(
      await shouldAutoPlayHqVideo(info, {
        navigator: nav({ connection: { effectiveType: "3g" } }),
      }),
    ).toBe(false)
    expect(
      await shouldAutoPlayHqVideo(info, {
        navigator: nav({ connection: { effectiveType: "4g", downlink: 8 } }),
      }),
    ).toBe(false)
    expect(
      await shouldAutoPlayHqVideo(info, {
        navigator: nav({ connection: { effectiveType: "4g", downlink: 10 } }),
      }),
    ).toBe(true)
    expect(
      await shouldAutoPlayHqVideo(info, { navigator: {} as Navigator }),
    ).toBe(false)
  })
})
