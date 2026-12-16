/**
 * 生成中のタスクがどの GPU サーバーにあるかを短時間覚えておく（/api/generation/progress）。
 *
 * 途中経過は 3 秒ごとに聞かれ、そのたびに全 GPU サーバー（5〜8 台）へ問い合わせていた
 * （1 日 約 17 万回 × 台数）。一度見つかったら次からはそのサーバーだけに聞き、答えが無くなったら全台に戻す。
 * 同じ拠点の isolate どうしで使い回すため Cache API にも置く（失敗しても isolate の中の分で動く）
 */

const TTL_SECONDS = 120
const MEMORY_LIMIT = 2000
const CACHE_ORIGIN = "https://progress-endpoint.aipictors.internal/"

const memory = new Map<string, { endpoint: string; expiresAt: number }>()

const getEdgeCache = (): Cache | null =>
  typeof caches === "undefined"
    ? null
    : ((caches as unknown as { default?: Cache }).default ?? null)

const cacheKey = (id: string) => `${CACHE_ORIGIN}${encodeURIComponent(id)}`

export const recallProgressEndpoint = async (
  id: string,
): Promise<string | null> => {
  const now = Date.now()
  const hit = memory.get(id)
  if (hit && hit.expiresAt > now) return hit.endpoint
  try {
    const cached = await getEdgeCache()?.match(cacheKey(id))
    if (!cached) return null
    const endpoint = (await cached.text()).trim()
    if (endpoint === "") return null
    memory.set(id, { endpoint, expiresAt: now + TTL_SECONDS * 1000 })
    return endpoint
  } catch {
    return null
  }
}

export const rememberProgressEndpoint = (
  id: string,
  endpoint: string,
  waitUntil?: (promise: Promise<unknown>) => void,
) => {
  const previous = memory.get(id)
  memory.set(id, { endpoint, expiresAt: Date.now() + TTL_SECONDS * 1000 })
  if (memory.size > MEMORY_LIMIT) {
    const oldest = memory.keys().next().value
    if (oldest !== undefined) memory.delete(oldest)
  }
  // 同じサーバーのままなら Cache API は書き直さない
  if (previous?.endpoint === endpoint) return
  const cache = getEdgeCache()
  if (!cache) return
  const put = cache
    .put(
      cacheKey(id),
      new Response(endpoint, {
        headers: { "cache-control": `max-age=${TTL_SECONDS}` },
      }),
    )
    .catch(() => {})
  if (waitUntil) waitUntil(put)
}

export const forgetProgressEndpoint = (id: string) => {
  memory.delete(id)
  const cache = getEdgeCache()
  if (cache) void cache.delete(cacheKey(id)).catch(() => {})
}
