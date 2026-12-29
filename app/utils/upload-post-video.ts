import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { toast } from "sonner"
import { HqVideoUploadError, uploadHqVideo } from "~/utils/upload-hq-video"
import { uploadPublicVideo } from "~/utils/upload-public-video"
import { readHqVideoPreference } from "~/utils/video-hq"

type Options = {
  durationSeconds?: number | null
  onProgress?(ratio: number): void
  /** 普通の画質に切り替えたときのお知らせ（翻訳した文） */
  messages: {
    limitFallback(reason: string): string
    failedFallback: string
  }
}

/**
 * 作品の動画を送る。「高画質で投稿」がオンで、そのまま配信できる MP4 なら元のファイルのまま R2 に送る。
 * 今日の高画質の本数を使い切った・送れない形式・途中で失敗したときは、今までどおり Stream に送る（再エンコードされる）
 */
export const uploadPostVideo = async (
  file: File,
  token: string | null | undefined,
  options: Options,
) => {
  const durationSeconds = options.durationSeconds
  if (
    token &&
    readHqVideoPreference() &&
    typeof durationSeconds === "number" &&
    durationSeconds > 0
  ) {
    try {
      return await uploadHqVideo(file, token, {
        durationSeconds,
        onProgress: options.onProgress,
      })
    } catch (error) {
      if (!(error instanceof HqVideoUploadError)) throw error
      if (error.code === "rejected") throw error
      if (error.code === "limit") {
        toast(options.messages.limitFallback(toDisplayErrorMessage(error)))
      } else if (error.code === "failed") {
        toast(options.messages.failedFallback)
      }
      options.onProgress?.(0)
    }
  }
  return uploadPublicVideo(file, token, {
    durationSeconds,
    onProgress: options.onProgress,
  })
}
