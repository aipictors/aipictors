import { CATALOG_LOCALES, type SupportedLocale } from "~/i18n/locales"
import { hasCatalog, setCatalog } from "~/i18n/runtime"

/**
 * 翻訳ファイルの URL（ビルドで /assets/<名前>-<ハッシュ>.json に出す。中身が変わると URL も変わるので長くキャッシュできる）。
 * Worker に同梱すると起動のたびに全言語分を読み込むので、静的ファイルとして置き、使う言語の分だけ取りに行く
 */
const CATALOG_URLS = import.meta.glob<string>("./catalogs/*.json", {
  query: "?url",
  import: "default",
  eager: true,
})

export const getCatalogUrl = (locale: SupportedLocale): string | null =>
  CATALOG_LOCALES.includes(locale)
    ? (CATALOG_URLS[`./catalogs/${locale}.json`] ?? null)
    : null

/** 翻訳ファイルを読む必要がある言語か（日本語・英語はコードの文を使う） */
export const needsCatalog = (locale: SupportedLocale) =>
  getCatalogUrl(locale) !== null && !hasCatalog(locale)

export type AssetFetcher = { fetch: (request: Request) => Promise<Response> }

const pending = new Map<SupportedLocale, Promise<void>>()

/**
 * 翻訳ファイルを読み込む（同じ言語は 1 回だけ）。失敗したときは読まないまま（英語で出る）
 *
 * - origin: 相対 URL を解決する元（サーバーではリクエストの URL）
 * - assets: Worker の静的ファイル（wrangler.toml の assets.binding）。あればインターネットを通らずに読む
 */
export const loadCatalog = (
  locale: SupportedLocale,
  options: { origin?: string; assets?: AssetFetcher | null } = {},
): Promise<void> => {
  const url = getCatalogUrl(locale)
  if (url === null || hasCatalog(locale)) return Promise.resolve()
  const running = pending.get(locale)
  if (running) return running
  const task = (async () => {
    try {
      const absolute = new URL(url, options.origin ?? globalThis.location?.href)
      const response =
        options.assets && !url.startsWith("data:")
          ? await options.assets.fetch(new Request(absolute))
          : await fetch(absolute)
      if (!response.ok) return
      const catalog: unknown = await response.json()
      if (catalog !== null && typeof catalog === "object") {
        setCatalog(locale, catalog as Record<string, string>)
      }
    } catch (error) {
      console.error("翻訳ファイルを読めませんでした", locale, error)
    } finally {
      pending.delete(locale)
    }
  })()
  pending.set(locale, task)
  return task
}
