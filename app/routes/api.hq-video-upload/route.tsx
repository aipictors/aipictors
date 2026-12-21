import type { ActionFunctionArgs } from "@remix-run/cloudflare"
import { getServerEnvValue } from "~/lib/server/env.server"
import {
  getHqVideoLimitMessage,
  HQ_VIDEO_PART_SIZE,
  isOwnHqVideoKey,
  isValidHqVideoPart,
  startsWithFtyp,
  toHqVideoDayPrefix,
  toHqVideoIndexKey,
  toHqVideoInfo,
  toHqVideoKey,
  toHqVideoUrl,
  toStreamCopyBody,
  validateHqVideoRequest,
} from "~/lib/server/hq-video-upload.server"
import { toJsonResponse } from "~/lib/server/json-response.server"
import { requireViewer } from "~/lib/server/viewer-api-route.server"
import { MAX_VIDEO_FILE_SIZE_BYTES } from "~/utils/file-size"
import { getHqVideoDailyLimit } from "~/utils/video-hq"
import type { VideoUploadPassType } from "~/utils/video-upload-limit"

type UploadedPart = { partNumber: number; etag: string }

type MultipartUpload = {
  uploadPart(partNumber: number, value: ArrayBuffer): Promise<UploadedPart>
  complete(parts: UploadedPart[]): Promise<{
    size: number
    customMetadata?: Record<string, string>
  }>
  abort(): Promise<void>
}

type FilesBucket = {
  list(options: { prefix: string; limit?: number }): Promise<{
    objects: Array<{ key: string }>
  }>
  createMultipartUpload(
    key: string,
    options?: {
      httpMetadata?: { contentType?: string; cacheControl?: string }
      customMetadata?: Record<string, string>
    },
  ): Promise<{ key: string; uploadId: string }>
  resumeMultipartUpload(key: string, uploadId: string): MultipartUpload
  head(key: string): Promise<{
    size: number
    customMetadata?: Record<string, string>
  } | null>
  put(
    key: string,
    value: string,
    options?: { httpMetadata?: { contentType?: string } },
  ): Promise<unknown>
  delete(key: string): Promise<void>
}

const getFilesBucket = (context: unknown): FilesBucket | null => {
  const env = (context as { cloudflare?: { env?: Record<string, unknown> } })
    ?.cloudflare?.env
  const bucket = env?.FILES_BUCKET as FilesBucket | undefined
  return bucket && typeof bucket.createMultipartUpload === "function"
    ? bucket
    : null
}

const randomId = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
}

/**
 * 高画質の動画投稿（元のファイルのまま R2 に置き、Stream に軽い版を作らせる。hq-video-upload.server.ts）
 * - POST ?op=create   { sizeBytes, durationSeconds, width, height } → { key, uploadId, partSize }（1 日の本数を超えたら 429）
 * - PUT  ?op=part&key&uploadId&part=N&total=バイト数（本文がその部分）→ { etag }
 * - POST ?op=complete { key, uploadId, parts } → { uid, url }（url は軽い版の Stream の URL。作品の url にする）
 * - POST ?op=abort    { key, uploadId }
 */
