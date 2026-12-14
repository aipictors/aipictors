import { describe, expect, test } from "bun:test"
import { canUseNativeHls } from "~/utils/native-hls"

const CHROME_WINDOWS =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36"
const EDGE_WINDOWS = `${CHROME_WINDOWS} Edg/159.0.0.0`
const CHROME_ANDROID =
  "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36"
const SAFARI_MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15"
const SAFARI_IOS =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
const CHROME_IOS =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/159.0.0.0 Mobile/15E148 Safari/604.1"

describe("HLS の標準再生を使うか", () => {
  test("Chrome・Edge は標準再生に対応していても hls.js を使う（ループで止まるため）", () => {
    expect(canUseNativeHls(CHROME_WINDOWS, true)).toBe(false)
    expect(canUseNativeHls(EDGE_WINDOWS, true)).toBe(false)
    expect(canUseNativeHls(CHROME_ANDROID, true)).toBe(false)
  })

  test("Safari と iOS のブラウザは標準再生を使う", () => {
    expect(canUseNativeHls(SAFARI_MAC, true)).toBe(true)
    expect(canUseNativeHls(SAFARI_IOS, true)).toBe(true)
    expect(canUseNativeHls(CHROME_IOS, true)).toBe(true)
  })

  test("標準再生に対応していなければ使わない", () => {
    expect(canUseNativeHls(SAFARI_MAC, false)).toBe(false)
  })
})
