import { useLingui } from "@lingui/react"
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import {
  type ApproxCurrency,
  toApproxPriceText,
  toLocalPriceText,
  USD_APPROX,
} from "~/utils/approx-local-price"

/**
 * 料金の目安を、見ている人の国の通貨で出す（例: about €2.9）。日本語の表示では使わない（円だけ）。
 *
 * ページの HTML は全世界で共有してキャッシュしているので、サーバーの描画と最初の表示は米ドルの目安にし、
 * 表示のあとで /api/approx-currency から国の通貨を取って差し替える。
 * 取った通貨は端末に半日覚えておき、次のページからは最初から（描画の直後に）その通貨で出す。
 * Adaptive Pricing の対象の国（isLocal）では、円を出さずに現地通貨だけで料金を見せる（useLocalPrice）
 */

/** 目安の通貨と、現地通貨だけで料金を見せる国か */
type ApproxState = ApproxCurrency & { isLocal: boolean }

const USD_STATE: ApproxState = { ...USD_APPROX, isLocal: false }

const STORAGE_KEY = "aipictors:approx-currency:v2"
const STORAGE_TTL_MS = 12 * 60 * 60 * 1000

let current: ApproxState = USD_STATE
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

const toState = (
  value: ApproxCurrency & { isLocal?: unknown },
): ApproxState => ({
  currency: value.currency,
  rate: value.rate,
  isLocal: value.isLocal === true,
})

const setCurrent = (next: ApproxState) => {
  if (
    next.currency === current.currency &&
    next.rate === current.rate &&
    next.isLocal === current.isLocal
  ) {
    return
  }
  current = next
  for (const listener of listeners) listener()
}

/** 開発中の国の差し替え（?__country=DE）。本番の API は無視する */
const getCountryOverride = () =>
  typeof window === "undefined"
    ? null
    : new URLSearchParams(window.location.search).get("__country")

const readStored = (): ApproxState | null => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === null) return null
    const value = JSON.parse(raw) as ApproxCurrency & {
      savedAt?: number
      isLocal?: unknown
    }
    if (
      !isApproxCurrency(value) ||
      typeof value.savedAt !== "number" ||
      Date.now() - value.savedAt > STORAGE_TTL_MS
    ) {
      return null
    }
    return toState(value)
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
      const next = toState(body)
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
const getServerSnapshot = () => USD_STATE

/** 今の目安の通貨（サーバーの描画と、取れるまでは米ドル） */
export const useApproxCurrency = (): ApproxState => {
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

/**
 * 料金の出し方（円か現地通貨か）をまとめたもの。
 * - isLocalOnly: 日本語以外の表示で、Adaptive Pricing の対象の国。円は出さずに現地通貨だけ（目安は添えない）
 * - price(yen): その人に見せる金額（現地通貨だけの国は「€2.9」、ほかは「¥480」）
 * - approx(yen): 円の横に添える目安（日本語の表示と現地通貨だけの国では空）
 */
export const useLocalPrice = () => {
  const { i18n } = useLingui()
  const approx = useApproxCurrency()
  const locale = i18n.locale
  const isDefaultLocale = locale === DEFAULT_LOCALE
  const isLocalOnly = !isDefaultLocale && approx.isLocal
  return useMemo(
    () => ({
      isLocalOnly,
      price: (yen: number) =>
        isLocalOnly
          ? toLocalPriceText(yen, approx, locale)
          : `¥${yen.toLocaleString("en-US")}`,
      approx: (yen: number) =>
        isDefaultLocale || isLocalOnly
          ? ""
          : toApproxPriceText(yen, approx, locale),
    }),
    [approx, isDefaultLocale, isLocalOnly, locale],
  )
}
