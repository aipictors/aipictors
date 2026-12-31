import { useLingui } from "@lingui/react/macro"
import { HeartGlyphSprite } from "~/components/heart-glyph"
import { msg } from "@lingui/core/macro"
import {
  CONTENT_MODE_INLINE_SCRIPT,
  toR18FallbackPath,
} from "~/utils/content-mode"
import { SIDEBAR_STATE_INLINE_SCRIPT } from "~/utils/sidebar-state"
import { CONTINUE_BANNER_INLINE_SCRIPT } from "~/utils/sensitive-new-works-progress"
import { AD_FREE_INLINE_SCRIPT } from "~/utils/ad-free-state"
import { installWorkThumbnailHints } from "~/utils/work-thumbnail-hint"
import "react-photo-view/dist/react-photo-view.css"

import {
  json,
  type LinksFunction,
  type LoaderFunctionArgs,
  type MetaFunction,
  redirect,
} from "@remix-run/cloudflare"
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  type ShouldRevalidateFunction,
  useLocation,
  useMatches,
  useRouteError,
  useRouteLoaderData,
} from "@remix-run/react"
import { lazy, Suspense, useEffect, useRef, useState } from "react"
import { PhotoProvider } from "react-photo-view"
import { AppAnalytics } from "~/components/app/app-analytics"
import { AppClarity } from "~/components/app/app-clarity"
import { AppErrorPage } from "~/components/app/app-error-page"
import { AppNotFoundPage } from "~/components/app/app-not-found-page"
import { Toaster } from "~/components/app/app-sonner"
import { ContentModeGuard } from "~/components/content-mode-guard"
import { ContextProviders } from "~/components/context-providers"
import {
  getPreviewSeconds,
  NEW_YEAR_AT,
  NEW_YEAR_LEAD_MS,
} from "~/components/new-year/new-year-clock"
import { ProgressBar } from "~/components/progress-bar"
import { ThemeProvider } from "~/components/theme-provider"
import { config } from "~/config"
import { toLocalePathname, useNavigate } from "~/lib/app/locale-router"
import {
  hasMaintenanceBypass,
  readMaintenanceFlag,
  SITE_MAINTENANCE_KV_KEY,
} from "~/lib/maintenance-mode"
import {
  replayPendingClick,
  replayPendingLogin,
} from "~/lib/replay-pending-click"
import { cn } from "~/lib/utils"
import { GENERATION_ENTRY_REDIRECT_SCRIPT } from "~/routes/($lang).generation._index/utils/generation-simple-entry"
import styles from "~/tailwind.css?url"
import { checkLocaleRedirect } from "~/utils/check-locale-redirect"
import { CHUNK_RELOAD_SCRIPT } from "~/utils/chunk-reload-script"
import { isSampledSession, noteClsRoute } from "~/utils/cls-attribution"
import {
  isDeadClickSampledSession,
  startDeadClickObserver,
} from "~/utils/dead-click"
import { stashDroppedImageFiles } from "~/utils/dropped-image-files"
import { currentSessionId, logPageView, startEventLog } from "~/utils/event-log"
import {
  isInsideFileDropZone,
  shouldShowFileDropOverlay,
} from "~/utils/file-drop-zone"
import { type GridLayout, getGridLayout } from "~/utils/grid-layout"
import {
  HEADER_USER_INLINE_SCRIPT,
  HEADER_USER_INLINE_STYLE,
} from "~/utils/header-user-snapshot"
import { isPostEditPath } from "~/utils/is-post-edit-path"
import { getLayoutHint, type LayoutHint } from "~/utils/layout-hint"
import { LIST_LIKE_COUNT_INLINE_SCRIPT } from "~/utils/list-like-count-preference"
import {
  buildAlternateLocaleUrls,
  getPathLocale,
  buildLocalePath,
} from "~/utils/locale-path"
import { LinguiProvider } from "~/lib/i18n/lingui-provider"
import { isMarketHostname, MARKET_ORIGIN } from "~/lib/market/market-host"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"
import {
  classifyPath,
  PAGE_VIEW_INLINE_SCRIPT,
  trackPageView,
} from "~/utils/page-view"
import { setRenderNow } from "~/utils/render-now"
import {
  RESIZED_IMAGE_FALLBACK_SCRIPT,
  RESIZED_IMAGE_ORIGIN,
} from "~/utils/resized-image-url"
import { installIconMotion } from "~/utils/icon-motion"
import { runAfterLoadIdle } from "~/utils/run-after-load-idle"
import { serializeJsonLd } from "~/utils/serialize-json-ld"
import { createSiteJsonLd } from "~/utils/site-json-ld"
import {
  DEFAULT_LOCALE,
  getLocaleConfig,
  isSupportedLocale,
  LOCALE_PREFIX_PATTERN,
  PREFIXED_LOCALE_PATTERN,
  toLocaleFromPathPrefix,
} from "~/lib/i18n/locales"

