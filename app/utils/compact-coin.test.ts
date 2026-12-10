import { expect, test } from "bun:test"
import { toCompactCoin } from "./compact-coin"

test("日本語は 1 万から「万」で縮める", () => {
  expect(toCompactCoin(666, "ja")).toBe("666")
  expect(toCompactCoin(9999, "ja")).toBe("9,999")
  expect(toCompactCoin(95396, "ja")).toBe("9.5万")
  expect(toCompactCoin(1234567, "ja")).toBe("123.5万")
})

test("英語などは 1,000 から K で縮める", () => {
  expect(toCompactCoin(999, "en")).toBe("999")
  expect(toCompactCoin(95396, "en")).toBe("95.4K")
})
