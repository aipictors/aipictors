import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import {
  cloudflareDevProxyVitePlugin,
  vitePlugin as remix,
} from "@remix-run/dev"
import { lingui } from "@lingui/vite-plugin"
import tailwindcss from "@tailwindcss/vite"
import type { Plugin } from "vite"
import { defineConfig } from "vite"
import tsconfigPaths from "vite-tsconfig-paths"

/**
 * クライアントのビルドで出た CSS を build/critical-css-source.json に書き出す。
 * 配信時に、tailwind.css はページで使うルールだけ、小さい CSS は全部を HTML に入れるのに使う
 * （app/lib/critical-css.ts・functions/[[path]].ts）
 */
const criticalCssSource = (): Plugin => ({
  name: "aipictors-critical-css-source",
  apply: "build",
  writeBundle(options, bundle) {
    if (!options.dir?.endsWith(join("build", "client"))) return
    let tailwind: { href: string; css: string } | null = null
    const inline: Record<string, string> = {}
    for (const file of Object.values(bundle)) {
      if (file.type !== "asset" || !file.fileName.endsWith(".css")) continue
      const href = `/${file.fileName}`
      const css = String(file.source)
      if (/^assets\/tailwind-[\w-]+\.css$/.test(file.fileName)) {
        tailwind = { href, css }
        continue
      }
      // 小さくて、相対パスの url() を含まないものだけ（HTML に入れると相対パスの基準が変わる）
      const hasRelativeUrl = /url\(\s*["']?(?![a-z]+:|\/)/i.test(css)
      if (css.length <= 16 * 1024 && !hasRelativeUrl) inline[href] = css
    }
    if (!tailwind) return
    const out = join(options.dir, "..", "critical-css-source.json")
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, JSON.stringify({ ...tailwind, inline }))
  },
})

/**
 * 言語ごとの画面の文言の訳（app/locales/<言語>/messages.po）のビルド後のファイルを build/lingui-catalogs.json に書き出す。
 * 日本語以外のページでは、配信時に HTML の <head> で先読みさせる（functions/[[path]].ts）。
 * ほかの JS を読み終えてから訳を読み始めると、そのぶん hydration が遅れるため
 */
const linguiCatalogUrls = (): Plugin => ({
  name: "aipictors-lingui-catalog-urls",
  apply: "build",
  writeBundle(options, bundle) {
    if (!options.dir?.endsWith(join("build", "client"))) return
    const urls: Record<string, string> = {}
    for (const file of Object.values(bundle)) {
      if (file.type !== "chunk" || !file.facadeModuleId) continue
      const locale = file.facadeModuleId.match(
        /\/app\/locales\/([\w-]+)\/messages\.po(?:\?|$)/,
      )?.[1]
      if (locale) urls[locale] = `/${file.fileName}`
    }
    writeFileSync(
      join(options.dir, "..", "lingui-catalogs.json"),
      JSON.stringify(urls),
    )
  },
})

/**
 * @fontsource の CSS から woff の指定を外す。どのブラウザも woff2 を読めるので、
 * woff のファイル（フォント 1 つで数千個、合計 90MB）が配布物に入らないようにする
 */
const fontsourceWoff2Only = (): Plugin => ({
  name: "aipictors-fontsource-woff2-only",
  enforce: "pre",
  transform(code, id) {
    if (!/\/@fontsource(-variable)?\/.+\.css(\?|$)/.test(id)) return null
    return code.replace(/,\s*url\([^)]+\.woff\)\s*format\(["']woff["']\)/g, "")
  },
})

/**
 * ブラウザでだけ後から読むライブラリ（動画の再生・ファイルのハッシュ・GIF アニメーションの変換）を、サーバーのビルドから外す。
 * サーバーでは呼ばれないのに Worker に同梱され（合わせて 約 1MB）、Worker が起動するたびに読み込む分の CPU を使っていた
 */
const CLIENT_ONLY_DYNAMIC_IMPORT =
  /import\(\s*"(?:hls\.js|hash-wasm|gifuct-js|wasm-webp\/[^"]+)"\s*\)/g

const stripClientOnlyImportsFromServer = (): Plugin => ({
  name: "aipictors-strip-client-only-imports-from-server",
  apply: "build",
  transform(code, id, options) {
    if (!options?.ssr || id.includes("/node_modules/")) return null
    if (!CLIENT_ONLY_DYNAMIC_IMPORT.test(code)) return null
    CLIENT_ONLY_DYNAMIC_IMPORT.lastIndex = 0
    return {
      code: code.replace(
        CLIENT_ONLY_DYNAMIC_IMPORT,
        'Promise.reject(new Error("client only"))',
      ),
      map: null,
    }
  },
})

declare module "@remix-run/cloudflare" {
  interface Future {
    v3_singleFetch: true
  }
}

export default defineConfig({
  worker: {
    format: "es",
  },
  ssr: {
    noExternal: ["react-easy-crop", "tslib"],
  },
  server: {
    // 手元の開発サーバーを Tailscale などで共有するときだけ、ホスト名を足す（例: DEV_ALLOWED_HOSTS=xxx.ts.net）
    allowedHosts: process.env.DEV_ALLOWED_HOSTS?.split(","),
    hmr: {
      overlay: false,
    },
    fs: {
      strict: false,
    },
  },
  plugins: [
    // 画面の文言（docs/i18n.md）。本番でも元の文（日本語）を残し、日本語のページでは訳のファイルを読まない
    lingui({
      macroTransform: { macro: { descriptorFields: "message" } },
      failOnCompileError: true,
    }),
    cloudflareDevProxyVitePlugin(),
    remix({
      future: {
        unstable_optimizeDeps: true,
        v3_fetcherPersist: true,
        v3_relativeSplatPath: true,
        v3_throwAbortReason: true,
        // /__manifest への問い合わせが Worker の CPU の 1 割を超えていたので、最初に全ルートを渡す
        v3_lazyRouteDiscovery: false,
        v3_singleFetch: true,
        v3_routeConfig: true,
      },
    }),
    tsconfigPaths(),
    tailwindcss(),
    criticalCssSource(),
    linguiCatalogUrls(),
    fontsourceWoff2Only(),
    stripClientOnlyImportsFromServer(),
  ],
  define: {
    VITE_VERSION: JSON.stringify(process.env.npm_package_version),
    // Apollo Client の開発時だけの確認・警告のコードを本番の JS から外す（全ページで読む entry.client が小さくなる）
    "globalThis.__DEV__": JSON.stringify(process.env.NODE_ENV !== "production"),
  },
  build: {
    reportCompressedSize: false,
    rollupOptions: {
      output: {
        // ハッシュ付きのファイル名にして、/assets/* を長期キャッシュ（immutable）できるようにする。
        // デプロイ直後に古いページが消えたチャンクを読みに行った場合は、root.tsx の vite:preloadError で再読み込みする。
        entryFileNames: "assets/[name]-[hash].js",
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash].[ext]",
        // 細かいチャンクが数百個に分かれると、ページを開いたときの modulepreload が多すぎて
        // 回線が遅い端末で表示が遅れる。小さいチャンクはまとめる。
        experimentalMinChunkSize: 120_000,
        // どのページでも使う土台のライブラリ（React・Remix・Apollo など）は 1 つのファイルにまとめる。
        // 細かく分かれていると、モバイルの計測で最初の表示が大きく遅れる。
        // React と Apollo を別のファイルに分けると、読み込み順で Apollo が React を見つけられず壊れるので、必ず同じファイルにする
        manualChunks(id) {
          // date-fns の format とロケールは使うページが限られる（ふだんの日付は ~/utils/format-date）。
          // 小さいチャンクをまとめるときに全ページ共通のファイルへ入らないようにする
          if (id.includes("/node_modules/date-fns/")) {
            return /\/date-fns\/(format\.js|_lib\/format\/|locale\/|locale\.js|getDayOfYear|getISOWeek|getWeek|startOfISOWeek|startOfWeekYear|parseISO)/.test(
              id,
            )
              ? "date-fns-format"
              : "date-fns-core"
          }
          // 規約などの Markdown の文字列は、小さいチャンクをまとめるときに全ページ共通のファイルへ入らないようにする
          const markdownName = id.match(/([\w-]+)\.md\?raw$/)?.[1]
          if (markdownName) {
            return `markdown-${markdownName}`
          }
          if (
            /node_modules\/(react|react-dom|scheduler|@remix-run|react-router|react-router-dom|turbo-stream|cookie|set-cookie-parser|@apollo|graphql|@wry|optimism|zen-observable|zen-observable-ts|ts-invariant|symbol-observable|@graphql-typed-document-node|rehackt|hoist-non-react-statics|tslib|@tanstack|use-sync-external-store)\//.test(
              id,
            )
          ) {
            return "vendor"
          }
          return undefined
        },
      },
    },
  },
})
