import { useCallback, useSyncExternalStore } from "react"

/** タグページで作品を押したときの開き方（ダイアログ／作品ページへ移動） */
export type TagWorkOpenMode = "dialog" | "page"

const STORAGE_KEY = "tag-work-open-mode"

const listeners = new Set<() => void>()

const subscribe = (onChange: () => void) => {
  listeners.add(onChange)
  return () => {
    listeners.delete(onChange)
  }
}

const readStored = (): TagWorkOpenMode | null => {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return value === "dialog" || value === "page" ? value : null
  } catch {
    return null
  }
}

/**
 * タグページの作品の開き方と、その切り替え（全年齢・R18 のタグページで共通の設定）。
 * 選んでいない人の既定は R18 がダイアログ、全年齢が作品ページ
 */
export const useTagWorkOpenMode = (defaultMode: TagWorkOpenMode) => {
  const stored = useSyncExternalStore(subscribe, readStored, () => null)
  const openMode = stored ?? defaultMode

  const setOpenMode = useCallback((value: TagWorkOpenMode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, value)
    } catch {
      // 保存できない環境でも、この画面では切り替える
    }
    for (const listener of listeners) listener()
  }, [])

  return { openMode, setOpenMode }
}
