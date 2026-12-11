/**
 * Workers の Cache API を使った簡単な回数制限（レート制限のバインディングが無いルート用）。
 * データセンターごとの数え方で厳密ではないが、同じ相手が短時間に連打するのは止められる。
 * Cache API が使えない環境（テストなど）では止めない
 */
export const isRateLimited = async (props: {
  name: string
  id: string
  limit: number
  windowSeconds: number
}): Promise<boolean> => {
  const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default
  if (!cache) return false
  try {
    const bucket = Math.floor(Date.now() / 1000 / props.windowSeconds)
    const key = new Request(
      `https://rate-limit.internal/${props.name}/${encodeURIComponent(props.id)}/${bucket}`,
    )
    const hit = await cache.match(key)
    const count = hit ? Number(await hit.text()) || 0 : 0
    if (count >= props.limit) return true
    await cache.put(
      key,
      new Response(String(count + 1), {
        headers: { "cache-control": `max-age=${props.windowSeconds}` },
      }),
    )
    return false
  } catch {
    return false
  }
}

export const getClientIp = (request: Request): string =>
  request.headers.get("cf-connecting-ip") ?? "unknown"
