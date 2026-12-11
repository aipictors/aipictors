import type { ActionFunctionArgs } from "@remix-run/cloudflare"
import { verifyViewerFromGraphQL } from "~/lib/server/auth.server"
import { getServerEnvValue } from "~/lib/server/env.server"
import { toJsonResponse } from "~/lib/server/json-response.server"
import { isRateLimited } from "~/lib/server/simple-rate-limit.server"

/**
 * 画像からキャラの名前・見た目のタグを読む（生成画面の「3Dで構図」で、人形にキャラを付けるとき）
 * POST /api/generation/character-tags { image: "data:image/jpeg;base64,..." }
 *
 * 生成機（GPU）は使わず、作品の年齢区分の判定と同じ CPU のコンテナ（services/image-tagger の /tags）で読む。
 * 生成情報の入った画像・生成履歴はブラウザで読むので、ここに来るのは生成情報の無い画像だけ
 */

type TaggerBinding = { fetch: typeof fetch }

/** 送ってよい画像の大きさ（ブラウザで長辺 512px の JPEG にしてから送るので、普通は 100KB もない） */
const MAX_IMAGE_CHARS = 2 * 1024 * 1024

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }

  const authorization = request.headers.get("authorization")
  if (!authorization?.startsWith("Bearer ")) {
    return toJsonResponse({ error: "Unauthorized", data: null }, 401)
  }
  const graphqlEndpoint = getServerEnvValue(
    context,
    "VITE_GRAPHQL_ENDPOINT_REMIX",
  )
  if (!graphqlEndpoint) {
    return toJsonResponse({ error: "not configured", data: null }, 500)
  }
  const viewer = await verifyViewerFromGraphQL({
    graphqlEndpoint,
    authorization,
    wpUserId: request.headers.get("wp-user-id"),
  })
  if (!viewer) {
    return toJsonResponse({ error: "Unauthorized", data: null }, 401)
  }

  // コンテナは起動に十数秒かかるので、1 人が連打できないようにする
  if (
    await isRateLimited({
      name: "character-tags",
      id: viewer.userId,
      limit: 12,
      windowSeconds: 60,
    })
  ) {
    return toJsonResponse({ error: "Too many requests", data: null }, 429)
  }

  const body = (await request.json().catch(() => null)) as {
    image?: unknown
  } | null
  const image = body?.image
  if (
    typeof image !== "string" ||
    !image.startsWith("data:image/") ||
    image.length > MAX_IMAGE_CHARS
  ) {
    return toJsonResponse({ error: "Invalid image", data: null }, 400)
  }

  const tagger = (
    context as { cloudflare?: { env?: { IMAGE_TAGGER?: TaggerBinding } } }
  ).cloudflare?.env?.IMAGE_TAGGER
  if (!tagger) {
    return toJsonResponse({ error: "tagger unavailable", data: null }, 503)
  }

  try {
    // 止まっているコンテナは起動にモデルの読み込みで十数秒かかる
    const response = await tagger.fetch("https://image-tagger/tags", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ image }),
      signal: AbortSignal.timeout(90_000),
    })
    if (!response.ok) {
      return toJsonResponse({ error: "tagger failed", data: null }, 502)
    }
    const result = (await response.json()) as {
      characters?: string[]
      tags?: string[]
    }
    return toJsonResponse(
      {
        error: null,
        data: {
          characters: result.characters ?? [],
          tags: result.tags ?? [],
        },
      },
      200,
    )
  } catch {
    return toJsonResponse({ error: "tagger timeout", data: null }, 504)
  }
}