// パフォーマンス監視コンポーネントを遅延読み込み
const PerformanceMonitor = lazy(() =>
  import("~/components/performance-monitor").then((mod) => ({
    default: mod.PerformanceMonitor,
  })),
)

// ブラウザの言語とページの言語が違うときの「〇〇語で見る」（画面を出してから読み込む）
const LocaleSuggestion = lazy(() =>
  import("~/components/locale-suggestion").then((mod) => ({
    default: mod.LocaleSuggestion,
  })),
)

// 実績の達成の演出（ログインしている人だけ。画面を出してから読み込む）
const AchievementWatcher = lazy(() =>
  import("~/components/achievements/achievement-watcher").then((mod) => ({
    default: mod.AchievementWatcher,
  })),
)

// アカウントを一時停止している人に「再開しますか？」を出す（画面を出してから読み込む）
const AccountPauseWatcher = lazy(() =>
  import("~/components/account-pause/account-pause-watcher").then((mod) => ({
    default: mod.AccountPauseWatcher,
  })),
)

// 紹介リンク（?ref=）を覚えて、登録したあとでひも付ける（画面を出してから読み込む）
const ReferralWatcher = lazy(() =>
  import("~/components/referral/referral-watcher").then((mod) => ({
    default: mod.ReferralWatcher,
  })),
)

// 年越しのカウントダウンと花火（年越しの直前に開いている人だけ読み込む）
const NewYearCountdown = lazy(() =>
  import("~/components/new-year/new-year-countdown").then((mod) => ({
    default: mod.NewYearCountdown,
  })),
)

// お年玉（2027/1/1〜1/5 にログインした人に 1 回だけ）
const NewYearGiftWatcher = lazy(() =>
  import("~/components/new-year/new-year-gift-watcher").then((mod) => ({
    default: mod.NewYearGiftWatcher,
  })),
)

const MAINTENANCE_STATUS_QUERY = `query MaintenanceStatus {
  maintenanceStatus {
    isMaintenanceModeWeb
    maintenanceMessageWeb
  }
}`

type RootLoaderData = {
  isMaintenance: boolean
  maintenanceMessage: string | null
  /** サーバーで描画した時刻（経過時間の表示を hydration で食い違わせないため） */
  renderedAt?: number
  /** スマホ用・PC 用のどちらの一覧を描画するか（app/hooks/use-layout-variant.ts） */
  layoutHint?: LayoutHint
  /** 作品一覧のサムネイルの並べ方（app/hooks/use-grid-layout.ts） */
  gridLayout?: GridLayout
  /** マーケット（market.aipictors.com）で開いている。canonical・hreflang をマーケットのドメインにする */
  isMarketHost?: boolean
}

const defaultRootLoaderData: RootLoaderData = {
  isMaintenance: false,
  maintenanceMessage: null,
}

let isHydrated = false

let maintenanceStatusCache:
  | (RootLoaderData & {
      cachedAt: number
    })
  | null = null

const getTimeoutSignal = (ms: number): AbortSignal | undefined => {
  const maybe = AbortSignal as unknown as {
    timeout?: (timeoutMs: number) => AbortSignal
  }
  return typeof maybe.timeout === "function" ? maybe.timeout(ms) : undefined
}

