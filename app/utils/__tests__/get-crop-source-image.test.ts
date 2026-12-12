import { expect, test } from "bun:test"
import {
  CROP_SOURCE_MAX_EDGE,
  CROP_SOURCE_MAX_PIXELS,
  getCropSourceSize,
} from "~/utils/get-crop-source-image"

test("上限以下の画像は縮めない", () => {
  expect(getCropSourceSize(1920, 1080)).toEqual({
    width: 1920,
    height: 1080,
    isScaled: false,
  })
  expect(getCropSourceSize(4096, 3000).isScaled).toBe(false)
})

test("長辺が上限を超える画像は縦横比を保って縮める", () => {
  const size = getCropSourceSize(8000, 8000)
  expect(size.isScaled).toBe(true)
  expect(size.width).toBeLessThanOrEqual(CROP_SOURCE_MAX_EDGE)
  expect(size.height).toBeLessThanOrEqual(CROP_SOURCE_MAX_EDGE)
  expect(size.width).toBe(size.height)
})

test("縦長・横長の画像は面積の上限も守る", () => {
  const size = getCropSourceSize(12000, 9000)
  expect(size.width * size.height).toBeLessThan(CROP_SOURCE_MAX_PIXELS)
  expect(size.width / size.height).toBeCloseTo(12000 / 9000, 2)
  const tall = getCropSourceSize(3000, 30000)
  expect(tall.width * tall.height).toBeLessThan(CROP_SOURCE_MAX_PIXELS)
  expect(tall.height).toBeLessThanOrEqual(CROP_SOURCE_MAX_EDGE)
})

test("大きさが 0 のときはそのまま返す", () => {
  expect(getCropSourceSize(0, 0).isScaled).toBe(false)
})
