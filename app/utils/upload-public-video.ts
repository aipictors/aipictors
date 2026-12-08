import { nullable, object, optional, safeParse, string } from "valibot"
import { config } from "~/config"

/**
 * 送信が進まなくなってからあきらめるまでの時間。
 * 以前は全体で 120 秒だったが、モバイル回線で 30MB 近い動画だと送り切る前に切れていた。
 * 「進んでいる間は待つ・止まったら切る」にする
 */
export const VIDEO_UPLOAD_STALL_TIMEOUT_MS = 45_000

/** 送り終えてから Cloudflare Stream に渡し終えるまで待つ時間 */
const VIDEO_UPLOAD_RESPONSE_TIMEOUT_MS = 120_000

type UploadedStreamVideo = {
  uid: string | null
  url: string
}

type UploadOptions = {
  /** 送った割合（0〜1） */
  onProgress?(ratio: number): void
}

const responseSchema = object({
  data: object({
    uid: optional(string()),
    url: string(),
  }),
  error: nullable(string()),
})

class VideoUploadError extends Error {
  constructor(
    message: string,
    readonly isRetryable: boolean,
  ) {
    super(message)
  }
}

/**
 * 動画アップロード（送った量で進み具合を返す。止まったら 1 回だけ送り直す）
 * @param file 動画のファイル
 * @param token 認証トークン
 * @returns アップロードした動画URL
 */
export const uploadPublicVideo = async (
  file: Blob,
  token: string | undefined | null,
  options: UploadOptions = {},
): Promise<UploadedStreamVideo> => {
  if (token === null || token === undefined) {
    throw new Error(
      "ログイン情報が正しく取得できていません、画面更新もしくはログインしなおしてください",
    )
  }
  try {
    return await sendVideo(file, token, options)
  } catch (error) {
    if (error instanceof VideoUploadError && error.isRetryable) {
      // 回線が一瞬切れた・止まったときは、もう一度だけ最初から送る
      options.onProgress?.(0)
      return await sendVideo(file, token, options)
    }
    throw error
  }
}

const sendVideo = (
  file: Blob,
  token: string,
  options: UploadOptions,
): Promise<UploadedStreamVideo> => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    let stallTimer: ReturnType<typeof setTimeout> | null = null
    let isSettled = false

    const settle = (fn: () => void) => {
      if (isSettled) return
      isSettled = true
      if (stallTimer !== null) clearTimeout(stallTimer)
      fn()
    }

    // 進み具合が届くたびに数え直す。届かなくなったら止まったとみなす
    const watch = (ms: number) => {
      if (stallTimer !== null) clearTimeout(stallTimer)
      stallTimer = setTimeout(() => {
        xhr.abort()
        settle(() =>
          reject(
            new VideoUploadError(
              "動画の送信が途中で止まりました。通信環境を確認して、もう一度お試しください",
              true,
            ),
          ),
        )
      }, ms)
    }

    xhr.open("POST", config.uploader.uploadVideo)
    xhr.setRequestHeader("Authorization", `Bearer ${token}`)
    xhr.setRequestHeader("Content-Type", file.type || "video/mp4")

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        options.onProgress?.(Math.min(1, event.loaded / event.total))
      }
      watch(VIDEO_UPLOAD_STALL_TIMEOUT_MS)
    }
    xhr.upload.onload = () => {
      options.onProgress?.(1)
      // 送り終えたあとは、Stream に渡し終えるまで待つ
      watch(VIDEO_UPLOAD_RESPONSE_TIMEOUT_MS)
    }

    xhr.onload = () => {
      settle(() => {
        const data = (() => {
          try {
            return xhr.responseText ? JSON.parse(xhr.responseText) : null
          } catch {
            return null
          }
        })()
        if (xhr.status >= 200 && xhr.status < 300) {
          const result = safeParse(responseSchema, data)
          if (result.success) {
            resolve({
              uid: result.output.data.uid ?? null,
              url: result.output.data.url,
            })
            return
          }
          reject(new VideoUploadError("動画のアップロードに失敗いたしました", false))
          return
        }
        const message =
          data && typeof data === "object" && typeof data.error === "string"
            ? data.error
            : "動画のアップロードに失敗いたしました"
        // サーバーの一時的な不調（5xx）だけ送り直す
        reject(new VideoUploadError(message, xhr.status >= 500))
      })
    }
    xhr.onerror = () => {
      settle(() =>
        reject(
          new VideoUploadError(
            "動画のアップロードに失敗しました。通信環境を確認して、もう一度お試しください",
            true,
          ),
        ),
      )
    }

    watch(VIDEO_UPLOAD_STALL_TIMEOUT_MS)
    xhr.send(file)
  })
}
