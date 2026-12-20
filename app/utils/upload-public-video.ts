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

/** Worker を通して送るときの上限（Cloudflare の 1 リクエストの上限） */
export const PROXY_VIDEO_UPLOAD_MAX_BYTES = 100 * 1024 * 1024

/** ブラウザから Stream に直接送るためのアップロード先をもらう API */
const DIRECT_UPLOAD_ENDPOINT = "/api/stream-direct-upload"

type UploadedStreamVideo = {
  uid: string | null
  url: string
}

type UploadOptions = {
  /** 送った割合（0〜1） */
  onProgress?(ratio: number): void
  /** 動画の長さ（秒）。あれば Stream に直接送る（200MB まで・長さは Stream でも止まる） */
  durationSeconds?: number | null
}

const responseSchema = object({
  data: object({
    uid: optional(string()),
    url: string(),
  }),
  error: nullable(string()),
})

const directUploadSchema = object({
  data: object({
    uid: string(),
    uploadURL: string(),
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
 * 長さが分かっていれば Cloudflare Stream に直接送る。直接送れないとき（API が無い・一時的な不調）は
 * 今までどおり Worker を通して送る（100MB まで）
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
  const durationSeconds = options.durationSeconds
  if (typeof durationSeconds === "number" && durationSeconds > 0) {
    const direct = await uploadDirect(file, token, durationSeconds, options)
    if (direct !== null) {
      return direct
    }
  }
  if (file.size > PROXY_VIDEO_UPLOAD_MAX_BYTES) {
    throw new Error(
      "動画のアップロードに失敗いたしました。時間をおいてもう一度お試しください",
    )
  }
  return withRetry(options, () => sendVideo(file, token, options))
}

/** 回線が一瞬切れた・止まったときは、もう一度だけ最初から送る */
const withRetry = async <T>(
  options: UploadOptions,
  send: () => Promise<T>,
): Promise<T> => {
  try {
    return await send()
  } catch (error) {
    if (error instanceof VideoUploadError && error.isRetryable) {
      options.onProgress?.(0)
      return await send()
    }
    throw error
  }
}

/**
 * Stream に直接送る。アップロード先をもらえなかったとき（API の不調）は null を返して Worker 経由に任せる。
 * 長さ・回数の上限やログイン切れで断られたときは、その理由で止める
 */
const uploadDirect = async (
  file: Blob,
  token: string,
  durationSeconds: number,
  options: UploadOptions,
): Promise<UploadedStreamVideo | null> => {
  const requestUploadUrl = async () => {
    const response = await fetch(DIRECT_UPLOAD_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sizeBytes: file.size, durationSeconds }),
    }).catch(() => null)
    if (response === null) return null
    const json = await response.json().catch(() => null)
    if (response.status === 400 || response.status === 401 || response.status === 429) {
      const message =
        json && typeof json === "object" && typeof json.error === "string"
          ? json.error
          : "動画のアップロードに失敗いたしました"
      throw new VideoUploadError(message, false)
    }
    const result = safeParse(directUploadSchema, json)
    return response.ok && result.success ? result.output.data : null
  }

  const first = await requestUploadUrl()
  if (first === null) return null
  let target = first
  return withRetry(options, async () => {
    try {
      return await sendDirect(file, target, options)
    } catch (error) {
      // アップロード先は 1 回しか使えないので、送り直すときはもらい直す
      if (error instanceof VideoUploadError && error.isRetryable) {
        const next = await requestUploadUrl().catch(() => null)
        if (next !== null) target = next
      }
      throw error
    }
  })
}

const sendDirect = (
  file: Blob,
  target: { uid: string; uploadURL: string; url: string },
  options: UploadOptions,
): Promise<UploadedStreamVideo> => {
  const form = new FormData()
  form.append("file", file, "upload.mp4")
  return sendXhr({
    url: target.uploadURL,
    headers: {},
    body: form,
    options,
    parse: () => ({ uid: target.uid, url: target.url }),
  })
}

const sendVideo = (
  file: Blob,
  token: string,
  options: UploadOptions,
): Promise<UploadedStreamVideo> => {
  return sendXhr({
    url: config.uploader.uploadVideo,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": file.type || "video/mp4",
    },
    body: file,
    options,
    parse: (data) => {
      const result = safeParse(responseSchema, data)
      return result.success
        ? {
            uid: result.output.data.uid ?? null,
            url: result.output.data.url,
          }
        : null
    },
  })
}

const sendXhr = (props: {
  url: string
  headers: Record<string, string>
  body: Blob | FormData
  options: UploadOptions
  /** 成功したときの応答から結果を取り出す（取り出せなければ null） */
  parse(data: unknown): UploadedStreamVideo | null
}): Promise<UploadedStreamVideo> => {
  const { options } = props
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

    xhr.open("POST", props.url)
    for (const [name, value] of Object.entries(props.headers)) {
      xhr.setRequestHeader(name, value)
    }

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
          const result = props.parse(data)
          if (result !== null) {
            resolve(result)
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
    xhr.send(props.body)
  })
}
