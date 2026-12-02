import { describe, expect, it } from "bun:test"
import { softenDepthPixels } from "~/routes/($lang).generation_.studio/utils/studio-depth-overlap"

/** 左半分が奥（明るさ 80）、右半分が手前（明るさ 200）の奥行き画像 */
const makeImage = (width: number, height: number) => {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const v = x < width / 2 ? 80 : 200
      const i = (y * width + x) * 4
      data[i] = data[i + 1] = data[i + 2] = v
      data[i + 3] = 255
    }
  }
  return data
}

describe("softenDepthPixels", () => {
  it("gap は境目の奥側だけを黒くし、手前は残す", () => {
    const data = makeImage(64, 8)
    expect(softenDepthPixels(data, 64, 8, "gap")).toBeGreaterThan(0)
    expect(data[(4 * 64 + 31) * 4]).toBe(0)
    expect(data[(4 * 64 + 48) * 4]).toBe(200)
    expect(data[(4 * 64 + 2) * 4]).toBe(80)
  })

  it("blur は境目のまわりの明るさをなだらかにする", () => {
    const data = makeImage(64, 8)
    softenDepthPixels(data, 64, 8, "blur")
    const near = data[(4 * 64 + 33) * 4]
    expect(near).toBeGreaterThan(80)
    expect(near).toBeLessThan(200)
  })

  it("背景（黒）との境目や一様な画像は変えない", () => {
    const data = new Uint8ClampedArray(16 * 16 * 4).fill(0)
    for (let i = 0; i < 16 * 16; i++) {
      if (i % 16 > 7) data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = 200
    }
    const before = Array.from(data)
    expect(softenDepthPixels(data, 16, 16, "gap")).toBe(0)
    expect(Array.from(data)).toEqual(before)
  })
})
