import { describe, expect, test } from "bun:test"
import { blurPixels } from "~/routes/($lang).my.calendar/utils/blur-pixels"

describe("余白のぼかし", () => {
  test("1 色の絵は変わらない", () => {
    const pixels = new Uint8ClampedArray(20 * 10 * 4).fill(200)
    blurPixels(pixels, 20, 10, 7)
    expect(pixels.every((value) => value === 200)).toBe(true)
  })

  test("白黒の境目が、隣との差の小さいなだらかな変化になる", () => {
    const width = 240
    const pixels = new Uint8ClampedArray(width * 4).fill(255)
    pixels.fill(0, 0, width * 2)
    blurPixels(pixels, width, 1, 8)
    const line = Array.from({ length: width }, (_, x) => pixels[x * 4])
    const steps = line.slice(1).map((value, x) => value - line[x])
    expect(line[0]).toBe(0)
    expect(line[width - 1]).toBeGreaterThan(250)
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...steps)).toBeLessThan(16)
  })
})
