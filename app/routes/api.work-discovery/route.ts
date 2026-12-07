/**
 * 作品ページの下の一覧（おすすめ・この絵柄が好きなら・前日ランキング・同じお題・同じモデル・新着・人気のタグ）
 * GET /api/work-discovery?locale=ja&t=<一覧を選ぶための作品の情報の JSON>
 *
 * 一覧は最初の HTML には入れるが、ページに埋め込むデータには入れないので（app/lib/ssr-only-data.tsx）、
 * ブラウザは hydration のあとここで取り直して、いいね・リンクの動く一覧に差し替える。
 * 一覧ごとの取得は拠点のキャッシュに置いてあるので（work-discovery.server.ts）、作品の問い合わせはしない
 */
import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import { toSupportedLocale } from "~/lib/i18n/locales"
import {
  parseWorkDiscoveryTarget,
  trimDiscoveryTranslations,
} from "~/routes/($lang)._main.posts.$post._index/utils/work-discovery"
import { fetchWorkDiscovery } from "~/routes/($lang)._main.posts.$post._index/utils/work-discovery.server"

/** 一覧の中身は 10〜60 分ごとにしか変わらない（拠点のキャッシュと同じくらい） */
const CACHE_CONTROL = "public, max-age=300"

const MAX_TARGET_LENGTH = 4000

const toJsonResponse = (body: unknown, status: number, cache: boolean) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": cache ? CACHE_CONTROL : "no-store",
    },
  })

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url)
  const raw = url.searchParams.get("t") ?? ""
  let parsed: unknown = null
  if (raw.length > 0 && raw.length <= MAX_TARGET_LENGTH) {
    try {
      parsed = JSON.parse(raw)
    } catch {
      parsed = null
    }
  }
  const target = parseWorkDiscoveryTarget(parsed)
  if (!target) {
    return toJsonResponse({ discovery: null }, 400, false)
  }
  const result = await fetchWorkDiscovery(target)
  const discovery = trimDiscoveryTranslations(
    result.discovery,
    toSupportedLocale(url.searchParams.get("locale")),
  )
  return toJsonResponse({ discovery }, 200, result.isComplete)
}
