import { useSyncExternalStore } from "react"

const STORAGE_KEY = "aipictors:video-search-preview"
const EVENT_NAME = "aipictors:video-search-preview-change"

/**
 * 一覧の動画のプレビュー（PC はマウスを乗せたとき、スマホは画面の真ん中に来たとき）を流すか。
 * 既定は流す。この端末に記憶する。動きを減らす設定・データ節約の設定の人は既定で止める
 */
const readPreviewEnabled = () => {
  if (typeof window === "undefined") return true
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === "on") return true
    if (saved === "off") return false
  } catch {
    // 保存できない環境は既定どおり
  }
  const prefersReducedMotion = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)",
  ).matches
  const saveData = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection?.saveData
  return !(prefersReducedMotion || saveData)
}

export const setVideoPreviewEnabled = (enabled: boolean) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off")
  } catch {
    // 保存できなくても今の画面では切り替える
  }
  window.dispatchEvent(new Event(EVENT_NAME))
}

const subscribe = (callback: () => void) => {
  window.addEventListener(EVENT_NAME, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENT_NAME, callback)
    window.removeEventListener("storage", callback)
  }
}

/** サーバーでは「流す」として描き、ブラウザで設定を読む */
export const useVideoPreviewEnabled = () =>
  useSyncExternalStore(subscribe, readPreviewEnabled, () => true)
