/**
 * 添付した画像を生成に使える大きさの data URL にする（長い辺を 1024px まで。線画・ラフは線がにじまないよう PNG）
 */
export const readChatSourceImage = async (
  file: File,
  kind: "lineart" | "sketch" | "image",
): Promise<{ dataUrl: string; aspectRatio: number }> => {
  if (!file.type.startsWith("image/")) throw new Error("not an image")
  if (file.size > 20 * 1024 * 1024) throw new Error("too large")
  const url = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error("failed to load image"))
      element.src = url
    })
    const long = Math.max(image.naturalWidth, image.naturalHeight)
    const scale = long > 1024 ? 1024 / long : 1
    const width = Math.max(1, Math.round(image.naturalWidth * scale))
    const height = Math.max(1, Math.round(image.naturalHeight * scale))
    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext("2d")
    if (context === null) throw new Error("canvas unavailable")
    // 透明な線画は白の上に置く（透明のままだと線が黒い背景に溶ける）
    context.fillStyle = "#ffffff"
    context.fillRect(0, 0, width, height)
    context.drawImage(image, 0, 0, width, height)
    const dataUrl =
      kind === "image"
        ? canvas.toDataURL("image/jpeg", 0.92)
        : canvas.toDataURL("image/png")
    return { dataUrl, aspectRatio: width / height }
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** 生成サーバーに送る画像の形か（data URL の画像） */
export const isImageDataUrl = (value: string) =>
  /^data:image\/(png|jpe?g|webp);base64,/.test(value)
