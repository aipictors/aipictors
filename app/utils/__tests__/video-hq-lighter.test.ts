import { describe, expect, it } from "bun:test"
import {
  isHqVideoLighter,
  isMp4FastStart,
  shouldAutoPlayHqVideo,
  toStandardBitrate,
} from "~/utils/video-hq"

const smoothNavigator = (connection: Record<string, unknown>) =>
  ({
    connection,
    mediaCapabilities: {
      decodingInfo: async () => ({ supported: true, smooth: true }),
    },
  }) as unknown as Navigator

describe("toStandardBitrate", () => {
  it("元のファイルとの大きさの比から軽い版のビットレートを出す", () => {
    // 元 3.5Mbps・100MB、軽い版 130MB → 4.55Mbps
    expect(toStandardBitrate(3_500_000, 100_000_000, 130_000_000)).toBe(
      4_550_000,
    )
  })

  it("大きさが分からなければ出さない", () => {
    expect(toStandardBitrate(3_000_000, 0, 1000)).toBeUndefined()
    expect(toStandardBitrate(0, 1000, 1000)).toBeUndefined()
  })
})

describe("isHqVideoLighter", () => {
  const base = {
    url: "u",
    width: 1080,
    height: 1620,
    bitrate: 3_488_149,
    isFastStart: true,
  }

  it("元のファイルの方が軽ければ true", () => {
    expect(isHqVideoLighter({ ...base, standardBitrate: 4_300_000 })).toBe(true)
  })

  it("軽い版の方が軽い・分からないときは false", () => {
    expect(isHqVideoLighter({ ...base, standardBitrate: 2_000_000 })).toBe(
      false,
    )
    expect(isHqVideoLighter(base)).toBe(false)
  })

  it("moov が末尾（すぐ始まらない）なら、軽くても false", () => {
    expect(
      isHqVideoLighter({
        ...base,
        standardBitrate: 4_300_000,
        isFastStart: false,
      }),
    ).toBe(false)
  })
})

describe("shouldAutoPlayHqVideo", () => {
  const info = {
    url: "u",
    width: 1080,
    height: 1620,
    bitrate: 3_500_000,
    isFastStart: true,
  }

  it("回線が細いときは、重い元のファイルを選ばない", async () => {
    const navigator = smoothNavigator({ effectiveType: "4g", downlink: 2 })
    expect(
      await shouldAutoPlayHqVideo(
        { ...info, standardBitrate: 2_000_000 },
        { navigator },
      ),
    ).toBe(false)
  })

  it("回線が細くても、元のファイルの方が軽ければ選ぶ", async () => {
    const navigator = smoothNavigator({ effectiveType: "3g", downlink: 2 })
    expect(
      await shouldAutoPlayHqVideo(
        { ...info, standardBitrate: 4_300_000 },
        { navigator },
      ),
    ).toBe(true)
  })

  it("端末で滑らかに再生できなければ、軽くても選ばない", async () => {
    const navigator = {
      connection: { effectiveType: "4g", downlink: 10 },
      mediaCapabilities: {
        decodingInfo: async () => ({ supported: true, smooth: false }),
      },
    } as unknown as Navigator
    expect(
      await shouldAutoPlayHqVideo(
        { ...info, standardBitrate: 4_300_000 },
        { navigator },
      ),
    ).toBe(false)
  })
})

const box = (type: string, size: number) => {
  const bytes = new Uint8Array(8)
  new DataView(bytes.buffer).setUint32(0, size)
  bytes.set([...type].map((c) => c.charCodeAt(0)), 4)
  return bytes
}

const concat = (...parts: Uint8Array[]) => {
  const sizes = parts.map((part) => new DataView(part.buffer).getUint32(0))
  const out = new Uint8Array(sizes.reduce((a, b) => a + b, 0))
  let offset = 0
  parts.forEach((part, i) => {
    out.set(part, offset)
    offset += sizes[i]
  })
  return out
}

describe("isMp4FastStart", () => {
  it("moov が mdat より前なら true", () => {
    expect(isMp4FastStart(concat(box("ftyp", 32), box("moov", 64)))).toBe(true)
  })

  it("mdat が先（moov が末尾）なら false", () => {
    expect(
      isMp4FastStart(concat(box("ftyp", 32), box("free", 8), box("mdat", 8))),
    ).toBe(false)
  })

  it("先頭だけでは分からなければ undefined", () => {
    expect(isMp4FastStart(box("ftyp", 4096))).toBeUndefined()
    expect(isMp4FastStart(new Uint8Array(0))).toBeUndefined()
  })
})
