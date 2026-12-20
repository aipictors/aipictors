import { describe, expect, test } from "bun:test"
import { estimateBpm } from "~/routes/($lang).video-generation._index/utils/estimate-bpm"

/** 拍ごとに短いクリック音を鳴らした波形 */
const clicks = (bpm: number, seconds: number, sampleRate = 8000) => {
  const samples = new Float32Array(seconds * sampleRate)
  const interval = (60 / bpm) * sampleRate
  for (let at = 0; at < samples.length; at += interval) {
    for (let i = 0; i < 200 && at + i < samples.length; i++) {
      samples[Math.floor(at) + i] = Math.sin(i / 3) * Math.exp(-i / 40)
    }
  }
  return samples
}

describe("estimateBpm", () => {
  test("拍の間隔から BPM を求める", () => {
    expect(
      Math.abs((estimateBpm(clicks(128, 20), 8000) ?? 0) - 128),
    ).toBeLessThanOrEqual(2)
    expect(
      Math.abs((estimateBpm(clicks(100, 20), 8000) ?? 0) - 100),
    ).toBeLessThanOrEqual(2)
  })
  test("80〜160 に寄せる", () => {
    expect(
      Math.abs((estimateBpm(clicks(70, 20), 8000) ?? 0) - 140),
    ).toBeLessThanOrEqual(3)
  })
  test("短すぎると分からない", () => {
    expect(estimateBpm(new Float32Array(1000), 8000)).toBeNull()
  })
})
