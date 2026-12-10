/**
 * 線画（Canny 相当）。画像（RGBA）を灰色にして → ぼかし → Sobel で勾配 → 細くする（非極大抑制）→
 * 2 つのしきい値でつなぐ（ヒステリシス）。結果は黒地に白い線
 */
export type StudioPixels = {
  data: Uint8ClampedArray
  width: number
  height: number
}

const toGray = (image: StudioPixels) => {
  const gray = new Float32Array(image.width * image.height)
  for (let i = 0; i < gray.length; i += 1) {
    const o = i * 4
    const alpha = image.data[o + 3] / 255
    // 透明は黒（地）として扱う
    gray[i] =
      (0.299 * image.data[o] +
        0.587 * image.data[o + 1] +
        0.114 * image.data[o + 2]) *
      alpha
  }
  return gray
}

/** 3×3 のガウシアン（ぼかし） */
const blur = (gray: Float32Array, width: number, height: number) => {
  const out = new Float32Array(gray.length)
  const k = [1, 2, 1, 2, 4, 2, 1, 2, 1]
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let sum = 0
      let n = 0
      for (let j = -1; j <= 1; j += 1) {
        for (let i = -1; i <= 1; i += 1) {
          const xx = Math.min(width - 1, Math.max(0, x + i))
          const yy = Math.min(height - 1, Math.max(0, y + j))
          const weight = k[(j + 1) * 3 + (i + 1)]
          sum += gray[yy * width + xx] * weight
          n += weight
        }
      }
      out[y * width + x] = sum / n
    }
  }
  return out
}

export const findCannyEdges = (
  image: StudioPixels,
  options: { low?: number; high?: number } = {},
): Uint8Array => {
  const { width, height } = image
  const low = options.low ?? 30
  const high = options.high ?? 80
  const gray = blur(toGray(image), width, height)
  const magnitude = new Float32Array(width * height)
  const direction = new Uint8Array(width * height)
  const at = (x: number, y: number) =>
    gray[
      Math.min(height - 1, Math.max(0, y)) * width +
        Math.min(width - 1, Math.max(0, x))
    ]
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const gx =
        -at(x - 1, y - 1) -
        2 * at(x - 1, y) -
        at(x - 1, y + 1) +
        at(x + 1, y - 1) +
        2 * at(x + 1, y) +
        at(x + 1, y + 1)
      const gy =
        -at(x - 1, y - 1) -
        2 * at(x, y - 1) -
        at(x + 1, y - 1) +
        at(x - 1, y + 1) +
        2 * at(x, y + 1) +
        at(x + 1, y + 1)
      const index = y * width + x
      magnitude[index] = Math.hypot(gx, gy)
      // 勾配の向きを 4 方向（0: 横, 1: 右下がり, 2: 縦, 3: 右上がり）にまとめる
      let angle = (Math.atan2(gy, gx) * 180) / Math.PI
      if (angle < 0) angle += 180
      direction[index] =
        angle < 22.5 || angle >= 157.5
          ? 0
          : angle < 67.5
            ? 1
            : angle < 112.5
              ? 2
              : 3
    }
  }
  // 非極大抑制
  const thin = new Float32Array(width * height)
  const offsets = [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
  ]
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = y * width + x
      const [dx, dy] = offsets[direction[index]]
      const m = magnitude[index]
      if (
        m >= magnitude[(y + dy) * width + x + dx] &&
        m >= magnitude[(y - dy) * width + x - dx]
      ) {
        thin[index] = m
      }
    }
  }
  // ヒステリシス: 強い点から、弱い点（low 以上）へつなげる
  const edges = new Uint8Array(width * height)
  const stack: number[] = []
  for (let i = 0; i < thin.length; i += 1) {
    if (thin[i] >= high) {
      edges[i] = 1
      stack.push(i)
    }
  }
  while (stack.length > 0) {
    const index = stack.pop() as number
    const x = index % width
    const y = (index - x) / width
    for (let j = -1; j <= 1; j += 1) {
      for (let i = -1; i <= 1; i += 1) {
        const xx = x + i
        const yy = y + j
        if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue
        const next = yy * width + xx
        if (edges[next] === 0 && thin[next] >= low) {
          edges[next] = 1
          stack.push(next)
        }
      }
    }
  }
  return edges
}

/** 線（1）を、黒地に白い線の RGBA にする。複数の線をまとめる（どれかが線なら白） */
export const toLinePixels = (
  edges: Uint8Array[],
  width: number,
  height: number,
): StudioPixels => {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < width * height; i += 1) {
    const value = edges.some((edge) => edge[i] === 1) ? 255 : 0
    data[i * 4] = value
    data[i * 4 + 1] = value
    data[i * 4 + 2] = value
    data[i * 4 + 3] = 255
  }
  return { data, width, height }
}