const getMaintenanceStatus = async (): Promise<RootLoaderData> => {
  const cacheTtlMs = 30_000

  if (
    maintenanceStatusCache !== null &&
    Date.now() - maintenanceStatusCache.cachedAt < cacheTtlMs
  ) {
    return {
      isMaintenance: maintenanceStatusCache.isMaintenance,
      maintenanceMessage: maintenanceStatusCache.maintenanceMessage,
    }
  }

  // 入口（functions/[[path]].ts）が Cloudflare の拠点ごとに保存したメンテナンス状態を使う。
  // ここでも毎回 API に聞くと、API への要求の約 4 割を占めていた
  const sharedCache =
    typeof caches !== "undefined"
      ? (caches as unknown as { default?: Cache }).default
      : undefined
  if (sharedCache) {
    try {
      const cached = await sharedCache.match(
        new Request("https://www.aipictors.com/__cache/maintenance-status-web"),
      )
      if (cached) {
        const data = (await cached.json()) as {
          isMaintenance: boolean
          message: string | null
          cachedAt?: number
        }
        if (
          typeof data.cachedAt === "number" &&
          Date.now() - data.cachedAt < 10 * 60_000
        ) {
          const value = {
            isMaintenance: data.isMaintenance,
            maintenanceMessage: data.message,
          }
          maintenanceStatusCache = { ...value, cachedAt: Date.now() }
          return value
        }
      }
    } catch {
      // キャッシュが読めなければ API に聞く
    }
  }

  try {
    const response = await fetch(config.graphql.endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        provider: "aipictors",
        platform: "web",
      },
      signal: getTimeoutSignal(1200),
      body: JSON.stringify({
        query: MAINTENANCE_STATUS_QUERY,
        variables: {},
      }),
    })

    if (!response.ok) {
      return { isMaintenance: false, maintenanceMessage: null }
    }

    const jsonResponse = (await response.json()) as {
      errors?: Array<unknown>
      data?: {
        maintenanceStatus?: {
          isMaintenanceModeWeb?: boolean
          maintenanceMessageWeb?: string | null
        } | null
      } | null
    }

    const status = jsonResponse.data?.maintenanceStatus

    if (Array.isArray(jsonResponse.errors) || !status) {
      return {
        isMaintenance: true,
        maintenanceMessage:
          "平素よりご利用いただき、誠にありがとうございます。現在、システムメンテナンス実施中のため、サービスをご利用いただくことができません。ご利用の皆様にはご不便をおかけしておりますこと、深くお詫び申し上げます。メンテナンス完了次第、順次サービスを再開いたしますので、今しばらくお待ちくださいますようお願い申し上げます。",
      }
    }

    const nextValue = {
      isMaintenance: status.isMaintenanceModeWeb === true,
      maintenanceMessage: status.maintenanceMessageWeb ?? null,
    }

    maintenanceStatusCache = {
      ...nextValue,
      cachedAt: Date.now(),
    }

    return nextValue
  } catch {
    return {
      isMaintenance: maintenanceStatusCache?.isMaintenance ?? false,
      maintenanceMessage: maintenanceStatusCache?.maintenanceMessage ?? null,
    }
  }
}

/** ($lang) に入ってよい値。それ以外は存在しないページ（/xyz がトップとして 200 を返していた） */
export const loader = async ({
  request,
  params,
  context,
}: LoaderFunctionArgs) => {
  const url = new URL(request.url)

  if (
    url.pathname.startsWith("/build/") ||
    url.pathname.startsWith("/assets/")
  ) {
    return json<RootLoaderData>({
      isMaintenance: false,
      maintenanceMessage: null,
    })
  }

  if (request.method === "GET" || request.method === "HEAD") {
    const localeRedirect = checkLocaleRedirect(request)

    if (localeRedirect !== null) {
      throw redirect(localeRedirect.headers.Location, localeRedirect.status)
    }

    if (
      params.lang !== undefined &&
      params.lang !== "r" &&
      toLocaleFromPathPrefix(params.lang) === null
    ) {
      throw new Response(null, { status: 404 })
    }

    const r18Fallback = toR18FallbackPath(url.pathname, url.search)

    // 行き先はパスだけで決まるので恒久的な転送にする（検索エンジンが元の URL を残さないように）
    if (r18Fallback !== null) {
      throw redirect(r18Fallback, 301)
    }
  }

  // KV の maintenance:site の確認用 cookie があれば、API のメンテナンス表示も出さない（functions/[[path]].ts と同じ）
  const siteMaintenance = await readMaintenanceFlag(
    context.cloudflare?.env,
    SITE_MAINTENANCE_KV_KEY,
  )
  const maintenanceStatus =
    siteMaintenance.enabled && hasMaintenanceBypass(request, siteMaintenance)
      ? defaultRootLoaderData
      : await getMaintenanceStatus()

  if (maintenanceStatus.isMaintenance) {
    return json<RootLoaderData>(maintenanceStatus, {
      status: 503,
      headers: {
        "Cache-Control": "no-store",
        "Retry-After": "300",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
      },
    })
  }

  return json<RootLoaderData>({
    ...maintenanceStatus,
    isMarketHost: isMarketHostname(url.hostname),
    renderedAt: Date.now(),
    layoutHint: getLayoutHint(request),
    gridLayout: getGridLayout(request),
  })
}

/**
 * メンテナンス状態はページを移動するたびに取り直さない（読み込み直したときと、フォーム送信のあとだけ）
 */
export const shouldRevalidate: ShouldRevalidateFunction = ({
  formMethod,
  defaultShouldRevalidate,
}) => {
  if (formMethod && formMethod !== "GET") return defaultShouldRevalidate
  return false
}

