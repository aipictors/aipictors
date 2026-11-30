import { describe, expect, test } from "bun:test"
import { isProbablyInLocale } from "~/utils/auto-translate"

describe("isProbablyInLocale（「〇〇語に翻訳」を出さない文）", () => {
  test("日本語の画面: かな・漢字の文はそのまま、英語の文は訳せる", () => {
    expect(isProbablyInLocale("夕焼けの少女", "ja")).toBe(true)
    expect(isProbablyInLocale("A girl at sunset", "ja")).toBe(false)
  })

  test("英語の画面: ラテン文字だけの文はそのまま、日本語・韓国語は訳せる", () => {
    expect(isProbablyInLocale("A girl at sunset", "en")).toBe(true)
    expect(isProbablyInLocale("夕焼けの少女", "en")).toBe(false)
    expect(isProbablyInLocale("노을 소녀", "en")).toBe(false)
  })

  test("中国語の画面: かなを含む文（日本語）は訳せる", () => {
    expect(isProbablyInLocale("夕阳下的少女", "zh-Hans")).toBe(true)
    expect(isProbablyInLocale("夕焼けの少女", "zh-Hans")).toBe(false)
  })

  test("韓国語・ロシア語の画面", () => {
    expect(isProbablyInLocale("노을 소녀", "ko")).toBe(true)
    expect(isProbablyInLocale("夕焼けの少女", "ko")).toBe(false)
    expect(isProbablyInLocale("Девушка на закате", "ru")).toBe(true)
  })

  test("ラテン文字の言語（英語以外）の画面では、ラテン文字の文も訳せる", () => {
    expect(isProbablyInLocale("A girl at sunset", "es")).toBe(false)
  })

  test("文字のない文（絵文字・数字だけ）は訳さない", () => {
    expect(isProbablyInLocale("🌅✨", "ja")).toBe(true)
    expect(isProbablyInLocale("2026", "en")).toBe(true)
  })
})
