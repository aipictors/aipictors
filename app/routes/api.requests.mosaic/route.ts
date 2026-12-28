import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import type { RequestPlan, RequestShowcaseItem } from "~/lib/requests-api"
import { fetchRequestsInternal } from "~/lib/server/requests-api.server"

/**
 * 全年齢のページに出す、R18 のプランの見本・R18 の実績の全体モザイク（横 24px に縮めた画像。画面では拡大して出す）
 *
 * GET /api/requests/mosaic?planId=              プランの 1 枚目の見本
 * GET /api/requests/mosaic?showcaseUserId=&i=   クリエイターの R18 の実績の i 番目（新しい順）
 *
 * 元の画像の URL はページに出さない。縮められなかったときは元の画像に替えず 404 を返す
 */

/** モザイクの横のマスの数（image-resize-worker の WIDTHS にある幅） */
const MOSAIC_WIDTH = 24

/** 一覧に出す実績の数（RequestShowcaseR18Section と同じ） */
const MAX_SHOWCASE_INDEX = 11

const FILES_ORIGIN = "https://files.aipictors.com/"

const notFound = () =>
  new Response("not found", {
    status: 404,
    headers: { "cache-control": "no-store" },
  })

const findSourceUrl = async (
  context: unknown,
  search: URLSearchParams,
): Promise<string | null> => {
  const planId = search.get("planId")
  if (planId) {
    if (!/^\d+$/.test(planId)) return null
    const data = await fetchRequestsInternal<{ plan: RequestPlan }>(
      context,
      `/plans/${planId}`,
    )
    return data?.plan.sampleImageUrls[0] ?? null
  }
  const userId = search.get("showcaseUserId")
  const index = Number(search.get("i") ?? 0)
  if (!userId || !Number.isInteger(index)) return null
  if (index < 0 || index > MAX_SHOWCASE_INDEX) return null
  const params = new URLSearchParams({
    userId,
    r18: "1",
    limit: "1",
    offset: String(index),
  })
  const data = await fetchRequestsInternal<{ items: RequestShowcaseItem[] }>(
    context,
    `/showcase?${params.toString()}`,
  )
  return data?.items[0]?.imageUrls[0] ?? null
}

export async function loader({ request, context }: LoaderFunctionArgs) {
  const sourceUrl = await findSourceUrl(
    context,
    new URL(request.url).searchParams,
  )
  if (!sourceUrl?.startsWith(FILES_ORIGIN)) return notFound()

  const env = (
    context as {
      cloudflare?: { env?: { IMAGE_RESIZE?: { fetch: typeof fetch } } }
    }
  ).cloudflare?.env
  const url = `${FILES_ORIGIN}_w/${MOSAIC_WIDTH}/${sourceUrl.slice(FILES_ORIGIN.length)}?still=1`
  const init: RequestInit = {
    // 縮小の Worker はブラウザの画像の読み込み（sec-fetch-dest）でなければ作らない
    headers: { "sec-fetch-dest": "image" },
    redirect: "manual",
  }
  const response = await (env?.IMAGE_RESIZE
    ? env.IMAGE_RESIZE.fetch(url, init)
    : fetch(url, init)
  ).catch(() => null)
  // 縮められなかったときは、元の画像への転送（302）か元の画像そのもの（x-resize: original）が返る
  if (
    response?.status !== 200 ||
    response.headers.get("x-resize") === "original"
  ) {
    await response?.body?.cancel().catch(() => {})
    return notFound()
  }
  return new Response(response.body, {
    headers: {
      "content-type": "image/webp",
      "cache-control": "public, max-age=3600",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex",
    },
  })
}
