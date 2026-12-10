/**
 * 1 円あたりの各通貨の為替レート（料金の目安用）。
 *
 * 取得元は ExchangeRate-API の無料・鍵なしの公開 API（https://open.er-api.com/v6/latest/JPY）。
 * 1 日 1 回更新で、利用条件はキャッシュ可・帰属表示（"Rates By Exchange Rate API" のリンク）が必要
 * （https://www.exchangerate-api.com/docs/free、表示はプランのよくある質問の下）。
 * 呼びすぎると 429 になるので、Cloudflare のキャッシュ（Worker は東京で動くので実質 1 か所）に 1 日置き、
 * isolate の中でも覚えておく。取れないときは null（呼び出し側が予備のレート表を使う）
 */

const RATES_URL = "https://open.er-api.com/v6/latest/JPY"

/** Cache API のキー（外には出ない、キャッシュの見分け用の URL） */
const CACHE_KEY = "https://www.aipictors.com/__internal/jpy-rates-v1"

const CACHE_SECONDS = 60 * 60 * 24

/** 取得に失敗したときに、次に取りに行くまで待つ時間 */
const RETRY_AFTER_MS = 10 * 60 * 1000

type Rates = Record<string, number>

let memory: { rates: Rates | null; expiresAt: number } | null = null

/** API の応答から、数値のレートだけを取り出す（形が違えば null） */
export const parseJpyRates = (body: unknown): Rates | null => {
  if (typeof body !== "object" || body === null) return null
  const { result, base_code, rates } = body as {
    result?: unknown
    base_code?: unknown
    rates?: unknown
  }
  if (result !== "success" || base_code !== "JPY") return null
  if (typeof rates !== "object" || rates === null) return null
  const parsed: Rates = {}
  for (const [code, value] of Object.entries(rates)) {
    if (
      /^[A-Z]{3}$/.test(code) &&
      typeof value === "number" &&
      Number.isFinite(value) &&
      value > 0
    ) {
      parsed[code] = value
    }
  }
  return Object.keys(parsed).length > 0 ? parsed : null
}

const getEdgeCache = (): Cache | null =>
  typeof caches === "undefined"
    ? null
    : ((caches as unknown as { default?: Cache }).default ?? null)

export const getJpyRates = async (
  waitUntil?: (promise: Promise<unknown>) => void,
): Promise<Rates | null> => {
  const now = Date.now()
  if (memory !== null && memory.expiresAt > now) return memory.rates

  const cache = getEdgeCache()
  try {
    const cached = await cache?.match(CACHE_KEY)
    if (cached) {
      const rates = parseJpyRates(await cached.json())
      if (rates !== null) {
        memory = { rates, expiresAt: now + 60 * 60 * 1000 }
        return rates
      }
    }
  } catch {}

  try {
    const response = await fetch(RATES_URL, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(3000),
    })
    if (!response.ok) throw new Error(`rates ${response.status}`)
    const body = await response.json()
    const rates = parseJpyRates(body)
    if (rates === null) throw new Error("rates: unexpected body")
    memory = { rates, expiresAt: now + 60 * 60 * 1000 }
    const put = cache?.put(
      CACHE_KEY,
      new Response(JSON.stringify(body), {
        headers: {
          "content-type": "application/json",
          "cache-control": `public, max-age=${CACHE_SECONDS}`,
        },
      }),
    )
    if (put) {
      const safe = put.catch(() => {})
      if (waitUntil) waitUntil(safe)
      else await safe
    }
    return rates
  } catch {
    memory = { rates: null, expiresAt: now + RETRY_AFTER_MS }
    return null
  }
}
