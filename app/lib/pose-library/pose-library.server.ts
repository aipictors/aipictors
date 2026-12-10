import { listPoseSitemapPages } from "~/lib/pose-library/pose-library-pages"
import { POSE_LIBRARY_PATH } from "~/lib/pose-library/pose-library-paths"
import { getServerEnvValue } from "~/lib/server/env.server"
import {
  decodeStudioPoseIndex,
  type StudioPoseIndexEntry,
  type StudioPoseManifest,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-library-data"
import { studioPoseLibraryManifestUrl } from "~/routes/($lang).generation_.studio/utils/studio-pose-library-manifest-url"

/**
 * ポーズ一覧ページの loader が R2 のポーズ集を読む（3D スタジオと同じファイル）。
 * ファイル名にハッシュが付いているので、Cloudflare の拠点で 1 日持たせ、同じ isolate ではメモリに持つ。
 * POSE_LIBRARY_MANIFEST_URL（環境変数）で manifest の場所を変えられる（手元の確認用）
 */

const edgeCacheSeconds = 60 * 60 * 24
const timeoutMs = 4000

const memory = new Map<string, Promise<unknown>>()

const fetchCached = async (url: string) => {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      cf: { cacheTtl: edgeCacheSeconds, cacheEverything: true },
    } as RequestInit)
    if (!response.ok) throw new Error(`pose library: ${response.status}`)
    return response
  } finally {
    clearTimeout(timer)
  }
}

/** 同じ URL は 1 回だけ読む（失敗したら次にもう一度） */
const remember = <T>(key: string, load: () => Promise<T>): Promise<T> => {
  const cached = memory.get(key)
  if (cached) return cached as Promise<T>
  const promise = load().catch((error) => {
    memory.delete(key)
    throw error
  })
  memory.set(key, promise)
  return promise
}

export const getPoseManifestUrl = (context: unknown) =>
  getServerEnvValue(context, "POSE_LIBRARY_MANIFEST_URL") ??
  studioPoseLibraryManifestUrl

const toBaseUrl = (manifestUrl: string) =>
  manifestUrl.slice(0, manifestUrl.lastIndexOf("/") + 1)

/** manifest（読めなければ null。データを置く前はここで null になる） */
export const loadPoseManifest = async (
  context: unknown,
): Promise<StudioPoseManifest | null> => {
  const url = getPoseManifestUrl(context)
  try {
    return await remember(
      url,
      async () => (await (await fetchCached(url)).json()) as StudioPoseManifest,
    )
  } catch (error) {
    console.warn("pose library: manifest", error)
    return null
  }
}

/** カテゴリの塊（無いカテゴリは null） */
export const loadPoseCategoryChunk = async (
  context: unknown,
  manifest: StudioPoseManifest,
  categoryId: string,
): Promise<ArrayBuffer | null> => {
  const category = manifest.categories.find((item) => item.id === categoryId)
  if (category === undefined) return null
  const url = `${toBaseUrl(getPoseManifestUrl(context))}${category.file}`
  return remember(url, async () => (await fetchCached(url)).arrayBuffer())
}

export const loadPoseSearchIndex = (
  context: unknown,
  manifest: StudioPoseManifest,
): Promise<StudioPoseIndexEntry[]> => {
  const url = `${toBaseUrl(getPoseManifestUrl(context))}${manifest.search.file}`
  return remember(url, async () =>
    decodeStudioPoseIndex(await (await fetchCached(url)).arrayBuffer()),
  )
}

/**
 * サイトマップのポーズ資料集のページ（入口・カテゴリの全ページ）と、各ページのサムネ。
 * データを置く前（manifest が読めない）は空
 */
export const loadPoseSitemapPages = async (context: unknown) => {
  const manifest = await loadPoseManifest(context)
  if (manifest === null) return []
  const chunks = new Map<string, ArrayBuffer>()
  await Promise.all(
    manifest.categories
      .filter((category) => category.count > 0)
      .map(async (category) => {
        try {
          const chunk = await loadPoseCategoryChunk(
            context,
            manifest,
            category.id,
          )
          if (chunk !== null) chunks.set(category.id, chunk)
        } catch (error) {
          console.warn("pose library: sitemap", category.id, error)
        }
      }),
  )
  return [
    { path: POSE_LIBRARY_PATH, images: [] },
    ...listPoseSitemapPages(manifest, chunks),
  ]
}
