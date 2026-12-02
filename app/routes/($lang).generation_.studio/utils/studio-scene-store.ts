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
const IMAGE_STORE = "drawing-images"
const MAX_RECORDS = 200
const UPDATED_EVENT = "studio:task-scenes-updated"
export const studioRestoreRequestKey = "aipictors:studio:restore-task-scene"
/** 履歴の「もっとポーズ通りに」: 復元するシーンの nanoid と一緒に置く印（復元のあと、忠実さを上げて再生成する） */
export const studioRetryFaithfulKey = "aipictors:studio:retry-faithful"

const openDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("indexedDB unavailable"))
      return
    }
    const request = indexedDB.open(DB_NAME, 2)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "nanoid" })
      }
      if (!db.objectStoreNames.contains(IMAGE_STORE)) {
        db.createObjectStore(IMAGE_STORE, { keyPath: "id" })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

const run = async <T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
  storeName = STORE,
): Promise<T> => {
  const db = await openDb()
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(
        db.transaction(storeName, mode).objectStore(storeName),
      )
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

/**
 * 描画に差し込んだ写真の中身（縮小した WebP の data URL）。シーンには ID だけ入れる
 */
const drawingImageSources = new Map<string, string>()

export const getCachedDrawingImage = (id: string) =>
  drawingImageSources.get(id) ?? null

/** 写真を保存する。容量が足りないなどで書けなければ false */
export const putDrawingImage = async (
  id: string,
  src: string,
): Promise<boolean> => {
  try {
    await run(
      "readwrite",
      (store) => store.put({ id, src, savedAt: Date.now() }),
      IMAGE_STORE,
    )
    drawingImageSources.set(id, src)
    return true
  } catch {
    return false
  }
}

/** 写真の中身を取り出す（メモリに無ければ IndexedDB から。無ければ null） */
export const loadDrawingImage = async (id: string): Promise<string | null> => {
  const cached = drawingImageSources.get(id)
  if (cached !== undefined) return cached
  try {
    const record = await run<{ src: string } | undefined>(
      "readonly",
      (store) => store.get(id),
      IMAGE_STORE,
    )
    if (record === undefined) return null
    drawingImageSources.set(id, record.src)
    return record.src
  } catch {
    return null
  }
}

/** 写真の中身（サムネ表示用） */
export function useDrawingImageSrc(id: string) {
  const [src, setSrc] = useState<string | null>(() => getCachedDrawingImage(id))
  useEffect(() => {
    let isActive = true
    void loadDrawingImage(id).then((value) => {
      if (isActive) setSrc(value)
    })
    return () => {
      isActive = false
    }
  }, [id])
  return src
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
      resolve(
        webp.startsWith("data:image/webp")
          ? webp
          : canvas.toDataURL("image/jpeg", 0.7),
      )
    }
    image.onerror = () => resolve(null)
    image.src = dataUrl
  })