export async function action({ request, context }: ActionFunctionArgs) {
  const url = new URL(request.url)
  const op = url.searchParams.get("op")

  const viewer = await requireViewer(request, context)
  if (viewer instanceof Response) return viewer

  const bucket = getFilesBucket(context)
  if (bucket === null) {
    return toJsonResponse({ error: "Not configured", data: null }, 503)
  }
  const passType = viewer.currentPassType as VideoUploadPassType

  if (op === "create" && request.method === "POST") {
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null
    const hqRequest = {
      sizeBytes: Number(body?.sizeBytes),
      durationSeconds: Number(body?.durationSeconds),
      width: Number(body?.width),
      height: Number(body?.height),
    }
    const invalid = validateHqVideoRequest(hqRequest, passType)
    if (invalid !== null) {
      return toJsonResponse({ error: invalid, data: null }, 400)
    }
    const limit = getHqVideoDailyLimit(passType)
    const today = await bucket.list({
      prefix: toHqVideoDayPrefix(viewer.userId),
      limit: 100,
    })
    if (today.objects.length >= limit) {
      return toJsonResponse(
        { error: getHqVideoLimitMessage(passType), code: "limit", data: null },
        429,
      )
    }
    const key = toHqVideoKey({ userId: viewer.userId, id: randomId() })
    const upload = await bucket.createMultipartUpload(key, {
      httpMetadata: {
        contentType: "video/mp4",
        cacheControl: "public, max-age=31536000, immutable",
      },
      // 送り終えたときに head で読む（幅・高さ・長さを高画質の情報に書く）
      customMetadata: {
        userId: viewer.userId,
        width: String(hqRequest.width),
        height: String(hqRequest.height),
        sizeBytes: String(hqRequest.sizeBytes),
        durationSeconds: String(hqRequest.durationSeconds),
      },
    })
    return toJsonResponse(
      {
        data: {
          key: upload.key,
          uploadId: upload.uploadId,
          partSize: HQ_VIDEO_PART_SIZE,
        },
        error: null,
      },
      200,
    )
  }

  if (op === "part" && request.method === "PUT") {
    const key = url.searchParams.get("key") ?? ""
    const uploadId = url.searchParams.get("uploadId") ?? ""
    const partNumber = Number(url.searchParams.get("part"))
    const totalBytes = Number(url.searchParams.get("total"))
    if (
      !isOwnHqVideoKey(key, viewer.userId) ||
      uploadId === "" ||
      !(totalBytes > 0 && totalBytes <= MAX_VIDEO_FILE_SIZE_BYTES)
    ) {
      return toJsonResponse({ error: "Bad request", data: null }, 400)
    }
    const value = await request.arrayBuffer()
    if (
      !isValidHqVideoPart({
        partNumber,
        partBytes: value.byteLength,
        totalBytes,
      })
    ) {
      return toJsonResponse({ error: "Bad part", data: null }, 400)
    }
    if (partNumber === 1 && !startsWithFtyp(new Uint8Array(value, 0, 8))) {
      return toJsonResponse(
        { error: "MP4の動画ではありません", data: null },
        400,
      )
    }
    const part = await bucket
      .resumeMultipartUpload(key, uploadId)
      .uploadPart(partNumber, value)
    return toJsonResponse({ data: { etag: part.etag }, error: null }, 200)
  }

  if ((op === "complete" || op === "abort") && request.method === "POST") {
    const body = (await request.json().catch(() => null)) as {
      key?: unknown
      uploadId?: unknown
      parts?: unknown
    } | null
    const key = typeof body?.key === "string" ? body.key : ""
    const uploadId = typeof body?.uploadId === "string" ? body.uploadId : ""
    if (!isOwnHqVideoKey(key, viewer.userId) || uploadId === "") {
      return toJsonResponse({ error: "Bad request", data: null }, 400)
    }
    const upload = bucket.resumeMultipartUpload(key, uploadId)
    if (op === "abort") {
      await upload.abort().catch(() => undefined)
      return toJsonResponse({ data: { ok: true }, error: null }, 200)
    }
    const parts = Array.isArray(body?.parts)
      ? (body.parts as Array<{ partNumber?: unknown; etag?: unknown }>)
          .map((part) => ({
            partNumber: Number(part.partNumber),
            etag: String(part.etag ?? ""),
          }))
          .filter((part) => part.partNumber > 0 && part.etag !== "")
          .sort((a, b) => a.partNumber - b.partNumber)
      : []
    if (parts.length === 0) {
      return toJsonResponse({ error: "Bad request", data: null }, 400)
    }
    const object = await upload.complete(parts)
    if (object.size > MAX_VIDEO_FILE_SIZE_BYTES) {
      await bucket.delete(key)
      return toJsonResponse(
        { error: "動画のサイズが大きすぎます", data: null },
        400,
      )
    }
    // Stream に元のファイルから軽い版を作らせる
    const accountId = getServerEnvValue(context, "CLOUDFLARE_ACCOUNT_ID")
    const streamApiToken = getServerEnvValue(
      context,
      "CLOUDFLARE_STREAM_API_TOKEN",
    )
    const copyResponse =
      accountId && streamApiToken
        ? await fetch(
            `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream/copy`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${streamApiToken}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify(
                toStreamCopyBody({
                  url: toHqVideoUrl(key),
                  userId: viewer.userId,
                  passType,
                }),
              ),
              signal: AbortSignal.timeout(20_000),
            },
          ).catch(() => null)
        : null
    const copied = (await copyResponse?.json().catch(() => null)) as {
      success?: boolean
      result?: { uid?: string }
    } | null
    const uid = copied?.result?.uid
    if (!copyResponse?.ok || !copied?.success || !uid) {
      // 数に入らないように消す（ブラウザは今までどおり Stream に送り直す）
      await bucket.delete(key).catch(() => undefined)
      return toJsonResponse({ error: "Stream copy failed", data: null }, 502)
    }
    // complete が返すオブジェクトには customMetadata が付かないので読み直す
    const stored = await bucket.head(key).catch(() => null)
    const meta = stored?.customMetadata ?? object.customMetadata ?? {}
    const info = toHqVideoInfo({
      key,
      width: Number(meta.width),
      height: Number(meta.height),
      sizeBytes: object.size,
      durationSeconds: Number(meta.durationSeconds),
    })
    await bucket.put(toHqVideoIndexKey(uid), JSON.stringify(info), {
      httpMetadata: { contentType: "application/json" },
    })
    return toJsonResponse(
      {
        data: { uid, url: `https://iframe.videodelivery.net/${uid}` },
        error: null,
      },
      200,
    )
  }

  return toJsonResponse({ error: "Not found", data: null }, 404)
}
