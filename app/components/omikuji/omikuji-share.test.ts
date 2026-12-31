import { describe, expect, test } from "bun:test"
import {
  parseOmikujiShareKey,
  toOmikujiCardUrl,
  toOmikujiShareKey,
} from "~/components/omikuji/omikuji-share"

describe("おみくじの結果のシェア", () => {
  test("URL の文字にして、元に戻せる", () => {
    const share = { fortune: "daikichi", drawNumber: 12 } as const
    expect(toOmikujiShareKey(share)).toBe("daikichi-12")
    expect(parseOmikujiShareKey("daikichi-12")).toEqual(share)
    expect(toOmikujiCardUrl(share)).toBe(
      "https://card.aipictors.com/omikuji/v1/daikichi-12.png",
    )
  })

  test("知らない結果・おかしな日数は読まない", () => {
    for (const key of [undefined, "", "abc-1", "daikichi-0", "kyo-12345"]) {
      expect(parseOmikujiShareKey(key)).toBeNull()
    }
  })
})