export const links: LinksFunction = () => {
  return [
    // 作品画像の置き場所へ先に接続しておく（最初の画像＝LCP の読み込み開始が早くなる）
    { rel: "preconnect", href: RESIZED_IMAGE_ORIGIN },
    { rel: "preconnect", href: "https://files.aipictors.com" },
    // tailwind.cssのロード
    { rel: "stylesheet", href: styles },
  ]
}

/**
 * ページが出せなかったときだけ、題名を付けて検索結果に載らないようにする
 */
export const meta: MetaFunction = ({ error, location }) => {
  if (!error) return []
  const i18n = getLinguiI18n(getPathLocale(location.pathname))
  const isNotFound = isRouteErrorResponse(error) && error.status === 404
  const title = isNotFound
    ? i18n._(msg({ message: "ページが見つかりません", context: "meta" }))
    : i18n._(msg({ message: "うまく表示できませんでした", context: "meta" }))
  return [
    { title: `${title} - Aipictors` },
    { name: "robots", content: "noindex" },
  ]
}

export function ErrorBoundary(): React.ReactNode {
  const error = useRouteError()

  if (isRouteErrorResponse(error) && error.status === 404) {
    return <AppNotFoundPage standalone />
  }

  if (isRouteErrorResponse(error) && 400 < error.status) {
    return (
      <AppErrorPage
        standalone
        status={error.status}
        message={String(error.data)}
      />
    )
  }

  if (error instanceof Error) {
    return <AppErrorPage standalone status={500} message={error.message} />
  }

  return <AppNotFoundPage standalone />
}

function MaintenancePage(props: { message: string | null }): React.ReactNode {
  const { t, i18n } = useLingui()
  // 運営の文（日本語）は、日本語以外の画面では代わりの文にする
  const message = toLocalizedErrorMessage(
    i18n,
    props.message ?? "",
    t`平素よりご利用いただき、誠にありがとうございます。現在、システムメンテナンス実施中のため、サービスをご利用いただくことができません。ご利用の皆様にはご不便をおかけしておりますこと、深くお詫び申し上げます。メンテナンス完了次第、順次サービスを再開いたしますので、今しばらくお待ちくださいますようお願い申し上げます。`,
  )

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0b1220] px-6 py-10 text-center text-slate-200">
      <div className="w-full max-w-[720px]">
        <img
          src="https://assets.aipictors.com/sorrypictorchan.webp"
          alt="maintenance"
          className="mx-auto mb-[18px] block w-full max-w-[360px]"
        />
        <p className="whitespace-pre-wrap text-base leading-[1.7] opacity-95">
          {message}
        </p>
      </div>
    </main>
  )
}

const useRootLoaderData = (): RootLoaderData => {
  return useRouteLoaderData<typeof loader>("root") ?? defaultRootLoaderData
}

type Props = Readonly<{
  children: React.ReactNode
}>

/**
 * https://remix.run/docs/en/main/file-conventions/root#layout-export
 */
