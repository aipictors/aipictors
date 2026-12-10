import { useLingui } from "@lingui/react"
import { useCallback, useEffect, useSyncExternalStore } from "react"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import {
  type ApproxCurrency,
  toApproxPriceText,
  USD_APPROX,
} from "~/utils/approx-local-price"

/**
 * 料金の目安を、見ている人の国の通貨で出す（例: about €2.9）。日本語の表示では使わない（円だけ）。
 *
 * ページの HTML は全世界で共有してキャッシュしているので、サーバーの描画と最初の表示は米ドルの目安にし、
 * 表示のあとで /api/approx-currency から国の通貨を取って差し替える。
 * 取った通貨は端末に半日覚えておき、次のページからは最初から（描画の直後に）その通貨で出す
 */

const STORAGE_KEY = "aipictors:approx-currency:v1"
const STORAGE_TTL_MS = 12 * 60 * 60 * 1000

let current: ApproxCurrency = USD_APPROX
let loaded = false
let loading: Promise<void> | null = null
const listeners = new Set<() => void>()

const isApproxCurrency = (value: unknown): value is ApproxCurrency =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as ApproxCurrency).currency === "string" &&
  /^[A-Z]{3}$/.test((value as ApproxCurrency).currency) &&
  typeof (value as ApproxCurrency).rate === "number" &&
  (value as ApproxCurrency).rate > 0

const setCurrent = (next: ApproxCurrency) => {
  if (next.currency === current.currency && next.rate === current.rate) return
  current = next
  for (const listener of listeners) listener()
}

/** 開発中の国の差し替え（?__country=DE）。本番の API は無視する */
const getCountryOverride = () =>
  typeof window === "undefined"
    ? null
    : new URLSearchParams(window.location.search).get("__country")

const readStored = (): ApproxCurrency | null => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === null) return null
    const value = JSON.parse(raw) as ApproxCurrency & { savedAt?: number }
    if (
      !isApproxCurrency(value) ||
      typeof value.savedAt !== "number" ||
      Date.now() - value.savedAt > STORAGE_TTL_MS
    ) {
      return null
    }
    return { currency: value.currency, rate: value.rate }
  } catch {
    return null
  }
}

const loadApproxCurrency = () => {
  if (loaded || loading !== null || typeof window === "undefined") return
  const override = getCountryOverride()
  if (override === null) {
    const stored = readStored()
    if (stored !== null) {
      loaded = true
      setCurrent(stored)
      return
    }
  }
  const query =
    override === null ? "" : `?country=${encodeURIComponent(override)}`
  loading = fetch(`/api/approx-currency${query}`)
    .then((response) => (response.ok ? response.json() : null))
    .then((body: unknown) => {
      if (!isApproxCurrency(body)) return
      const next = { currency: body.currency, rate: body.rate }
      loaded = true
      setCurrent(next)
      if (override === null) {
        try {
          window.localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ ...next, savedAt: Date.now() }),
          )
        } catch {}
      }
    })
    .catch(() => {})
    .finally(() => {
      loading = null
    })
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const getSnapshot = () => current
const getServerSnapshot = () => USD_APPROX

/** 今の目安の通貨（サーバーの描画と、取れるまでは米ドル） */
export const useApproxCurrency = (): ApproxCurrency => {
  const { i18n } = useLingui()
  const isDefaultLocale = i18n.locale === DEFAULT_LOCALE
  useEffect(() => {
    // 日本語の表示では目安を出さないので、通貨も取りに行かない
    if (!isDefaultLocale) loadApproxCurrency()
  }, [isDefaultLocale])
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

/**
 * 円の額を、見ている人の国の通貨の目安の文にする関数を返す（英語は「about €2.9」、ほかの言語は「≈ 2,9 €」）
 */
export const useApproxPriceText = () => {
  const approx = useApproxCurrency()
  return useCallback(
    (yen: number, locale?: string) => toApproxPriceText(yen, approx, locale),
    [approx],
  )
}
