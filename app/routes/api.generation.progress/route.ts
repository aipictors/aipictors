import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import {
  forgetProgressEndpoint,
  recallProgressEndpoint,
  rememberProgressEndpoint,
} from "~/lib/server/progress-endpoint-memory.server"
import { getActiveSdEndpoints } from "~/lib/server/sd-endpoints.server"
import { fetchUntilFound } from "./fetch-until-found"
import { type SdProgress, toProgressData, WAITING } from "./progress-data"

/**
 * 生成中のタスクの途中経過（進み具合・プレビュー画像）
 * GET /api/generation/progress?id=<nanoid>&preview=<前回の id_live_preview>
 *
 * 生成ワーカーは SD に force_task_id = タスクの nanoid を渡しているので、
 * 各 GPU サーバーの /internal/progress にその ID を聞き、持っているサーバーの結果を返す。
 * nanoid は推測できない値なので、知っている人（依頼した本人）だけが見られる。
 * 見つかったサーバーは覚えておき、次からはそこだけに聞く（progress-endpoint-memory.server.ts）
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  })

/** 全台に聞くときの待ち時間。止まっている・遅いサーバーを最後まで待つと答え全体が遅れる */
const FAN_OUT_TIMEOUT_MS = 2500

const fetchProgress = async (
  endpoint: string,
  id: string,
  previewId: number,
  timeoutMs = 4000,
): Promise<SdProgress | null> => {
  try {
    const response = await fetch(`${endpoint}/internal/progress`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id_task: id,
        id_live_preview: previewId,
        live_preview: true,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!response.ok) return null
    return (await response.json()) as SdProgress
  } catch {
    return null
  }
}

export async function loader({ request, context }: LoaderFunctionArgs) {
  const url = new URL(request.url)
  const id = url.searchParams.get("id") ?? ""
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(id)) {
    return json({ error: "invalid id", data: null }, 400)
  }
  const parsedPreviewId = Number.parseInt(
    url.searchParams.get("preview") ?? "-1",
    10,
  )
  const previewId = Number.isFinite(parsedPreviewId) ? parsedPreviewId : -1
  const cloudflare = (
    context as {
      cloudflare?: {
        ctx?: { waitUntil?: (promise: Promise<unknown>) => void }
      }
    }
  ).cloudflare
  const waitUntil = cloudflare?.ctx?.waitUntil?.bind(cloudflare.ctx)

  const endpoints = await getActiveSdEndpoints(context)

  // 前に見つかったサーバーがまだ動いていれば、まずそこだけに聞く
  const remembered = await recallProgressEndpoint(id)
  if (remembered !== null && endpoints.includes(remembered)) {
    const found = toProgressData([
      await fetchProgress(remembered, id, previewId),
    ])
    if (found) {
      rememberProgressEndpoint(id, remembered, waitUntil)
      return json({ error: null, data: found.data })
    }
    forgetProgressEndpoint(id)
  }

  const results = await fetchUntilFound(endpoints, (endpoint) =>
    fetchProgress(endpoint, id, previewId, FAN_OUT_TIMEOUT_MS),
  )
  const found = toProgressData(results)
  if (!found) return json({ error: null, data: WAITING })
  const endpoint = endpoints[found.index]
  if (endpoint !== undefined && found.data.state !== "completed") {
    rememberProgressEndpoint(id, endpoint, waitUntil)
  }
  return json({ error: null, data: found.data })
}
