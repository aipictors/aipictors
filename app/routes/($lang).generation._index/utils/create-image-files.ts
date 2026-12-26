import { getDownloadProxyUrl } from "~/routes/($lang).generation._index/utils/get-download-proxy-url"
import { addPngParameters } from "~/routes/($lang).generation._index/utils/png-generation-parameters"
import { parseCompletedAt } from "~/routes/($lang).generation._index/utils/to-generation-image-file-names"
import { fetchPublic } from "~/utils/fetch-public"

interface FileObject {
  name: string
  data: Uint8Array
  extension: "png" | "webp" | "jpg"
  /**
   * 生成日時（UNIX秒）。img要素のdata-completed-atから取得する
   */
  completedAt: number | null
}

function getImageExtensionFromMimeType(
  mimeType: string,
): "png" | "webp" | "jpg" {
  const lower = mimeType.toLowerCase()
  if (lower.includes("image/webp")) return "webp"
  if (lower.includes("image/jpeg") || lower.includes("image/jpg")) return "jpg"
  return "png"
}

type Props = {
  /**
   * 画像のID
   */
  imageIds: string[]
  /**
   * DOMのセレクタを作成する
   * @param id
   */
  toSelector(id: string): string
  /**
   * data属性名
   * @param id
   */
  dataName?: string
  /**
   * 保存先に画像が残っていない（404/410）ときに呼ばれる。指定すると、その画像は飛ばして残りを作る。
   * 未指定のときは従来どおりエラーにする
   * @param id
   */
  onMissing?(id: string): void
}

const MISSING_STATUSES = new Set([404, 410])

/**
 * 画像ファイルを作成する
 */
export async function createImageFiles(props: Props) {
  try {
    const files: FileObject[] = []

    for (const imageId of props.imageIds) {
      const imageElement = document.querySelector<HTMLImageElement>(
        props.toSelector(imageId),
      )

      if (imageElement === null) {
        continue
      }

      const dataName = props.dataName
        ? imageElement.dataset[props.dataName]
        : imageElement.src

      if (typeof dataName === "undefined") {
        continue
      }

      const originalRaw = imageElement.dataset.originalRaw

      const tryFetch = async (url: string, skip: boolean) => {
        return fetchPublic(
          getDownloadProxyUrl(url, {
            skipGenerativeNormalization: skip,
          }),
        )
      }

      const isFallback = imageElement.dataset.generativeFallback === "true"
      let response = await tryFetch(dataName, isFallback)

      if (!response.ok && originalRaw && originalRaw !== dataName) {
        response = await tryFetch(originalRaw, true)
      }

      if (
        !response.ok &&
        props.onMissing &&
        MISSING_STATUSES.has(response.status)
      ) {
        props.onMissing(imageId)
        continue
      }

      if (!response.ok) {
        throw new Error(
          `画像の取得に失敗しました: ${dataName}${originalRaw ? ` (fallback: ${originalRaw})` : ""}`,
        )
      }

      const blob = await response.blob()

      const contentType =
        response.headers.get("content-type") ?? blob.type ?? ""
      if (!contentType.toLowerCase().startsWith("image/")) {
        let head = ""
        try {
          head = (await blob.text()).slice(0, 120)
        } catch {
          head = ""
        }
        throw new Error(
          `画像形式ではありません: ${dataName} (content-type: ${contentType || "unknown"}) ${head}`,
        )
      }

      const extension = getImageExtensionFromMimeType(contentType)

      const arrayBuffer = await blob.arrayBuffer()

      const data = new Uint8Array(arrayBuffer)
      const parameters = imageElement.dataset.generationParameters

      files.push({
        name: `${imageId}.${extension}`,
        data:
          extension === "png" && parameters
            ? addPngParameters(data, parameters)
            : data,
        extension,
        completedAt: parseCompletedAt(imageElement.dataset.completedAt),
      })
    }

    return files
  } catch (error) {
    console.error(error)
    // captureException(error)
    if (error instanceof Error) {
      throw error
    }
    throw new Error("ファイルの圧縮に失敗しました。")
  }
}
