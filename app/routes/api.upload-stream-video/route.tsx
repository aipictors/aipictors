import type { ActionFunctionArgs } from "@remix-run/cloudflare"
import { toJsonResponse } from "~/lib/server/json-response.server"
import { verifyUploaderToken } from "~/lib/server/uploader-token.server"
import { requireViewer } from "~/lib/server/viewer-api-route.server"

/** 動画 1 本の上限（アプリは 32MB まで。余裕を見て 100MB） */
const MAX_VIDEO_BYTES = 100 * 1024 * 1024

type CloudflareUploadResponse = {
  success?: boolean
  errors?: Array<{ message?: string }>
  result?: {
    uid?: string
    playback?: {
      hls?: string
      dash?: string
    }
    thumbnail?: string
  }
}

function getSecretFromContextOrBuild(
  context: ActionFunctionArgs["context"],
  key: string,
): string | undefined {
  const envFromContext = (
    context as { cloudflare?: { env?: Record<string, string> } }
  ).cloudflare?.env

  if (envFromContext?.[key]) {
    return envFromContext[key]
  }

  const envFromBuild = (import.meta.env as Record<string, string | undefined>)[
    key
  ]

  return envFromBuild
}

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }

  // トークンを GraphQL で確かめる（Bearer の有無だけでは誰でも Stream に上げられた）
  // 1.8.0 までのアプリはアップロード用のトークン（viewer.token）を送るので、そちらも確かめる
  const viewer = await requireViewer(request, context)
  if (
    viewer instanceof Response &&
    !(await verifyUploaderToken(request.headers.get("authorization") ?? ""))
  ) {
    return viewer
  }

  const contentType = request.headers.get("content-type") ?? ""
  if (!contentType.startsWith("video/")) {
    return toJsonResponse({ error: "Invalid content type", data: null }, 400)
  }

  // 読む前に大きさを確かめる（Web もアプリも Content-Length を付けて送る）
  const contentLength = Number(request.headers.get("content-length") ?? "")
  if (!Number.isFinite(contentLength) || contentLength <= 0) {
    return toJsonResponse({ error: "Empty body", data: null }, 400)
  }
  if (contentLength > MAX_VIDEO_BYTES || !request.body) {
    return toJsonResponse({ error: "Payload too large", data: null }, 413)
  }

  const accountId = getSecretFromContextOrBuild(
    context,
    "CLOUDFLARE_ACCOUNT_ID",
  )
  const streamApiToken = getSecretFromContextOrBuild(
    context,
    "CLOUDFLARE_STREAM_API_TOKEN",
  )

  if (!accountId || !streamApiToken) {
    return toJsonResponse(
      {
        error:
          "CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_STREAM_API_TOKEN is not configured",
        data: null,
      },
      500,
    )
  }

  const uploadUrl = `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream`
  // 体全体をメモリに載せず、multipart の前後に挟んで流す
  const boundary = `----aipictors${crypto.randomUUID().replaceAll("-", "")}`
  const encoder = new TextEncoder()
  const head = encoder.encode(
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="upload.mp4"\r\nContent-Type: ${contentType.replace(/[\r\n"]/g, "")}\r\n\r\n`,
  )
  const tail = encoder.encode(`\r\n--${boundary}--\r\n`)
  const { readable, writable } = new FixedLengthStream(
    head.byteLength + contentLength + tail.byteLength,
  )
  const pump = (async () => {
    const writer = writable.getWriter()
    try {
      await writer.write(head)
      const reader = request.body!.getReader()
      let sent = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        sent += value.byteLength
        if (sent > contentLength) throw new Error("body exceeds content-length")
        await writer.write(value)
      }
      await writer.write(tail)
      await writer.close()
    } catch (error) {
      await writer.abort(error).catch(() => {})
    }
  })()

  const cloudflareResponse = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${streamApiToken}`,
      "Content-Type": `multipart/form-data; boundary=${boundary}`,
    },
    body: readable,
    signal: AbortSignal.timeout(120_000),
  }).catch(() => null)
  await pump
  if (!cloudflareResponse) {
    return toJsonResponse(
      { error: "Cloudflare Stream upload failed", data: null },
      502,
    )
  }

  const responseJson = (await cloudflareResponse
    .json()
    .catch(() => ({}))) as CloudflareUploadResponse
  const uid = responseJson.result?.uid

  if (!cloudflareResponse.ok || !responseJson.success || !uid) {
    const reason =
      responseJson.errors
        ?.map((error) => error.message)
        .filter(Boolean)
        .join("; ") || "Cloudflare Stream upload failed"

    return toJsonResponse(
      {
        error: reason,
        data: null,
      },
      502,
    )
  }

  const embedUrl = `https://iframe.videodelivery.net/${uid}`

  return toJsonResponse(
    {
      data: {
        uid,
        url: embedUrl,
        hlsUrl: responseJson.result?.playback?.hls ?? null,
        dashUrl: responseJson.result?.playback?.dash ?? null,
        thumbnailUrl: responseJson.result?.thumbnail ?? null,
      },
      error: null,
    },
    200,
  )
}
