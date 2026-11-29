import { useState } from "react"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import { FILE_DROP_ZONE_ATTRIBUTE } from "~/utils/file-drop-zone"
import { getExtractInfoFromPNG } from "~/utils/get-extract-info-from-png"

/**
 * 「3Dで構図」のキャラ・背景で画像を読む（生成情報の入った PNG はブラウザで、無い画像は CPU の判定用サーバーで）
 */

/** 読める画像の種類 */
export const scene3dImageAccept = "image/png,image/jpeg,image/webp"

/**
 * 背景の絵を生成のサイズ（width × height）に切り抜き、人形の絵を重ねる（「画像から生成」の元の絵）。
 * 背景は縦横比が違えば真ん中を切り抜く（3D の画面の後ろに出している見え方と同じ object-cover）
 */
export const composeSceneImage = async (props: {
  backgroundUrl: string
  figureDataUrl: string
  width: number
  height: number
}) => {
  // 生成履歴の画像は別のドメインなので、CORS で読む（読めないとキャンバスから書き出せない）
  const loadImage = async (url: string) => {
    const image = new Image()
    image.crossOrigin = "anonymous"
    image.src = url
    await image.decode()
    return image
  }
  const [background, figure] = await Promise.all([
    loadImage(props.backgroundUrl),
    loadImage(props.figureDataUrl),
  ])
  const canvas = document.createElement("canvas")
  canvas.width = props.width
  canvas.height = props.height
  const context2d = canvas.getContext("2d")
  if (context2d === null) throw new Error("canvas")
  const scale = Math.max(
    props.width / background.width,
    props.height / background.height,
  )
  const drawWidth = background.width * scale
  const drawHeight = background.height * scale
  context2d.drawImage(
    background,
    (props.width - drawWidth) / 2,
    (props.height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  )
  context2d.drawImage(figure, 0, 0, props.width, props.height)
  return canvas.toDataURL("image/jpeg", 0.92)
}

/** 画像を長辺 size px の JPEG の data URL にする */
export const toJpegDataUrl = async (
  file: Blob,
  size: number,
  quality: number,
) => {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context2d = canvas.getContext("2d")
  if (context2d === null) throw new Error("canvas")
  context2d.fillStyle = "#fff"
  context2d.fillRect(0, 0, canvas.width, canvas.height)
  context2d.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL("image/jpeg", quality)
}

/** PNG の生成情報のプロンプト（無ければ null。サーバーに送らない） */
export const readPromptFromImage = async (
  file: Blob,
): Promise<string | null> => {
  if (file.type !== "image/png") return null
  const info = await getExtractInfoFromPNG(file as File).catch(() => null)
  return info?.params.prompt ? info.params.prompt : null
}

/**
 * 絵からタグを読む（GPU ではなく、作品の年齢区分の判定と同じ CPU のサーバー。止まっていると十数秒かかる）
 * 送るのは長辺 512px の JPEG で、読み取りにだけ使い保存しない
 */
export const readTagsFromImage = async (file: Blob): Promise<string> => {
  const image = await toJpegDataUrl(file, 512, 0.9)
  const headers = await getViewerRequestHeaders({
    includeJsonContentType: true,
  })
  const request = () =>
    fetch("/api/generation/character-tags", {
      method: "POST",
      headers,
      body: JSON.stringify({ image }),
    })
  // 読み取りのサーバーが起動し直している途中だと 1 回目が失敗することがあるので、1 回だけやり直す
  let response = await request()
  if (response.status >= 500) {
    await new Promise((resolve) => setTimeout(resolve, 2000))
    response = await request()
  }
  const json = (await response.json().catch(() => null)) as {
    data: { characters: string[]; tags: string[] } | null
  } | null
  if (!response.ok || !json?.data) throw new Error("tags")
  return [...json.data.characters, ...json.data.tags].join(", ")
}

/**
 * ドロップされた画像（ファイル、またはページから引っ張ってきた画像の URL）を取り出す
 */
export const findDroppedImage = async (
  dataTransfer: DataTransfer,
): Promise<Blob | null> => {
  const file = Array.from(dataTransfer.files).find((item) =>
    scene3dImageAccept.split(",").includes(item.type),
  )
  if (file) return file
  const url =
    dataTransfer.getData("text/uri-list").split("\n")[0]?.trim() ||
    dataTransfer.getData("text/plain").trim()
  if (!/^https?:\/\/|^data:image\//.test(url)) return null
  try {
    const response = await fetch(url, { mode: "cors" })
    if (!response.ok) return null
    const blob = await response.blob()
    return blob.type.startsWith("image/") ? blob : null
  } catch {
    return null
  }
}

/** ドラッグで引っ張ってきたものが画像（またはその URL）か */
const hasDraggedImage = (dataTransfer: DataTransfer | null) =>
  dataTransfer !== null &&
  (dataTransfer.types.includes("Files") ||
    dataTransfer.types.includes("text/uri-list"))

/** ドラッグ・ドロップした位置（画面の座標） */
export type DropPoint = { clientX: number; clientY: number }

/**
 * 画像のドラッグ＆ドロップを受け付ける（重なっている間は isDragging）。
 * onDragMove で、引っ張っている位置も受け取れる（落とす先を画面に出す）
 */
export const useImageDrop = (
  onDrop: (file: Blob | null, point: DropPoint) => void,
  options?: { onDragMove?: (point: DropPoint) => void },
) => {
  const [isDragging, setIsDragging] = useState(false)
  return {
    isDragging,
    dropProps: {
      // 画面全体の「ドロップで投稿画面へ」に取られないようにする
      [FILE_DROP_ZONE_ATTRIBUTE]: "",
      onDragOver: (event: React.DragEvent) => {
        if (!hasDraggedImage(event.dataTransfer)) return
        event.preventDefault()
        event.stopPropagation()
        event.dataTransfer.dropEffect = "copy"
        setIsDragging(true)
        options?.onDragMove?.({
          clientX: event.clientX,
          clientY: event.clientY,
        })
      },
      onDragLeave: (event: React.DragEvent) => {
        // 中の要素に移っただけのときは消さない
        if (
          event.relatedTarget instanceof Node &&
          event.currentTarget.contains(event.relatedTarget)
        ) {
          return
        }
        setIsDragging(false)
      },
      onDrop: (event: React.DragEvent) => {
        if (!hasDraggedImage(event.dataTransfer)) return
        event.preventDefault()
        event.stopPropagation()
        setIsDragging(false)
        const point = { clientX: event.clientX, clientY: event.clientY }
        void findDroppedImage(event.dataTransfer).then((file) =>
          onDrop(file, point),
        )
      },
    },
  }
}
