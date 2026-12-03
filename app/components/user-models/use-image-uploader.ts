import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { useContext } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { uploadPublicImage } from "~/utils/upload-public-image"

/**
 * 画像ファイルを最大辺 maxSize の webp に縮小して base64 にする
 */
const fileToResizedDataUrl = (
  file: File,
  unreadableMessage: string,
  maxSize = 1280,
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height))
      const canvas = document.createElement("canvas")
      canvas.width = Math.round(image.width * scale)
      canvas.height = Math.round(image.height * scale)
      const context = canvas.getContext("2d")
      URL.revokeObjectURL(url)
      if (!context) {
        reject(new Error(unreadableMessage))
        return
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL("image/webp", 0.9))
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(unreadableMessage))
    }
    image.src = url
  })
}

/**
 * サムネイル・サンプル画像を既存の画像アップローダーへ送る
 */
export function useModelImageUploader() {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const { data } = useQuery(userModelViewerTokenQuery, {
    skip: !authContext.isLoggedIn,
    fetchPolicy: "cache-first",
  })

  /** maxSize: 縮める最大辺（LoRA の学習の画像は大きめに送る） */
  const upload = async (file: File, maxSize?: number): Promise<string> => {
    if (!file.type.startsWith("image/")) {
      throw new Error(t`画像ファイルを選択してください`)
    }
    const dataUrl = await fileToResizedDataUrl(
      file,
      t`画像を読み込めませんでした`,
      maxSize,
    )
    return uploadPublicImage(dataUrl, data?.viewer?.token)
  }

  return { upload, isReady: Boolean(data?.viewer?.token) }
}

const userModelViewerTokenQuery = graphql(
  `query UserModelViewerToken {
    viewer {
      id
      token
    }
  }`,
)
