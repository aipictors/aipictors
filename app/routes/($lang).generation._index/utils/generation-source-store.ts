import { useEffect, useState } from "react"

/**
 * 生成したタスクごとに、元にした画像（ControlNet・img2img）の小さい版をこのブラウザ（IndexedDB）に残す。
 * サーバーの履歴には ControlNet 画像の場所が残らないため、履歴の詳細で見せる用。サーバーには送らない
 */
export type GenerationSourceItem = {
  kind: "controlnet" | "depth" | "i2i"
  /** 前処理（骨格・線画など）。分からなければ null */
  module: string | null
  weight: number | null
  /** i2i の変更度 */
  strength: number | null
  /** 長辺 512px の WebP の data URL。作れなければ null */
  thumbnail: string | null
  /** アップロード済みの元画像 URL（あれば） */
  url: string | null
}

export type GenerationSourceRecord = {
  nanoid: string
  createdAt: number
  items: GenerationSourceItem[]
}

const DB_NAME = "aipictors-generation-sources"
const STORE = "sources"
const MAX_RECORDS = 200
const UPDATED_EVENT = "generation:sources-updated"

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

/** 長辺 maxSide px の WebP（作れなければ JPEG）。読めなければ null */
export const toSourceThumbnail = (
  dataUrl: string,
  maxSide = 512,
): Promise<string | null> =>
  new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      const scale = Math.min(
        1,
        maxSide / Math.max(1, image.width, image.height),
      )
      const canvas = document.createElement("canvas")
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      const ctx = canvas.getContext("2d")
      if (ctx === null) {
        resolve(null)
        return
      }
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      const webp = canvas.toDataURL("image/webp", 0.8)
      resolve(
        webp.startsWith("data:image/webp")
          ? webp
          : canvas.toDataURL("image/jpeg", 0.8),
      )
    }
    image.onerror = () => resolve(null)
    image.src = dataUrl
  })

/** 容量が足りないなどで書けなければ false（生成には影響させない） */
export const saveGenerationSources = async (
  nanoids: string[],
  items: GenerationSourceItem[],
): Promise<boolean> => {
  if (items.length === 0 || nanoids.length === 0) return true
  try {
    const createdAt = Date.now()
    for (const nanoid of nanoids) {
      await run("readwrite", (store) =>
        store.put({ nanoid, createdAt, items } satisfies GenerationSourceRecord),
      )
    }
    const all = await run<GenerationSourceRecord[]>("readonly", (store) =>
      store.getAll(),
    )
    all.sort((a, b) => b.createdAt - a.createdAt)
    for (const old of all.slice(MAX_RECORDS)) {
      await run("readwrite", (store) => store.delete(old.nanoid))
    }
    window.dispatchEvent(new CustomEvent(UPDATED_EVENT))
    return true
  } catch {
    return false
  }
}

export const getGenerationSources = async (nanoid: string) => {
  try {
    return (
      (await run<GenerationSourceRecord | undefined>("readonly", (store) =>
        store.get(nanoid),
      )) ?? null
    )
  } catch {
    return null
  }
}

/** タスク nanoid → 端末内に残した元画像（無ければ null） */
export function useGenerationSources(nanoid: string) {
  const [record, setRecord] = useState<GenerationSourceRecord | null>(null)
  useEffect(() => {
    let alive = true
    const load = () =>
      void getGenerationSources(nanoid).then((value) => {
        if (alive) setRecord(value)
      })
    load()
    window.addEventListener(UPDATED_EVENT, load)
    return () => {
      alive = false
      window.removeEventListener(UPDATED_EVENT, load)
    }
  }, [nanoid])
  return record
}
