import {
  inspectHqVideo,
  isHqVideoBitrateAllowed,
  isHqVideoSizeAllowed,
} from "~/utils/video-hq"

const ENDPOINT = "/api/hq-video-upload"

/** 1 つの部分を送るのをあきらめるまでの時間（32MB をモバイル回線で送れる程度） */
const PART_TIMEOUT_MS = 5 * 60 * 1000

/** 高画質で送れなかった理由。limit（今日の本数を使い切った）と unsupported は普通の画質に切り替えて送る */
export class HqVideoUploadError extends Error {
  constructor(
    message: string,
    readonly code: "limit" | "unsupported" | "rejected" | "failed",
  ) {
    super(message)
  }
}

type Options = {
  durationSeconds: number
  onProgress?(ratio: number): void
}

const readJson = async (response: Response) => {
  return (await response.json().catch(() => null)) as {
    data?: Record<string, unknown> | null
    error?: string | null
    code?: string
  } | null
}

const readVideoSize = (file: Blob) =>
  new Promise<{ width: number; height: number }>((resolve) => {
    const video = document.createElement("video")
    video.preload = "metadata"
    const src = URL.createObjectURL(file)
    const done = (size: { width: number; height: number }) => {
      URL.revokeObjectURL(src)
      resolve(size)
    }
    video.onloadedmetadata = () =>
      done({ width: video.videoWidth, height: video.videoHeight })
    video.onerror = () => done({ width: 0, height: 0 })
    video.src = src
  })

/**
 * 元のファイルのまま R2 に送り、Stream に軽い版を作らせる（api.hq-video-upload）。
 * 送れない動画（H.264 以外など）や今日の本数を使い切ったときは HqVideoUploadError を投げる
 */
export const uploadHqVideo = async (
  file: File,
  token: string,
  options: Options,
): Promise<{ uid: string; url: string }> => {
  const inspection = await inspectHqVideo(file)
  if (!inspection.ok) {
    throw new HqVideoUploadError(inspection.reason, "unsupported")
  }
  if (!isHqVideoBitrateAllowed(file.size, options.durationSeconds)) {
    throw new HqVideoUploadError("bitrate", "unsupported")
  }
  const { width, height } = await readVideoSize(file)
  if (!isHqVideoSizeAllowed(width, height)) {
    throw new HqVideoUploadError("size", "unsupported")
  }

  const headers = { Authorization: `Bearer ${token}` }
  const createResponse = await fetch(`${ENDPOINT}?op=create`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      sizeBytes: file.size,
      durationSeconds: options.durationSeconds,
      width,
      height,
    }),
  }).catch(() => null)
  const created = createResponse ? await readJson(createResponse) : null
  if (createResponse?.status === 429) {
    throw new HqVideoUploadError(created?.error ?? "limit", "limit")
  }
  if (createResponse?.status === 400 || createResponse?.status === 401) {
    throw new HqVideoUploadError(
      created?.error ?? "動画のアップロードに失敗しました",
      "rejected",
    )
  }
  const key = created?.data?.key
  const uploadId = created?.data?.uploadId
  const partSize = Number(created?.data?.partSize)
  if (
    !createResponse?.ok ||
    typeof key !== "string" ||
    typeof uploadId !== "string" ||
    !(partSize > 0)
  ) {
    throw new HqVideoUploadError("create", "failed")
  }

  const abort = () =>
    fetch(`${ENDPOINT}?op=abort`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ key, uploadId }),
    }).catch(() => undefined)

  const partCount = Math.ceil(file.size / partSize)
  const parts: Array<{ partNumber: number; etag: string }> = []
  try {
    for (let partNumber = 1; partNumber <= partCount; partNumber++) {
      const chunk = file.slice(
        (partNumber - 1) * partSize,
        partNumber * partSize,
      )
      const query = new URLSearchParams({
        op: "part",
        key,
        uploadId,
        part: String(partNumber),
        total: String(file.size),
      })
      const send = () =>
        fetch(`${ENDPOINT}?${query}`, {
          method: "PUT",
          headers,
          body: chunk,
          signal: AbortSignal.timeout(PART_TIMEOUT_MS),
        })
      // 回線が一瞬切れたときは、その部分だけもう一度送る
      const response = await send()
        .catch(() => null)
        .then((first) => (first?.ok ? first : send().catch(() => null)))
      const json = response ? await readJson(response) : null
      const etag = json?.data?.etag
      if (!response?.ok || typeof etag !== "string") {
        throw new HqVideoUploadError(json?.error ?? "part", "failed")
      }
      parts.push({ partNumber, etag })
      options.onProgress?.(partNumber / partCount)
    }

    const completeResponse = await fetch(`${ENDPOINT}?op=complete`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ key, uploadId, parts }),
    }).catch(() => null)
    const completed = completeResponse ? await readJson(completeResponse) : null
    const uid = completed?.data?.uid
    const url = completed?.data?.url
    if (
      !completeResponse?.ok ||
      typeof uid !== "string" ||
      typeof url !== "string"
    ) {
      throw new HqVideoUploadError(completed?.error ?? "complete", "failed")
    }
    // url は軽い版（Stream）の URL。元のファイルは作品ページが /api/hq-video で見つける
    return { uid, url }
  } catch (error) {
    await abort()
    throw error
  }
}
