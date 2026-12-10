import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useSyncExternalStore } from "react"

/**
 * 3Dスタジオの追加の素材（数百個）。git に入れず R2（assets.aipictors.com）に置き、カテゴリごとの一覧（manifest）を
 * 要るときに読む。GLB は置いたときに読む（studio-engine）。
 *
 * id は「カテゴリ/名前」（例: animal/cat）。カテゴリが id から分かるので、保存したシーンを開いたときも
 * そのカテゴリの一覧だけ読めば元に戻る。前からある素材（studio-catalog の studioObjects）の id はそのまま。
 * 素材の作り方・出典は ~/Documents/aipictors-studio-assets/objects-v2/README.md、ライセンスは
 * public/generation/studio/LICENSES.md
 */

/** VITE_STUDIO_OBJECTS_BASE_URL は新しい素材を公開前に preview で確かめるときだけ使う（objects/v2-next など） */
export const studioLibraryBaseUrl =
  import.meta.env?.VITE_STUDIO_OBJECTS_BASE_URL ||
  "https://assets.aipictors.com/generation/studio/objects/v2"

export type StudioLibraryCategoryId =
  | "animal"
  | "furniture"
  | "bedroom"
  | "living"
  | "kitchen"
  | "food"
  | "school"
  | "office"
  | "bath"
  | "japanese"
  | "town"
  | "vehicle"
  | "nature"
  | "season"
  | "music"
  | "sports"
  | "fantasy"
  | "props"

export const studioLibraryCategories: {
  id: StudioLibraryCategoryId
  label: MessageDescriptor
  icon: string
}[] = [
  { id: "animal", label: msg`動物`, icon: "🐈" },
  { id: "furniture", label: msg`家具`, icon: "🪑" },
  { id: "bedroom", label: msg`寝室`, icon: "🛏️" },
  { id: "living", label: msg`リビング`, icon: "🛋️" },
  { id: "kitchen", label: msg`キッチン・家電`, icon: "🍳" },
  { id: "food", label: msg`食べ物・飲み物`, icon: "🍰" },
  { id: "school", label: msg`学校`, icon: "🏫" },
  { id: "office", label: msg`オフィス`, icon: "💻" },
  { id: "bath", label: msg`お風呂・洗面`, icon: "🛁" },
  { id: "japanese", label: msg`和風`, icon: "⛩️" },
  { id: "town", label: msg`街・建物`, icon: "🏙️" },
  { id: "vehicle", label: msg`乗り物`, icon: "🚗" },
  { id: "nature", label: msg`自然`, icon: "🌳" },
  { id: "season", label: msg`季節・イベント`, icon: "🎄" },
  { id: "music", label: msg`楽器`, icon: "🎸" },
  { id: "sports", label: msg`スポーツ`, icon: "⚽" },
  { id: "fantasy", label: msg`ファンタジー`, icon: "⚔️" },
  { id: "props", label: msg`小物`, icon: "☂️" },
]

const categoryIds = new Set<string>(studioLibraryCategories.map((c) => c.id))

/** manifest の 1 件 */
export type StudioLibraryEntry = {
  id: string
  ja: string
  en: string
  /** 検索の言葉（ひらがな・カタカナ・英語など） */
  aliases: string[]
  category: StudioLibraryCategoryId
  /** GLB（studioLibraryBaseUrl からの相対） */
  file: string
  /** サムネ（webp、studioLibraryBaseUrl からの相対） */
  thumb: string
  /** 置いたときの大きさ（その向きの長さ、メートル。実寸） */
  fit: { axis: "x" | "y" | "z"; size: number }
  /** 実寸の大きさ（m、向き 0° の x・y・z） */
  dims: [number, number, number]
  placement: "floor" | "surface" | "wall" | "ceiling"
  /** 人が座れる（座面の高さは surfaceHeight） */
  seat: boolean
  /** 上に物を置ける面の高さ（m、無ければ 0） */
  surfaceHeight: number
  /** 生成のときに足す言葉（Danbooru 風の英語） */
  tag: string
  /** CC-BY などで要る出典（CC0 は無し） */
  credit?: string
}

export const isStudioLibraryId = (id: string) => {
  const slash = id.indexOf("/")
  return slash > 0 && categoryIds.has(id.slice(0, slash))
}

