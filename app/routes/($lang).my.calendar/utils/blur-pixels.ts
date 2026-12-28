/**
 * RGBA の画素をその場でぼかす（箱型の平均を縦横 3 回ずつ。ガウスぼかしに近い）。端の外は端の画素が続くものとする
 */
export function blurPixels(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
) {
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < height; y++) {
      blurLine(pixels, y * width * 4, 4, width, radius)
    }
    for (let x = 0; x < width; x++) {
      blurLine(pixels, x * 4, width * 4, height, radius)
    }
  }
}

function blurLine(
  pixels: Uint8ClampedArray,
  start: number,
  step: number,
  length: number,
  radius: number,
) {
  const line = new Uint8ClampedArray(length)
  const at = (index: number) => line[Math.min(length - 1, Math.max(0, index))]
  for (let channel = 0; channel < 4; channel++) {
    for (let i = 0; i < length; i++)
      line[i] = pixels[start + i * step + channel]
    let sum = 0
    for (let i = -radius; i <= radius; i++) sum += at(i)
    for (let i = 0; i < length; i++) {
      pixels[start + i * step + channel] = sum / (radius * 2 + 1)
      sum += at(i + radius + 1) - at(i - radius)
    }
  }
}
