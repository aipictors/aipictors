import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import {
  isAppleTouchDevice,
  shouldOfferManualSave,
  USER_GESTURE_WINDOW_MS,
} from "~/routes/($lang).generation._index/utils/download-image-file"

const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1"
const IPHONE_CHROME =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1"
const MAC_SAFARI =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15"
const ANDROID_CHROME =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36"

describe("iPhone で保存が止められたときの押し直し", () => {
  test("iPhone は Safari も Chrome も対象（どちらも WebKit）", () => {
    expect(isAppleTouchDevice(IPHONE_SAFARI, 5)).toBe(true)
    expect(isAppleTouchDevice(IPHONE_CHROME, 5)).toBe(true)
  })

  test("Mac の UA を名乗る iPad はタッチ対応かで見分ける", () => {
    expect(isAppleTouchDevice(MAC_SAFARI, 5)).toBe(true)
    expect(isAppleTouchDevice(MAC_SAFARI, 0)).toBe(false)
  })

  test("Android や PC は対象外", () => {
    expect(isAppleTouchDevice(ANDROID_CHROME, 5)).toBe(false)
  })

  test("押してからすぐ保存できたときは「保存する」を出さない", () => {
    expect(shouldOfferManualSave(1000, 1000 + 300, true)).toBe(false)
  })

  test("準備に時間がかかったら iPhone では「保存する」を出す", () => {
    expect(
      shouldOfferManualSave(1000, 1000 + USER_GESTURE_WINDOW_MS + 1, true),
    ).toBe(true)
    // iPhone 以外は押した操作の期限で保存を止めないので出さない
    expect(
      shouldOfferManualSave(1000, 1000 + USER_GESTURE_WINDOW_MS + 1, false),
    ).toBe(false)
  })

  const callers = [
    "app/routes/($lang).generation._index/components/generation-task-download-button.tsx",
    "app/routes/($lang).generation._index/components/generation-task-sheet-view.tsx",
    "app/routes/($lang).generation._index/components/generation-view/generation-canvas-actions.tsx",
  ]

  for (const path of callers) {
    test(`${path} は i18n を渡して「保存する」と失敗のお知らせを出せるようにする`, () => {
      const source = readFileSync(path, "utf8")
      expect(source).toMatch(/downloadImageFile\([\s\S]{0,300}\bi18n,/)
    })
  }
})
