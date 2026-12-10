import { describe, expect, it } from "bun:test"
import {
  findCannyEdges,
  toLinePixels,
} from "~/routes/($lang).generation_.studio/utils/studio-edge-image"

const square = (size: number, from: number, to: number) => {
  const data = new Uint8ClampedArray(size * size * 4)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const inside = x >= from && x < to && y >= from && y < to
      const o = (y * size + x) * 4
      data[o] = data[o + 1] = data[o + 2] = inside ? 255 : 0
      data[o + 3] = 255
    }
  }
  return { data, width: size, height: size }
}

describe("studio-edge-image", () => {
  it("四角の輪郭だけが線になり、中と外は空", () => {
    const edges = findCannyEdges(square(40, 10, 30))
    const count = edges.reduce((sum, value) => sum + value, 0)
    // 一辺 20px の輪郭 ≒ 80px。細い線（太らない）
    expect(count).toBeGreaterThan(60)
    expect(count).toBeLessThan(200)
    expect(edges[20 * 40 + 20]).toBe(0)
    expect(edges[2 * 40 + 2]).toBe(0)
    expect(
      edges[20 * 40 + 9] + edges[20 * 40 + 10] + edges[20 * 40 + 11],
    ).toBeGreaterThan(0)
  })

  it("真っ黒な画像には線が無い", () => {
    const edges = findCannyEdges(square(20, 0, 0))
    expect(edges.every((value) => value === 0)).toBe(true)
  })

  it("線を黒地に白で重ねる", () => {
    const a = new Uint8Array([1, 0, 0, 0])
    const b = new Uint8Array([0, 0, 0, 1])
    const pixels = toLinePixels([a, b], 2, 2)
    expect(Array.from(pixels.data.slice(0, 4))).toEqual([255, 255, 255, 255])
    expect(Array.from(pixels.data.slice(4, 8))).toEqual([0, 0, 0, 255])
    expect(Array.from(pixels.data.slice(12, 16))).toEqual([255, 255, 255, 255])
  })
})
