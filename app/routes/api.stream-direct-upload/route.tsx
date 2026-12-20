import type { ActionFunctionArgs } from "@remix-run/cloudflare"
import { getServerEnvValue } from "~/lib/server/env.server"
import { toJsonResponse } from "~/lib/server/json-response.server"
import {
  countPendingStreamVideos,
  getDailyPendingVideoUploadLimit,
  getJstDayStartIso,
  type StreamVideoSummary,
  toDirectUploadBody,
  toStreamCreator,
  validateDirectUploadRequest,
} from "~/lib/server/stream-direct-upload.server"
import { requireViewer } from "~/lib/server/viewer-api-route.server"
import type { VideoUploadPassType } from "~/utils/video-upload-limit"

type DirectUploadResponse = {
  success?: boolean
  errors?: Array<{ message?: string }>
  result?: { uid?: string; uploadURL?: string }
}

/**
 * ブラウザから Cloudflare Stream に直接動画を送るための、1 回だけ使えるアップロード先を返す
 * （stream-direct-upload.server.ts）。アプリは今までどおり /api/upload-stream-video に送る
 */
export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }

  const viewer = await requireViewer(request, context)
  if (viewer instanceof Response) {
    return viewer
  }

  const body = (await request.json().catch(() => null)) as {
    sizeBytes?: unknown
    durationSeconds?: unknown
  } | null
  const passType = viewer.currentPassType as VideoUploadPassType
  const invalid = validateDirectUploadRequest(
    {
      sizeBytes: Number(body?.sizeBytes),
      durationSeconds: Number(body?.durationSeconds),
    },
    passType,
  )
  if (invalid !== null) {
    return toJsonResponse({ error: invalid, data: null }, 400)
  }

  const accountId = getServerEnvValue(context, "CLOUDFLARE_ACCOUNT_ID")
  const streamApiToken = getServerEnvValue(
    context,
    "CLOUDFLARE_STREAM_API_TOKEN",
  )
  if (!accountId || !streamApiToken) {
    return toJsonResponse({ error: "Not configured", data: null }, 500)
  }
  const api = `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream`
  const headers = { Authorization: `Bearer ${streamApiToken}` }

  // 今日上げて、まだ投稿していない動画の本数で止める
  const listUrl = `${api}?creator=${encodeURIComponent(toStreamCreator(viewer.userId))}&after=${encodeURIComponent(getJstDayStartIso())}&limit=100`
  const listResponse = await fetch(listUrl, {
    headers,
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null)
  if (listResponse?.ok) {
    const list = (await listResponse.json().catch(() => null)) as {
      result?: StreamVideoSummary[]
    } | null
    const pending = countPendingStreamVideos(list?.result ?? [])
    const limit = getDailyPendingVideoUploadLimit(passType)
    if (pending >= limit) {
      return toJsonResponse(
        {
          error: `本日の動画のアップロードは${limit}回までです（投稿しなかった動画も数えます）。明日またお試しください`,
          data: null,
        },
        429,
      )
    }
  }

  const response = await fetch(`${api}/direct_upload`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify(
      toDirectUploadBody({ userId: viewer.userId, passType }),
    ),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null)
  const json = (await response
    ?.json()
    .catch(() => null)) as DirectUploadResponse | null
  const uid = json?.result?.uid
  const uploadURL = json?.result?.uploadURL
  if (!response?.ok || !json?.success || !uid || !uploadURL) {
    const reason =
      json?.errors
        ?.map((error) => error.message)
        .filter(Boolean)
        .join("; ") || "Cloudflare Stream direct upload failed"
    return toJsonResponse({ error: reason, data: null }, 502)
  }

  return toJsonResponse(
    {
      data: { uid, uploadURL, url: `https://iframe.videodelivery.net/${uid}` },
      error: null,
    },
    200,
  )
}
