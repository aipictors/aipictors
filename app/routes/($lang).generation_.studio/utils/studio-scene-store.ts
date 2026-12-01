import { useEffect, useState } from "react"

/**
 * 生成したタスクと、そのときの 3D シーン（JSON）・サムネを、このブラウザ（IndexedDB）に残す。
 * localStorage は容量が小さいので使わない。サーバーには保存しない
 */
export type StudioTaskScene = {
  /** 生成タスクの nanoid */
  nanoid: string
  createdAt: number
  /** StudioScene の JSON */
  sceneJson: string
  /** 小さい WebP/JPEG の data URL（数十 KB 以下） */
  thumbnail: string | null
}

const DB_NAME = "aipictors-studio"
const STORE = "task-scenes"
const MAX_RECORDS = 200
const UPDATED_EVENT = "studio:task-scenes-updated"
export const studioRestoreRequestKey = "aipictors:studio:restore-task-scene"

const openDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("indexedDB unavailable"))
      return
    }
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: "nanoid" })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

const run = async <T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> => {
  const db = await openDb()
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(db.transaction(STORE, mode).objectStore(STORE))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}

export const listStudioTaskScenes = async (): Promise<StudioTaskScene[]> => {
  try {
    const all = await run<StudioTaskScene[]>("readonly", (store) =>
      store.getAll(),
    )
    return all.sort((a, b) => b.createdAt - a.createdAt)
  } catch {
    return []
  }
}

export const getStudioTaskScene = async (nanoid: string) => {
  try {
    return (
      (await run<StudioTaskScene | undefined>("readonly", (store) =>
        store.get(nanoid),
      )) ?? null
    )
  } catch {
    return null
  }
}

/** 取り出せなかった・容量が足りないときは false（生成には影響させない） */
export const saveStudioTaskScenes = async (
  nanoids: string[],
  scene: { sceneJson: string; thumbnail: string | null },
): Promise<boolean> => {
  try {
    const createdAt = Date.now()
    for (const nanoid of nanoids) {
      await run("readwrite", (store) =>
        store.put({ nanoid, createdAt, ...scene } satisfies StudioTaskScene),
      )
    }
    const all = await listStudioTaskScenes()
    for (const old of all.slice(MAX_RECORDS)) {
      await run("readwrite", (store) => store.delete(old.nanoid))
    }
    window.dispatchEvent(new Event(UPDATED_EVENT))
    return true
  } catch {
    return false
  }
}

export const deleteStudioTaskScene = async (nanoid: string) => {
  try {
    await run("readwrite", (store) => store.delete(nanoid))
    window.dispatchEvent(new Event(UPDATED_EVENT))
  } catch {
    // noop
  }
}

// カードごとに IndexedDB を読まないよう、全部まとめて 1 回だけ読んで共有する
let cache: Map<string, StudioTaskScene> | null = null
let isLoading = false
const listeners = new Set<(scenes: Map<string, StudioTaskScene>) => void>()

const refreshCache = () => {
  if (isLoading) return
  isLoading = true
  void listStudioTaskScenes().then((list) => {
    isLoading = false
    cache = new Map(list.map((scene) => [scene.nanoid, scene]))
    for (const listener of listeners) listener(cache)
  })
}

if (typeof window !== "undefined") {
  window.addEventListener(UPDATED_EVENT, refreshCache)
}

/** タスク nanoid → 保存したシーン（更新があれば取り直す） */
export function useStudioTaskScenes() {
  const [scenes, setScenes] = useState<Map<string, StudioTaskScene>>(
    () => cache ?? new Map(),
  )
  useEffect(() => {
    listeners.add(setScenes)
    if (cache === null) refreshCache()
    else setScenes(cache)
    return () => {
      listeners.delete(setScenes)
    }
  }, [])
  return scenes
}

/** 3D ビューの画像（PNG の data URL）を、小さい WebP の data URL にする */
export const toSceneThumbnail = (
  dataUrl: string,
  width = 200,
): Promise<string | null> =>
  new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement("canvas")
      canvas.width = width
      canvas.height = Math.max(
        1,
        Math.round((width * image.height) / Math.max(1, image.width)),
      )
      const ctx = canvas.getContext("2d")
      if (ctx === null) {
        resolve(null)
        return
      }
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      const webp = canvas.toDataURL("image/webp", 0.7)
      resolve(webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.7))
    }
    image.onerror = () => resolve(null)
    image.src = dataUrl
  })
