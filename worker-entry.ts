// @ts-ignore - `wrangler pages functions build` が書き出す
import pages from "./build/worker/index.js"
import { missingFileCacheControl } from "./app/utils/missing-file-cache-control"
import { handleEmbedRequest } from "./app/lib/work-embed"
import { type EventLogEnv, handleEventLog } from "./app/lib/event-log-server"
import { submitRecentWorksToIndexNow } from "./app/lib/indexnow"
import { resolveMarketHostRoute } from "./app/lib/market/market-host"

type Env = EventLogEnv & {
  INTERNAL_PURGE_TOKEN?: string
  VITE_GRAPHQL_ENDPOINT_REMIX?: string
  VITE_GRAPHQL_ENDPOINT?: string
}

type CacheContext = ExecutionContext & {
  cache?: { purge(options: { tags: string[] }): Promise<unknown> }
}

const PURGE_TAGS_PER_CALL = 100

/** 長さや先頭の一致が応答時間に出ないように、ハッシュにして比べる */
const isSameSecret = async (a: string, b: string): Promise<boolean> => {
  const encoder = new TextEncoder()
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ])
  const x = new Uint8Array(hashA)
  const y = new Uint8Array(hashB)
  let diff = 0
  for (let index = 0; index < x.length; index++) diff |= x[index] ^ y[index]
  return diff === 0
}

/**
 * 作品の編集・削除のあと、その作品ページのキャッシュを消す（API の Worker から呼ぶ）
 */
const purgeWorkPages = async (
  request: Request,
  env: Env,
  ctx: CacheContext,
) => {
  if (
    !env.INTERNAL_PURGE_TOKEN ||
    !(await isSameSecret(
      request.headers.get("authorization") ?? "",
      `Bearer ${env.INTERNAL_PURGE_TOKEN}`,
    ))
  ) {
    return new Response("Forbidden", { status: 403 })
  }
  const body = (await request.json().catch(() => null)) as {
    workIds?: unknown
  } | null
  if (!body || !Array.isArray(body.workIds)) {
    return new Response("Bad Request", { status: 400 })
  }
  const tags = body.workIds
    .map((id) => Number(id))
    .filter((id) => Number.isSafeInteger(id) && id > 0)
    .map((id) => `work-${id}`)
  // purge は 1 回 100 タグまで
  for (let index = 0; index < tags.length; index += PURGE_TAGS_PER_CALL) {
    await ctx.cache?.purge({
      tags: tags.slice(index, index + PURGE_TAGS_PER_CALL),
    })
  }
  return new Response(null, { status: 204 })
}

/** サーバーの設定ファイルなどを探しに来る自動の探索（.env・.php・.git・WordPress の管理画面など） */
const PROBE_PATH =
  /(?:\/\.(?:env|git|aws|ssh|svn|hg|htaccess|htpasswd|DS_Store)|\.(?:php\d?|aspx?|jsp|cgi|sql|bak|old|orig|save|swp|ini|ya?ml|log|zip|tar|gz|rar|7z)(?:$|\/)|^\/(?:en\/)?(?:wp-(?!content\/themes\/AISite\/favicons\/)|xmlrpc|cgi-bin\/|phpmyadmin|vendor\/))/i

/** 画像・スクリプトなどのファイル。あるものは Worker より前に静的ファイルとして返るので、ここまで来たものは無い */
const MISSING_FILE_PATH =
  /\.(?:png|jpe?g|gif|ico|svg|webp|avif|css|m?js|map|woff2?|ttf|otf|mp4|webm|mp3|wasm)$/i

/** 前のサイトのころのアイコン（ホーム画面に置いたままの端末が取りに来る） */
const OLD_FAVICON_PATH = /^\/(?:en\/)?wp-content\/themes\/AISite\/favicons\//

/**
 * 無いファイルと自動の探索には、アプリ本体を読み込まずに返す。
 * これまでは 1 件ごとに 404 のページを組み立てていて、1 回 0.1〜0.7 秒の CPU を使っていた（1 日 約 3 万件）
 */
const answerWithoutApp = (request: Request): Response | null => {
  if (request.method !== "GET" && request.method !== "HEAD") return null
  const { pathname } = new URL(request.url)
  // タグ・ユーザー名・検索の言葉には、どんな文字でも入る（「.php」で終わるタグなど）
  if (/^\/(?:en\/)?(?:r\/)?(?:tags|users|search)\//.test(pathname)) return null
  if (OLD_FAVICON_PATH.test(pathname)) {
    return new Response(null, {
      status: 301,
      headers: {
        Location: "/icon.png",
        "Cache-Control": "public, max-age=86400",
      },
    })
  }
  if (
    PROBE_PATH.test(pathname) ||
    (MISSING_FILE_PATH.test(pathname) && !/^\/(?:_w|api|__)/.test(pathname))
  ) {
    return new Response("Not Found", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": missingFileCacheControl(pathname),
      },
    })
  }
  return null
}

/** 作品ページのメイン画像の縮小版（app/utils/resized-image-url.ts の SAME_ORIGIN_VARIANT_PREFIX） */
const SAME_ORIGIN_VARIANT_PATH =
  /^\/v2\/(?:96|240|480|640|800|1280|1920|2560)\/[\w.-]+$/

/**
 * 作品ページのメイン画像（LCP）の縮小版を、ページと同じドメインで返す（/v2/<幅>/<キー>）。
 * 中身は R2 の公開ドメイン variants.aipictors.com の同じキー。別のドメインだと HTML のあとに接続を作り直す分だけ
 * 最初の画像が遅れていた。CDN-Cache-Control で拠点に置くので、Worker が動くのは拠点ごとの最初の 1 回だけ。
 * 無い縮小版は 404 を短く返し、ブラウザが縮小の Worker に切り替える（RESIZED_IMAGE_FALLBACK_SCRIPT）
 */
