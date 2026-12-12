import { afterEach, beforeEach, expect, test } from "bun:test"
import { getCroppedImage } from "~/utils/get-cropped-image"

type DrawCall = unknown[]

const originalImage = globalThis.Image
const originalCreateElement = document.createElement.bind(document)

let drawCalls: DrawCall[] = []
let getImageDataCalls = 0
let canvasSize = { width: 0, height: 0 }

beforeEach(() => {
  drawCalls = []
  getImageDataCalls = 0
  canvasSize = { width: 0, height: 0 }

  class FakeImage {
    width = 12000
    height = 9000
    private listeners = new Map<string, () => void>()
    addEventListener(name: string, listener: () => void) {
      this.listeners.set(name, listener)
    }
    setAttribute() {}
    set src(_value: string) {
      queueMicrotask(() => this.listeners.get("load")?.())
    }
  }
  // @ts-expect-error テスト用の代用
  globalThis.Image = FakeImage

  document.createElement = ((tag: string) => {
    if (tag !== "canvas") return originalCreateElement(tag)
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        drawImage: (...args: unknown[]) => {
          drawCalls.push(args.slice(1))
          canvasSize = { width: canvas.width, height: canvas.height }
        },
        getImageData: () => {
          getImageDataCalls += 1
          return {}
        },
      }),
      toDataURL: (type: string) => `data:${type};base64,xx`,
    }
    return canvas
  }) as typeof document.createElement
})

afterEach(() => {
  globalThis.Image = originalImage
  document.createElement = originalCreateElement
})

test("画像全体ではなく切り抜く範囲だけを canvas に描く", async () => {
  const result = await getCroppedImage("data:image/png;base64,xx", {
    x: 100,
    y: 200,
    width: 800,
    height: 600,
  })

  expect(result).toBe("data:image/webp;base64,xx")
  expect(drawCalls).toEqual([[100, 200, 800, 600, 0, 0, 800, 600]])
  expect(canvasSize).toEqual({ width: 800, height: 600 })
  expect(getImageDataCalls).toBe(0)
})

test("切り抜く範囲が大きすぎるときは canvas の上限に収まるよう縮める", async () => {
  await getCroppedImage("data:image/png;base64,xx", {
    x: 0,
    y: 0,
    width: 12000,
    height: 9000,
  })

  expect(canvasSize.width * canvasSize.height).toBeLessThanOrEqual(16_000_000)
  expect(canvasSize.width / canvasSize.height).toBeCloseTo(12000 / 9000, 1)
})
