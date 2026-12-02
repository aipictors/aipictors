/**
 * 奥行き画像（白いほど近い・黒は何も無い）の、前後が大きく離れた境目を直す。
 * 体どうし・体と物が重なっていると、重なった部分の奥行きがなだらかにつながり、腕が溶けたり体が融合する
 * - gap: 境目の奥側を細く黒くして、手前と奥を別の物として分ける
 * - blur: 境目のまわりをぼかして、重なった部分の奥行きの強さを弱める
 */
export type DepthOverlapMode = "gap" | "blur"

/** 前後の差とみなす明るさの差（0〜255） */
const jumpThreshold = 28
/** 背景（何も無い）とみなす明るさ */
const backgroundLevel = 6

/** 1 辺 radius の範囲に広げる（横→縦の 2 回） */
const dilate = (
  mask: Uint8Array,
  width: number,
  height: number,
  radius: number,
) => {
  const tmp = new Uint8Array(mask.length)
  for (let y = 0; y < height; y++) {
    let last = -1e9
    for (let x = 0; x < width; x++) {
      if (mask[y * width + x]) last = x
      if (x - last <= radius) tmp[y * width + x] = 1
    }
    last = 1e9
    for (let x = width - 1; x >= 0; x--) {
      if (mask[y * width + x]) last = x
      if (last - x <= radius) tmp[y * width + x] = 1
    }
  }
  const out = new Uint8Array(mask.length)
  for (let x = 0; x < width; x++) {
    let last = -1e9
    for (let y = 0; y < height; y++) {
      if (tmp[y * width + x]) last = y
      if (y - last <= radius) out[y * width + x] = 1
    }
    last = 1e9
    for (let y = height - 1; y >= 0; y--) {
      if (tmp[y * width + x]) last = y
      if (last - y <= radius) out[y * width + x] = 1
    }
  }
  return out
}

/** 箱ぼかし（横→縦、端は端の値を使う） */
const boxBlur = (
  values: Float32Array,
  width: number,
  height: number,
  radius: number,
) => {
  const tmp = new Float32Array(values.length)
  const size = radius * 2 + 1
  for (let y = 0; y < height; y++) {
    const row = y * width
    let sum = 0
    for (let x = -radius; x <= radius; x++) {
      sum += values[row + Math.min(width - 1, Math.max(0, x))]
    }
    for (let x = 0; x < width; x++) {
      tmp[row + x] = sum / size
      sum +=
        values[row + Math.min(width - 1, x + radius + 1)] -
        values[row + Math.max(0, x - radius)]
    }
  }
  const out = new Float32Array(values.length)
  for (let x = 0; x < width; x++) {
    let sum = 0
    for (let y = -radius; y <= radius; y++) {
      sum += tmp[Math.min(height - 1, Math.max(0, y)) * width + x]
    }
    for (let y = 0; y < height; y++) {
      out[y * width + x] = sum / size
      sum +=
        tmp[Math.min(height - 1, y + radius + 1) * width + x] -
        tmp[Math.max(0, y - radius) * width + x]
    }
  }
  return out
}

/**
 * RGBA の画素（R=G=B の奥行き）を直す（その場で書き換える）
 * @returns 境目の画素の数
 */
export const softenDepthPixels = (
  data: Uint8ClampedArray,
  width: number,
  height: number,
  mode: DepthOverlapMode,
): number => {
  const unit = Math.min(width, height) / 512
  // 奥側の画素（近い隣より jumpThreshold 以上暗い）を境目にする。背景との境目は対象外
  const edge = new Uint8Array(width * height)
  let count = 0
  const at = (index: number) => data[index * 4]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      const v = at(i)
      if (v <= backgroundLevel) continue
      const right = x + 1 < width ? at(i + 1) : v
      const left = x > 0 ? at(i - 1) : v
      const down = y + 1 < height ? at(i + width) : v
      const up = y > 0 ? at(i - width) : v
      if (
        right - v > jumpThreshold ||
        left - v > jumpThreshold ||
        down - v > jumpThreshold ||
        up - v > jumpThreshold
      ) {
        edge[i] = 1
        count++
      }
    }
  }
  if (count === 0) return 0
  if (mode === "gap") {
    const zone = dilate(
      edge,
      width,
      height,
      Math.max(1, Math.round(2.5 * unit)),
    )
    for (let i = 0; i < zone.length; i++) {
      if (!zone[i]) continue
      data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = 0
    }
    return count
  }
  const zone = dilate(edge, width, height, Math.max(2, Math.round(10 * unit)))
  const plane = new Float32Array(width * height)
  for (let i = 0; i < plane.length; i++) plane[i] = at(i)
  const blurred = boxBlur(
    plane,
    width,
    height,
    Math.max(2, Math.round(8 * unit)),
  )
  for (let i = 0; i < zone.length; i++) {
    if (!zone[i]) continue
    const v = Math.round(blurred[i])
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v
  }
  return count
}