const serveSameOriginVariant = async (
  request: Request,
): Promise<Response | null> => {
  if (request.method !== "GET" && request.method !== "HEAD") return null
  const url = new URL(request.url)
  if (url.search !== "" || !SAME_ORIGIN_VARIANT_PATH.test(url.pathname)) {
    return null
  }
  const upstream = await fetch(
    `https://variants.aipictors.com${url.pathname}`,
    {
      method: request.method,
    },
  )
  const isOk = upstream.status === 200
  if (!isOk) await upstream.body?.cancel()
  const cacheControl = isOk
    ? "public, max-age=31536000, immutable"
    : "public, max-age=60"
  const headers = new Headers({
    "Content-Type":
      upstream.headers.get("Content-Type") ?? "application/octet-stream",
    "Cache-Control": cacheControl,
    "CDN-Cache-Control": cacheControl,
    "Access-Control-Allow-Origin": "*",
  })
  const length = upstream.headers.get("Content-Length")
  if (length) headers.set("Content-Length", length)
  return new Response(isOk ? upstream.body : null, {
    status: isOk ? 200 : 404,
    headers,
  })
}

/** Firebase のログイン画面（/__/auth/*）を置いている Firebase Hosting */
const FIREBASE_AUTH_ORIGIN = "https://kwkjsui8ghyt93ai5feb.firebaseapp.com"

/**
 * Google・X ログインの画面をこのサイトのドメインで中継する。
 * firebaseapp.com のままだと別サイト扱いになり、iPhone の Safari・Chrome などは保存領域を切り離すため
 * 「missing initial state」でログインできなかった。authDomain をこのサイトにして同じドメインで動かす
 */
const FIREBASE_AUTH_FORWARD_HEADERS = [
  "accept",
  "accept-language",
  "content-type",
  "user-agent",
]

const proxyFirebaseAuth = (request: Request): Promise<Response> | null => {
  const url = new URL(request.url)
  if (!url.pathname.startsWith("/__/auth/")) return null
  // Cookie・Authorization などはそのまま渡さない（firebaseapp.com に読ませない）
  const headers = new Headers()
  for (const name of FIREBASE_AUTH_FORWARD_HEADERS) {
    const value = request.headers.get(name)
    if (value !== null) headers.set(name, value)
  }
  const hasBody = request.method !== "GET" && request.method !== "HEAD"
  return fetch(`${FIREBASE_AUTH_ORIGIN}${url.pathname}${url.search}`, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    redirect: "manual",
    signal: AbortSignal.timeout(25_000),
  })
}

export default {
  /** 毎時、直近の作品の URL を IndexNow に送る（wrangler.toml の triggers） */
  async scheduled(_event: unknown, env: Env, ctx: ExecutionContext) {
    const endpoint =
      env.VITE_GRAPHQL_ENDPOINT_REMIX ?? env.VITE_GRAPHQL_ENDPOINT ?? null
    if (!endpoint) return
    ctx.waitUntil(
      submitRecentWorksToIndexNow(endpoint, Math.floor(Date.now() / 1000)),
    )
  },
  async fetch(request: Request, env: Env, ctx: CacheContext) {
    const auth = proxyFirebaseAuth(request)
    if (auth) return auth
    // マーケット（market.aipictors.com）と www のページを、それぞれのドメインに振り分ける（app/lib/market/market-host.ts）
    if (request.method === "GET" || request.method === "HEAD") {
      const route = resolveMarketHostRoute(new URL(request.url))
      if (route.kind === "redirect") {
        return new Response(null, {
          status: 301,
          headers: {
            Location: route.location,
            // www とマーケットは同じパスで、Worker の前のキャッシュはドメインを見ない。拠点に置くと
            // マーケットの /terms → www の /terms の転送が www の /terms にも返り、無限に転送されていた
            "Cache-Control": "private, max-age=3600",
          },
        })
      }
    }
    // 拡張子付きのキーもあるので、無いファイルの 404 より先に見る
    const variant = await serveSameOriginVariant(request)
    if (variant) return variant
    const quick = answerWithoutApp(request)
    if (quick) return quick
    if (
      request.method === "POST" &&
      new URL(request.url).pathname === "/__internal/purge-work"
    ) {
      return purgeWorkPages(request, env, ctx)
    }
    // 案内の表示・クリックの計測（/api/growth-event）は Cloudflare のアクセス集計で数えるだけなので、
    // アプリ本体を読み込まずにここで返す（月 100 万回以上あり、1 回 13ms ほど CPU を使っていた）
    if (
      request.method === "GET" &&
      new URL(request.url).pathname === "/api/growth-event"
    ) {
      return new Response(null, {
        status: 204,
        headers: { "Cache-Control": "no-store" },
      })
    }
    // 操作の記録（app/utils/event-log.ts がまとめて送る）を Analytics Engine に書く（app/lib/event-log-server.ts）
    if (new URL(request.url).pathname === "/api/ev") {
      return handleEventLog(request, env)
    }
    // 作品の埋め込みと oEmbed は、アプリ本体を読み込まずに返す（app/lib/work-embed.ts）
    const embed = await handleEmbedRequest(request, env)
    if (embed) return embed
    const response: Response = await pages.fetch(request, env, ctx)
    // Workers のキャッシュは Cache-Control がないと推定で保存するので、明示したものだけを保存させる
    if (response.headers.has("Cache-Control") || response.status === 101) {
      return response
    }
    const uncached = new Response(response.body, response)
    uncached.headers.set("Cache-Control", "private, no-store")
    return uncached
  },
}
