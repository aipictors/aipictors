import { useSyncExternalStore } from "react"

/**
 * マーケットで R-18 を出すか（端末に保存）。年齢確認で「はい」なら最初から R-18 も出す（all）、「いいえ」なら全年齢だけ（safe）
 */
export type MarketRatingMode = "all" | "safe"

const MODE_KEY = "aipictors.marketRating"
/** www の年齢確認と同じキー（「次回から確認しない」） */
export const AGE_CONFIRMED_KEY = "ageConfirmed"
export const AGE_CONFIRMED_SESSION_KEY = "ageConfirmedSession"
const MODE_EVENT = "aipictors:market-rating"

export const readMarketRatingMode = (): MarketRatingMode => {
  try {
    return localStorage.getItem(MODE_KEY) === "safe" ? "safe" : "all"
  } catch {
    return "all"
  }
}

export const writeMarketRatingMode = (mode: MarketRatingMode) => {
  try {
    localStorage.setItem(MODE_KEY, mode)
  } catch {
    // 保存できない環境では、このページの間だけ
  }
  window.dispatchEvent(new Event(MODE_EVENT))
}

export const readIsAgeConfirmed = () => {
  try {
    return (
      localStorage.getItem(AGE_CONFIRMED_KEY) === "true" ||
      sessionStorage.getItem(AGE_CONFIRMED_SESSION_KEY) === "true"
    )
  } catch {
    return false
  }
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange)
  window.addEventListener(MODE_EVENT, onChange)
  return () => {
    window.removeEventListener("storage", onChange)
    window.removeEventListener(MODE_EVENT, onChange)
  }
}

/** 今の表示（全年齢だけにしているか）。サーバーの描画では R-18 も含めて出す（年齢確認の画面で隠れている） */
export function useMarketRatingMode(): MarketRatingMode {
  return useSyncExternalStore(subscribe, readMarketRatingMode, () => "all")
}

export const notifyAgeConfirmed = () =>
  window.dispatchEvent(new Event(MODE_EVENT))

export function useIsAgeConfirmed(): boolean {
  return useSyncExternalStore(subscribe, readIsAgeConfirmed, () => false)
}

/** 一覧に出してよい商品か */
export const isVisibleInMode = (
  rating: string,
  mode: MarketRatingMode,
): boolean => mode === "all" || (rating !== "R18" && rating !== "R18G")
