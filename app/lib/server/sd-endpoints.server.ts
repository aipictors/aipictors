import { getServerEnvValue } from "~/lib/server/env.server"

/**
 * 画像生成の GPU サーバー（RunPod の reForge）
 * 環境変数 SD_PROGRESS_ENDPOINTS（カンマ区切り）があればそちらを使う
 */
const DEFAULT_ENDPOINTS = [
  "https://8qohsj3lbw0fj4-8000.proxy.runpod.net",
  "https://7w8xshi0txmagl-8000.proxy.runpod.net",
]

export function getSdEndpoints(context: unknown): string[] {
  return (
    getServerEnvValue(context, "SD_PROGRESS_ENDPOINTS")
      ?.split(",")
      .map((value) => value.trim().replace(/\/+$/, ""))
      .filter(Boolean) ?? DEFAULT_ENDPOINTS
  ).slice(0, 8)
}

// cron-gpu-night が KV に書く。夜だけ動く GPU・とても混んでいるときの 4 台目と、無料用・有料用の GPU を安いものに置き換えたときの行き先
const NIGHT_ENDPOINT_KEY = "gpu:night-endpoint"
const FREE_ENDPOINT_KEY = "gpu:free-endpoint"
const PAID_ENDPOINT_KEY = "gpu:paid-endpoint"
const FOURTH_ENDPOINT_KEY = "gpu:fourth-endpoint"
const FIFTH_ENDPOINT_KEY = "gpu:fifth-endpoint"
// 台数の自動調整の 6 台目から先（JSON の URL の配列）
const EXTRA_ENDPOINTS_KEY = "gpu:extra-endpoints"
const EXTRA_ENDPOINT_CACHE_MS = 60_000

type ExtraEndpoints = {
  night: string | null
  free: string | null
  paid?: string | null
  /** とても混んでいるときだけ動く 4 台目（生成ワーカーの instance 2） */
  fourth?: string | null
  /** 4 台目でも足りないときだけ動く 5 台目（生成ワーカーの instance 7） */
  fifth?: string | null
  /** 台数の自動調整で足した 6 台目から先 */
  extra?: string[]
}

let extraEndpointCache: (ExtraEndpoints & { at: number }) | null = null

/**
 * 常設の一覧に KV の行き先を反映する。
 * 無料用の GPU の置き換え先は先頭（無料用の 1 台、生成ワーカーの instance 0）と、
 * 有料用の置き換え先は 2 番目（有料用の 1 台、instance 3）と入れ替える。
 * 置き換えたあと元の GPU は止めるので、足すと止まった 1 台を数えて「一部停止中」になっていた
 */
export function mergeSdEndpoints(
  endpoints: string[],
  extra: ExtraEndpoints,
): string[] {
  const merged = [...endpoints]
  const replaceAt = (index: number, url: string | null | undefined) => {
    if (url == null || merged.includes(url)) return
    if (merged.length > index) {
      merged[index] = url
    } else {
      merged.push(url)
    }
  }
  replaceAt(0, extra.free)
  replaceAt(1, extra.paid)
  for (const url of [
    extra.night,
    extra.fourth,
    extra.fifth,
    ...(extra.extra ?? []),
  ]) {
    if (url != null && !merged.includes(url)) {
      merged.push(url)
    }
  }
  return merged
}

/** KV の JSON（URL の配列）を読む。RunPod の URL だけ通し、壊れていれば空 */
export function parseExtraEndpoints(value: string | null): string[] {
  if (value === null) return []
  try {
    const parsed: unknown = JSON.parse(value)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (url): url is string =>
          typeof url === "string" &&
          /^https:\/\/[a-z0-9]+-8000\.proxy\.runpod\.net\/?$/.test(url),
      )
      .map((url) => url.replace(/\/+$/, ""))
      .slice(0, 24)
  } catch {
    return []
  }
}

type KvLike = { get(key: string): Promise<string | null> }

/**
 * 一時的に動いている GPU を含めた一覧。読めなければ常設の分だけ返す
 */
export async function getActiveSdEndpoints(
  context: unknown,
): Promise<string[]> {
  const endpoints = getSdEndpoints(context)
  try {
    if (
      extraEndpointCache === null ||
      Date.now() - extraEndpointCache.at > EXTRA_ENDPOINT_CACHE_MS
    ) {
      const kv = (context as { cloudflare?: { env?: { PAGE_CACHE?: KvLike } } })
        ?.cloudflare?.env?.PAGE_CACHE
      const [night, free, paid, fourth, fifth, extraJson] = await Promise.all(
        [
          NIGHT_ENDPOINT_KEY,
          FREE_ENDPOINT_KEY,
          PAID_ENDPOINT_KEY,
          FOURTH_ENDPOINT_KEY,
          FIFTH_ENDPOINT_KEY,
          EXTRA_ENDPOINTS_KEY,
        ].map(async (key) => {
          const url = (await kv?.get(key)) ?? null
          return url === null ? null : url.trim().replace(/\/+$/, "") || null
        }),
      )
      extraEndpointCache = {
        night,
        free,
        paid,
        fourth,
        fifth,
        extra: parseExtraEndpoints(extraJson),
        at: Date.now(),
      }
    }
  } catch {
    return endpoints
  }
  return mergeSdEndpoints(endpoints, extraEndpointCache)
}
