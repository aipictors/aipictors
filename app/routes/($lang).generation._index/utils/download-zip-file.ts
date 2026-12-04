import { revokeObjectUrlLater } from "~/routes/($lang).generation._index/utils/download-image-file"
import { formatDate } from "~/utils/format-date"

interface FileObject {
  name: string
  data: Uint8Array
}

type Props = {
  name: string
  files: FileObject[]
}

/**
 * 画像を圧縮してダウンロードする
 * @param files ファイルの名とデータの配列
 */
export const downloadZipFile = async (props: Props): Promise<void> => {
  try {
    if (props.files.length <= 0) {
      throw new Error("No valid images found to download.")
    }

    // ダウンロードするときに読み込む
    const { zipSync } = await import("fflate")

    const data = zipSync(
      Object.fromEntries(props.files.map((file) => [file.name, file.data])),
      {},
    )

    // Ensure the result is a standard Uint8Array (ArrayBuffer-backed) for BlobPart typing.
    const safeData = new Uint8Array(data)

    const zipBlob = new Blob([safeData], { type: "application/zip" })

    const linkNode = document.createElement("a")

    linkNode.href = URL.createObjectURL(zipBlob)

    const now = new Date()

    const formattedDate = formatDate(now, "yyyyMMddHHmmss")

    linkNode.download = `${props.name}_${formattedDate}.zip`

    document.body.appendChild(linkNode)

    linkNode.click()

    document.body.removeChild(linkNode)

    revokeObjectUrlLater(linkNode.href)
  } catch (error) {
    console.error(error)
    // captureException(error)
    throw new Error("Zipファイルのダウンロードに失敗しました。")
  }
}
