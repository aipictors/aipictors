import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import { toHqVideoIndexKey } from "~/lib/server/hq-video-upload.server"
import type { HqVideoInfo } from "~/utils/video-hq"

type FilesBucket = {
  get(key: string): Promise<{ text(): Promise<string> } | null>
}

const respond = (data: HqVideoInfo | null) =>
  new Response(JSON.stringify({ data, error: null }), {
    headers: {
      "content-type": "application/json",
      // 高画質の有無は投稿のときに決まり変わらないので、全拠点で共有して保存する
      "cache-control": "public, max-age=3600",
      "cdn-cache-control": "public, max-age=86400",
    },
  })

/**
 * 作品の動画に高画質（元のファイル）があれば、その URL・大きさ・ビットレートを返す（無ければ data: null）
 * GET /api/hq-video?uid=<Stream の uid>（作品ページの work-video-view が読む）
 */
export async function loader({ request, context }: LoaderFunctionArgs) {
  const uid = new URL(request.url).searchParams.get("uid")?.toLowerCase() ?? ""
  if (!/^[0-9a-f]{32}$/.test(uid)) return respond(null)
  const env = (context as { cloudflare?: { env?: Record<string, unknown> } })
    ?.cloudflare?.env
  const bucket = env?.FILES_BUCKET as FilesBucket | undefined
  if (!bucket || typeof bucket.get !== "function") return respond(null)
  const object = await bucket.get(toHqVideoIndexKey(uid)).catch(() => null)
  if (object === null) return respond(null)
  try {
    const info = JSON.parse(await object.text()) as HqVideoInfo
    return typeof info.url === "string" &&
      info.url.startsWith("https://files.aipictors.com/videos/hq/")
      ? respond(info)
      : respond(null)
  } catch {
    return respond(null)
  }
}