export const toStudioLibraryCategory = (id: string) =>
  isStudioLibraryId(id)
    ? (id.slice(0, id.indexOf("/")) as StudioLibraryCategoryId)
    : null

export const toStudioLibraryUrl = (path: string) =>
  `${studioLibraryBaseUrl}/${path}`

// ---------- 読み込みと登録 ----------

const entries = new Map<string, StudioLibraryEntry>()
const loading = new Map<
  StudioLibraryCategoryId,
  Promise<StudioLibraryEntry[]>
>()
const listeners = new Set<() => void>()
let version = 0

const notify = () => {
  version += 1
  for (const listener of listeners) listener()
}

/** テスト・サーバー用: manifest の中身をそのまま登録する */
export const registerStudioLibraryEntries = (items: StudioLibraryEntry[]) => {
  for (const item of items) {
    if (isStudioLibraryId(item.id)) entries.set(item.id, item)
  }
  notify()
}

/** カテゴリの一覧を読む（1 回だけ。失敗したら次に呼んだときにやり直す） */
export const loadStudioLibraryCategory = (
  category: StudioLibraryCategoryId,
): Promise<StudioLibraryEntry[]> => {
  const cached = loading.get(category)
  if (cached) return cached
  const promise = fetch(toStudioLibraryUrl(`${category}.json`))
    .then((response) => {
      if (!response.ok) throw new Error(`manifest ${response.status}`)
      return response.json() as Promise<StudioLibraryEntry[]>
    })
    .then((items) => {
      registerStudioLibraryEntries(items)
      return items
    })
    .catch((error) => {
      loading.delete(category)
      throw error
    })
  loading.set(category, promise)
  return promise
}

/** いくつかの id が入っているカテゴリをまとめて読む（保存したシーン・AIで構図の設計図） */
export const loadStudioLibraryForIds = async (ids: string[]) => {
  const categories = new Set<StudioLibraryCategoryId>()
  for (const id of ids) {
    const category = toStudioLibraryCategory(id)
    if (category !== null && !entries.has(id)) categories.add(category)
  }
  await Promise.all(
    [...categories].map((category) =>
      loadStudioLibraryCategory(category).catch(() => []),
    ),
  )
}

/** 全部のカテゴリを読む（検索するとき） */
export const loadAllStudioLibrary = () =>
  Promise.all(
    studioLibraryCategories.map((category) =>
      loadStudioLibraryCategory(category.id).catch(() => []),
    ),
  )

export const findStudioLibraryEntry = (id: string) => entries.get(id) ?? null

export const listStudioLibraryEntries = (category: StudioLibraryCategoryId) =>
  [...entries.values()].filter((item) => item.category === category)

const normalize = (text: string) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    // カタカナ → ひらがな（「ネコ」で「ねこ」も引けるように）
    .replace(/[ァ-ヶ]/g, (char) =>
      String.fromCharCode(char.charCodeAt(0) - 0x60),
    )
    .trim()

/** 名前・別名で探す（読んである一覧の中から） */
export const searchStudioLibrary = (query: string, limit = 60) => {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const scored: { item: StudioLibraryEntry; score: number }[] = []
  for (const item of entries.values()) {
    const names = [item.ja, item.en, item.tag, ...item.aliases].map(normalize)
    let score = 0
    for (const word of words) {
      const best = Math.max(
        ...names.map((name) =>
          name === word
            ? 3
            : name.startsWith(word)
              ? 2
              : name.includes(word)
                ? 1
                : 0,
        ),
      )
      if (best === 0) {
        score = 0
        break
      }
      score += best
    }
    if (score > 0) scored.push({ item, score })
  }
  return scored
    .sort((a, b) => b.score - a.score || a.item.ja.localeCompare(b.item.ja))
    .slice(0, limit)
    .map((entry) => entry.item)
}

/** 読み込みが増えたら描き直す */
export const useStudioLibraryVersion = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => version,
    () => 0,
  )

/** 表示する名前（日本語の画面は日本語、ほかは英語） */
export const toStudioLibraryName = (
  entry: StudioLibraryEntry,
  locale: string,
) => (locale === "ja" ? entry.ja : entry.en)
