import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import { toHqVideoIndexKey } from "~/lib/server/hq-video-upload.server"
import {
  type HqVideoInfo,
  isMp4FastStart,
  toStandardBitrate,
} from "~/utils/video-hq"

type FilesBucket = {
  get(
    key: string,
    options?: { range: { offset: number; length: number } },
  ): Promise<{
    text(): Promise<string>
    arrayBuffer(): Promise<ArrayBuffer>
    size: number
  } | null>
  head?(key: string): Promise<{ size: number } | null>
}

/**
 * 軽い版のビットレートと、元のファイルがすぐ再生を始められる形か（moov が先頭）を読む。
 * 元のファイルは先頭 4KB だけ読む（大きさも一緒に分かる）。軽い版は head。結果は拠点で 1 日使い回す
 */
const readStandardInfo = async (
  bucket: FilesBucket,
  uid: string,
  info: HqVideoInfo,
): Promise<Pick<HqVideoInfo, "standardBitrate" | "isFastStart">> => {
  if (typeof bucket.head !== "function") return {}
  const hqKey = info.url.slice("https://files.aipictors.com/".length)
  const [hq, standard] = await Promise.all([
    bucket
      .get(hqKey, { range: { offset: 0, length: 4096 } })
      .then(async (object) =>
        object === null
          ? null
          : {
              size: object.size,
              isFastStart: isMp4FastStart(
                new Uint8Array(await object.arrayBuffer()),
              ),
            },
      )
      .catch(() => null),
    bucket.head(`videos/${uid}.mp4`).catch(() => null),
  ])
  if (hq === null || standard === null) return {}
  return {
    standardBitrate: toStandardBitrate(info.bitrate, hq.size, standard.size),
    isFastStart: hq.isFastStart,
  }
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
    if (
      typeof info.url !== "string" ||
      !info.url.startsWith("https://files.aipictors.com/videos/hq/")
    ) {
      return respond(null)
    }
    return respond({ ...info, ...(await readStandardInfo(bucket, uid, info)) })
  } catch {
    return respond(null)
  }
}