export function Layout(props: Props): React.ReactNode {
  const { t } = useLingui()
  const loaderData = useRootLoaderData()

  // 引き継ぎ（hydration）が終わるまでは、サーバーが描画した時刻で経過時間を出す
  if (!isHydrated && typeof loaderData.renderedAt === "number") {
    setRenderNow(loaderData.renderedAt)
  }
  useEffect(() => {
    isHydrated = true
    setRenderNow(null)
  }, [])
  useEffect(() => installWorkThumbnailHints(), [])
  const location = useLocation()
  const navigate = useNavigate()
  const matches = useMatches()
  const [_key, setKey] = useState(
    typeof window !== "undefined" ? location.pathname : "/",
  )

  const [isDraggingFiles, setIsDraggingFiles] = useState(false)
  const dragCounterRef = useRef(0)

  const htmlLang = getPathLocale(location.pathname)
  // 訳のある言語版だけ検索に載せるページ（作品・タグ）は、loader が indexedLocales を返す。hreflang はその言語だけ
  const indexedLocales = matches
    .map((match) =>
      typeof match.data === "object" &&
      match.data !== null &&
      "indexedLocales" in match.data &&
      Array.isArray(match.data.indexedLocales)
        ? match.data.indexedLocales.filter(isSupportedLocale)
        : undefined,
    )
    .findLast((locales) => locales !== undefined)
  const alternateLocaleUrls = buildAlternateLocaleUrls(
    location.pathname,
    loaderData.isMarketHost ? MARKET_ORIGIN : config.siteURL,
    location.search,
    indexedLocales,
  )

  useEffect(() => {
    if (typeof window !== "undefined") {
      setKey(location.pathname)
    }
  }, [location.pathname])

  useEffect(() => {
    if (typeof document === "undefined") return

    const handleDragStart = (event: DragEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return

      if (target.closest("img") !== null) {
        event.preventDefault()
      }
    }

    document.addEventListener("dragstart", handleDragStart, true)
    return () => {
      document.removeEventListener("dragstart", handleDragStart, true)
    }
  }, [])

  useEffect(() => {
    if (typeof document === "undefined") return

    // 投稿画面と編集画面は、その場のドロップゾーンで受ける
    const isInPostFormPage =
      new RegExp(
        String.raw`^\/(${PREFIXED_LOCALE_PATTERN}\/)?(r\/)?new(\/|$)`,
      ).test(location.pathname) ||
      new RegExp(String.raw`^\/r\/${PREFIXED_LOCALE_PATTERN}\/new(\/|$)`).test(
        location.pathname,
      ) ||
      isPostEditPath(location.pathname)

    const getDropTargetPath = (pathname: string) => {
      const segments = pathname.split("/").filter(Boolean)

      const first = segments[0]
      const second = segments[1]

      const prefix = [first, second].find(
        (segment) =>
          toLocaleFromPathPrefix(segment) !== null && segment !== "ja",
      )
      const isSensitive = first === "r" || second === "r"

      if (prefix && isSensitive) {
        if (first === prefix) return `/${prefix}/r/new/image`
        if (first === "r") return `/r/${prefix}/new/image`
      }

      if (prefix) return `/${prefix}/new/image`
      if (isSensitive) return "/r/new/image"
      return "/new/image"
    }

    const isFileDragEvent = (event: DragEvent) => {
      const dataTransfer = event.dataTransfer
      if (!dataTransfer) return false

      // drop 時や一部ブラウザでは files が最も確実
      if (dataTransfer.files && dataTransfer.files.length > 0) {
        return true
      }

      // ブラウザによって types が空/不安定な場合があるので items も見る
      const hasFileItems = Array.from(dataTransfer.items ?? []).some(
        (item) => item.kind === "file",
      )
      if (hasFileItems) return true

      const types = dataTransfer.types
      if (!types) return false

      const typeList = Array.from(types)
      return (
        typeList.includes("Files") ||
        typeList.includes("public.file-url") ||
        typeList.includes("application/x-moz-file")
      )
    }

    const resetDragging = () => {
      dragCounterRef.current = 0
      setIsDraggingFiles(false)
    }

    const handleDragEnter = (event: DragEvent) => {
      if (!isFileDragEvent(event)) return

      if (isInPostFormPage) return

      dragCounterRef.current += 1
      // 領域の中の子の要素へ入るたびに案内が一瞬出ないよう、dragover と同じ判定にする
      setIsDraggingFiles(
        shouldShowFileDropOverlay(dragCounterRef.current, event.target),
      )
    }

    const handleDragLeave = (event: DragEvent) => {
      if (!isFileDragEvent(event)) return

      if (isInPostFormPage) return

      dragCounterRef.current = Math.max(0, dragCounterRef.current - 1)
      if (dragCounterRef.current === 0) {
        setIsDraggingFiles(false)
      }
    }

    const handleDragOver = (event: DragEvent) => {
      if (!isFileDragEvent(event)) return

      // /new配下では投稿UIのdropzoneに任せるが、ブラウザがファイルを開く既定動作は防ぐ
      event.preventDefault()
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "copy"
      }

      if (isInPostFormPage) return

      // スタンプ追加などその場で受け取る領域の上では、投稿画面へ移る案内を出さない
      setIsDraggingFiles(
        shouldShowFileDropOverlay(dragCounterRef.current, event.target),
      )
    }

    const handleDrop = (event: DragEvent) => {
      if (!isFileDragEvent(event)) return

      // その場で受け取る領域へのドロップは、その領域の処理に任せる
      if (isInsideFileDropZone(event.target)) {
        resetDragging()
        return
      }

      if (isInPostFormPage) {
        // 投稿画面側のdropzoneで処理させる（ただしブラウザがファイルを開く挙動は抑止）
        event.preventDefault()
        resetDragging()
        return
      }

      resetDragging()

      const files = Array.from(event.dataTransfer?.files ?? []).filter((f) =>
        f.type.startsWith("image/"),
      )

      if (files.length === 0) return

      // ブラウザがファイルを開いてしまうのを防ぐ
      event.preventDefault()

      // 他のdropハンドラ（各ページ内のdropzone等）と競合しないようにする
      event.stopPropagation()
      ;(
        event as unknown as { stopImmediatePropagation?: () => void }
      ).stopImmediatePropagation?.()

      // 既に投稿画面なら、その場のドロップゾーンに任せる
      if (/\/new\/image($|\?)/.test(location.pathname)) {
        return
      }

      stashDroppedImageFiles(files)

      // dropイベント処理中のDOM更新競合を避けるため、遷移は次tickで行う
      setTimeout(() => {
        navigate(getDropTargetPath(location.pathname))
      }, 0)
    }

    document.addEventListener("dragenter", handleDragEnter, true)
    document.addEventListener("dragleave", handleDragLeave, true)
    document.addEventListener("dragover", handleDragOver, true)
    document.addEventListener("drop", handleDrop, true)
    document.addEventListener("dragend", resetDragging, true)
    document.addEventListener("dragexit", resetDragging, true)
    return () => {
      document.removeEventListener("dragenter", handleDragEnter, true)
      document.removeEventListener("dragleave", handleDragLeave, true)
      document.removeEventListener("dragover", handleDragOver, true)
      document.removeEventListener("drop", handleDrop, true)
      document.removeEventListener("dragend", resetDragging, true)
      document.removeEventListener("dragexit", resetDragging, true)
    }
  }, [location.pathname, navigate])

  // hydration のあとにだけ使う CSS の目印（app/theme.css の .like-base-64）
  useEffect(() => {
    document.documentElement.classList.add("aip-hydrated")
  }, [])

  // メニュー・ヘッダーのアイコンの動き（マウスが外れても最後まで再生する。app/utils/icon-motion.ts）
  useEffect(() => installIconMotion(), [])

  return (
    <html lang={getLocaleConfig(htmlLang).hreflang} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta
          name="viewport"
          content={
            // 本のように読むだけの画面は、ノッチの下まで使って余白を env(safe-area-inset-*) で取る
            /\/posts\/[^/]+\/reader$/.test(location.pathname)
              ? "width=device-width, initial-scale=1, viewport-fit=cover"
              : "width=device-width, initial-scale=1"
          }
        />
        <Meta />
        <script
          // デプロイで古いチャンクが無くなったときに一度だけ再読み込みする
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の短いスクリプト
          dangerouslySetInnerHTML={{
            __html: CHUNK_RELOAD_SCRIPT,
          }}
        />
        <script
          // R2 にまだ無い縮小版の画像を縮小の Worker に切り替える（app/utils/resized-image-url.ts）。<img> より前に置く
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の短いスクリプト
          dangerouslySetInnerHTML={{ __html: RESIZED_IMAGE_FALLBACK_SCRIPT }}
        />
        <script
          // ヘッダーのアイコンを描画前に決める（app/utils/header-user-snapshot.ts）
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の短いスクリプト
          dangerouslySetInnerHTML={{ __html: HEADER_USER_INLINE_SCRIPT }}
        />
        {new RegExp(
          String.raw`^(?:\/${LOCALE_PREFIX_PATTERN})?\/generation\/?$`,
        ).test(location.pathname) && (
          <script
            // はじめての人は /generation/home へ（HEADER_USER_INLINE_SCRIPT の data-aip-auth を見るのでその後に置く）。
            // 本文に置くと、移るまでに <head> の埋め込み CSS（約 70KB）を読み終える必要があった
            // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の短いスクリプト
            dangerouslySetInnerHTML={{
              __html: GENERATION_ENTRY_REDIRECT_SCRIPT,
            }}
          />
        )}
        <script
          // PC のサイドバーをたたんでいる人の余白を描画前に決める（app/utils/sidebar-state.ts）
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の短いスクリプト
          dangerouslySetInnerHTML={{ __html: SIDEBAR_STATE_INLINE_SCRIPT }}
        />
        <script
          // R18 トップの「前回の続きから」の帯の場所を描画前に取る（app/utils/sensitive-new-works-progress.ts）
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の短いスクリプト
          dangerouslySetInnerHTML={{ __html: CONTINUE_BANNER_INLINE_SCRIPT }}
        />
        <script
          // 最近サブスクだった人には広告などの枠を描画前から出さない（app/utils/ad-free-state.ts）
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の短いスクリプト
          dangerouslySetInnerHTML={{ __html: AD_FREE_INLINE_SCRIPT }}
        />
        <script
          // ヘッダーの「全年齢 / R18」の選択を描画前に決める（app/utils/content-mode.ts）
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の短いスクリプト
          dangerouslySetInnerHTML={{ __html: CONTENT_MODE_INLINE_SCRIPT }}
        />
        <script
          // 一覧のいいね数を隠す設定を描画前に反映する（app/utils/list-like-count-preference.ts）
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の短いスクリプト
          dangerouslySetInnerHTML={{ __html: LIST_LIKE_COUNT_INLINE_SCRIPT }}
        />
        <script
          // 最初のページ表示を数える（hydration を待たない。app/utils/page-view.ts）
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の短いスクリプト
          dangerouslySetInnerHTML={{ __html: PAGE_VIEW_INLINE_SCRIPT }}
        />
        <style
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の短いスタイル
          dangerouslySetInnerHTML={{ __html: HEADER_USER_INLINE_STYLE }}
        />
        {/* R18 のページは検索エンジンのセーフサーチで正しく扱われるようにする */}
        {new RegExp(
          String.raw`^(?:\/${PREFIXED_LOCALE_PATTERN})?\/r(?:\/|$)`,
        ).test(location.pathname) && <meta name="rating" content="adult" />}
        <link rel="canonical" href={alternateLocaleUrls.canonical} />
        <meta property="og:url" content={alternateLocaleUrls.canonical} />
        {location.pathname === buildLocalePath(htmlLang, "/") &&
          !loaderData.isMarketHost && (
            <script
              type="application/ld+json"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の構造化データ
              dangerouslySetInnerHTML={{
                __html: serializeJsonLd(createSiteJsonLd(htmlLang)),
              }}
            />
          )}
        {alternateLocaleUrls.hasLocaleAlternates && (
          <>
            {alternateLocaleUrls.alternates.map((alternate) => (
              <link
                key={alternate.hreflang}
                rel="alternate"
                hrefLang={alternate.hreflang}
                href={alternate.href}
              />
            ))}
          </>
        )}
        {loaderData.isMaintenance && (
          <>
            <title>{t`メンテナンス中 | Aipictors`}</title>
            <meta name="robots" content="noindex,nofollow,noarchive" />
          </>
        )}
        <style
          // 配信時に、このページで使う tailwind.css のルールが入る（app/lib/critical-css.ts）。
          // hydration では中身を突き合わせないので、ブラウザ側は空のままでよい
          data-critical-css=""
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 配信時に埋めるための空の要素
          dangerouslySetInnerHTML={{ __html: "" }}
        />
        {loaderData.layoutHint === "desktop" && (
          // PC の一覧（行の高さをそろえる並べ方）は、HTML を途中まで読んだ時点で描画すると
          // 後から届いた作品で前の行の幅が変わり、画面がずれていた（CLS）。本文の最後まで読んでから描画する
          <link rel="expect" href="#main-content-end" blocking="render" />
        )}
        <Links />
      </head>
      <body
        className={cn("margin-0 min-h-screen font-sans antialiased")}
        style={{ margin: "0 !important" }}
      >
        {/* 作品カードのハートの図形（各カードは <use> で参照する。app/components/heart-glyph.tsx） */}
        <HeartGlyphSprite />
        <ThemeProvider
          defaultTheme={"system"}
          themes={[
            "system",
            "dark",
            "light",
            "light-gray",
            "dark-gray",
            "light-red",
            "dark-red",
            "light-pink",
            "dark-pink",
            "light-orange",
            "dark-orange",
            "light-green",
            "dark-green",
            "light-blue",
            "dark-blue",
            "light-yellow",
            "dark-yellow",
            "light-violet",
            "dark-violet",
          ]}
          enableSystem
          enableColorScheme
          disableTransitionOnChange
          attribute="data-theme"
          storageKey="aipictors-theme"
        >
          {" "}
          <LinguiProvider locale={htmlLang}>
            <ContextProviders>
              <PhotoProvider maskOpacity={0.7}>{props.children}</PhotoProvider>
            </ContextProviders>
          </LinguiProvider>
        </ThemeProvider>

        {isDraggingFiles && (
          <div className="pointer-events-none fixed inset-0 z-[200]">
            <div className="absolute inset-0 bg-clear-bright-blue opacity-20" />
            <div className="absolute inset-0 flex items-center justify-center">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-20 w-20 text-white opacity-90"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 5v14" />
                <path d="M5 12h14" />
              </svg>
            </div>
          </div>
        )}

        <Toaster
          // 読み上げの名前（既定は英語の Notifications。日本語の画面は今のまま）
          containerAriaLabel={
            htmlLang === DEFAULT_LOCALE
              ? undefined
              : getLinguiI18n(htmlLang)._(msg`通知`)
          }
        />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

/**
 * 英語で見ている人を、サーバーの転送や書き換えていないリンクで日本語に戻さない。
 * 言語の切り替えでは先に cookie を ja にするので、ここでは戻さない
 */
function KeepEnglishLocale(): null {
  const { pathname, search, hash } = useLocation()
  const navigate = useNavigate()
  const previousLocaleRef = useRef(getPathLocale(pathname))

  useEffect(() => {
    const locale = getPathLocale(pathname)
    if (
      previousLocaleRef.current !== DEFAULT_LOCALE &&
      locale === DEFAULT_LOCALE &&
      !/(?:^|;\s*)locale=ja(?:;|$)/.test(document.cookie) &&
      toLocalePathname(previousLocaleRef.current, pathname) !== pathname
    ) {
      navigate(
        `${toLocalePathname(previousLocaleRef.current, pathname)}${search}${hash}`,
        {
          replace: true,
        },
      )
      return
    }
    previousLocaleRef.current = locale
  }, [pathname, search, hash, navigate])

  return null
}

export default function App(): React.ReactNode {
  const loaderData = useRootLoaderData()
  const [isMounted, setIsMounted] = useState(false)

  // クライアントサイドのみでパフォーマンス監視を有効にする
  useEffect(() => {
    setIsMounted(true)
    replayPendingClick()
    replayPendingLogin()
  }, [])

  if (loaderData.isMaintenance) {
    return <MaintenancePage message={loaderData.maintenanceMessage} />
  }

  return (
    <>
      <Outlet />
      <KeepEnglishLocale />
      {isMounted && (
        <Suspense fallback={null}>
          <LocaleSuggestion />
        </Suspense>
      )}
      <PageViewTracker />
      <ContentModeGuard />
      {/* SSR時は非表示、クライアントサイドでのみ表示 */}
      {isMounted && (
        <>
          <Suspense fallback={null}>
            <AppAnalytics />
          </Suspense>
          <Suspense fallback={null}>
            <AppClarity />
          </Suspense>
          <Suspense fallback={null}>
            <PerformanceMonitor />
          </Suspense>
          <Suspense fallback={null}>
            <AchievementWatcher />
          </Suspense>
          <Suspense fallback={null}>
            <ReferralWatcher />
          </Suspense>
          <Suspense fallback={null}>
            <AccountPauseWatcher />
          </Suspense>
          <NewYearGate />
          <Suspense fallback={null}>
            <NewYearGiftWatcher />
          </Suspense>
        </>
      )}
      <ProgressBar />
    </>
  )
}

/**
 * 2027 年の年越し: 0:00 の 5 分前になったら（それまで開いたままのページでも）カウントダウンの部品を読み込む
 */
function NewYearGate(): React.ReactNode {
  const [isNear, setIsNear] = useState(false)

  useEffect(() => {
    if (getPreviewSeconds(window.location.search) !== null) {
      setIsNear(true)
      return
    }
    const remaining = NEW_YEAR_AT - Date.now()
    if (remaining < -NEW_YEAR_LEAD_MS) return
    // 時計を合わせる通信が同じ瞬間に集まらないように散らす
    const delay = remaining - NEW_YEAR_LEAD_MS + Math.random() * 120_000
    const timer = setTimeout(() => setIsNear(true), Math.max(0, delay))
    return () => clearTimeout(timer)
  }, [])

  if (!isNear) return null
  return (
    <Suspense fallback={null}>
      <NewYearCountdown />
    </Suspense>
  )
}

/**
 * サイト内の移動でのページ表示を数える（最初の表示は HTML のスクリプトが数えている）。操作の記録にも前のページの種類つきで残す
 */
function PageViewTracker(): null {
  const { pathname } = useLocation()
  const previousPathRef = useRef<string | null>(null)

  useEffect(() => {
    startEventLog()
    // 表示のずれ（CLS）の原因の記録。間引きで選ばれたセッションだけ、読み込みが落ち着いてから web-vitals を読む
    // （layout-shift は buffered で拾うので、遅く始めても読み込み中のずれも入る）
    if (navigator.webdriver !== true && isSampledSession(currentSessionId())) {
      runAfterLoadIdle(() => {
        import("~/utils/cls-observer")
          .then((mod) => mod.startClsObserver())
          .catch(() => {})
      })
    }
    // 押しても何も起きなかったクリック（dead_click）の記録。間引きで選ばれたセッションだけ
    if (
      navigator.webdriver !== true &&
      isDeadClickSampledSession(currentSessionId())
    ) {
      runAfterLoadIdle(startDeadClickObserver)
    }
  }, [])

  useEffect(() => {
    noteClsRoute(pathname)
    if (
      previousPathRef.current !== null &&
      previousPathRef.current !== pathname
    ) {
      trackPageView("internal", pathname)
      logPageView(classifyPath(previousPathRef.current))
    }
    previousPathRef.current = pathname
  }, [pathname])

  return null
}
