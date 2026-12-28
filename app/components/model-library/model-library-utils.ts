import { useCallback, useEffect, useState } from "react"
import type {
  ModelLibraryFilters,
  ModelLibraryItem,
  ModelLibraryRecentEntry,
  ModelLibraryViewMode,
  OfficialCheckpoint,
  OfficialLora,
} from "~/components/model-library/model-library-types"
import {
  matchesCommunityModelGenre,
  matchesModelGenre,
} from "~/lib/model-genre"
import { baseModelLabel } from "~/lib/user-models/constants"
import { officialLoraFamily } from "~/lib/user-models/lora-compat"
import type { UserModel, UserModelBaseModel } from "~/lib/user-models/types"
import { findDitModelLabel } from "~/routes/($lang).generation._index/utils/dit-models"

/**
 * 公式モデルの種類と名前からベースモデルを推定する
 */
export const officialBaseModel = (
  model: Pick<OfficialCheckpoint, "type" | "name">,
): UserModelBaseModel | null => {
  if (model.type === "SD1") return "SD1.5"
  // DiT（Z-Image・MOSS・Anima）は DB の type が SDXL でも SDXL 系ではない
  const ditLabel = findDitModelLabel(model.name)
  if (ditLabel === "Z-Image Turbo") return "ZIMAGE"
  if (ditLabel === "MOSS Image" || ditLabel === "Jib Mix Moss") return "MOSS"
  if (ditLabel === "Anima") return "ANIMA"
  if (ditLabel !== null) return null
  if (model.type !== "SDXL") return null
  const name = model.name.toLowerCase()
  if (name.includes("pony")) return "PONY"
  if (name.includes("illustrious")) return "ILLUSTRIOUS"
  if (name.includes("noob")) return "NOOBAI"
  return "SDXL"
}

const officialCheckpointKey = (id: string) => `official-checkpoint:${id}`

const officialLoraKey = (name: string) => `official-lora:${name}`

const userModelKey = (id: string) => `user:${id}`

export const fromOfficialCheckpoint = (
  model: OfficialCheckpoint,
  favoriteIds: number[],
): ModelLibraryItem => {
  const baseModel = officialBaseModel(model)
  return {
    key: officialCheckpointKey(model.id),
    source: "official",
    kind: "CHECKPOINT",
    name: model.displayName || model.name,
    thumbnailUrl: model.thumbnailImageURL || null,
    baseLabel: baseModel ? baseModelLabel(baseModel) : model.type || null,
    baseModel,
    sizeBytes: null,
    useCount: null,
    updatedAt: null,
    isNew: Boolean(model.isNew),
    isOwn: false,
    isFavorite: favoriteIds.includes(Number(model.id)),
    userModel: null,
    officialCheckpoint: model,
    officialLora: null,
  }
}

/**
 * 公式の LoRA。お気に入りは公式のチェックポイントと同じ一覧（同じ generator_parameters の id なので重ならない）
 */
export const fromOfficialLora = (
  model: OfficialLora,
  favoriteIds: number[] = [],
): ModelLibraryItem => {
  // 公式 LoRA は SD1.5 用が大半（SDXL 用・Anima 用は lora-compat で見分ける）
  const loraFamily = officialLoraFamily(model.name)
  const loraBaseModel: UserModelBaseModel =
    loraFamily === "SD1" ? "SD1.5" : loraFamily
  return {
    key: officialLoraKey(model.name),
    source: "official",
    kind: "LORA",
    name: model.name,
    thumbnailUrl: model.thumbnailImageURL || null,
    baseLabel: baseModelLabel(loraBaseModel),
    baseModel: loraBaseModel,
    sizeBytes: null,
    useCount: null,
    updatedAt: null,
    isNew: false,
    isOwn: false,
    isFavorite: favoriteIds.includes(Number(model.id)),
    userModel: null,
    officialCheckpoint: null,
    officialLora: model,
  }
}

export const fromUserModel = (
  model: UserModel,
  viewerUserId: string | null,
  favoriteUserModelIds: readonly string[] = [],
): ModelLibraryItem => {
  return {
    key: userModelKey(model.id),
    source: "user",
    kind: model.kind,
    name: model.name,
    thumbnailUrl: model.thumbnailUrl,
    baseLabel: baseModelLabel(model.baseModel),
    baseModel: model.baseModel,
    sizeBytes: model.sizeBytes,
    useCount: model.useCount,
    updatedAt: model.updatedAt || model.createdAt || null,
    isNew: false,
    isOwn: viewerUserId !== null && model.userId === viewerUserId,
    isFavorite: favoriteUserModelIds.includes(model.id),
    userModel: model,
    versionName: model.versionName ?? null,
    officialCheckpoint: null,
    officialLora: null,
  }
}

/**
 * 公式モデルの ID（公式モデルには更新日がないので、新着順は ID の大きい順にする）
 */
const officialId = (item: ModelLibraryItem) => {
  const id = Number(item.officialCheckpoint?.id ?? item.officialLora?.id)
  return Number.isFinite(id) ? id : 0
}

/**
 * 手元にある一覧（公式・自分のモデルなど）を検索・絞り込み・並び替えする
 */
export const filterLibraryItems = (
  items: ModelLibraryItem[],
  filters: ModelLibraryFilters,
  options: { keepOrder?: boolean } = {},
): ModelLibraryItem[] => {
  const q = filters.q.trim().toLowerCase()
  const filtered = items.filter((item) => {
    if (filters.kind && item.kind !== filters.kind) return false
    if (filters.baseModel && item.baseModel !== filters.baseModel) return false
    if (
      filters.genre &&
      item.officialCheckpoint &&
      !matchesModelGenre(item.officialCheckpoint, filters.genre)
    ) {
      return false
    }
    if (
      filters.genre &&
      item.userModel &&
      item.kind === "CHECKPOINT" &&
      !matchesCommunityModelGenre(item.userModel, filters.genre)
    ) {
      return false
    }
    if (q === "") return true
    const haystack = [
      item.name,
      item.officialCheckpoint?.name,
      item.officialLora?.description,
      item.userModel?.tags.join(" "),
      item.userModel?.triggerWords,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
    return haystack.includes(q)
  })
  if (options.keepOrder) return filtered
  if (filters.sort === "name") {
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name, "ja"))
  }
  if (filters.sort === "new") {
    return [...filtered].sort((a, b) => {
      if (a.isNew !== b.isNew) return a.isNew ? -1 : 1
      const byDate = (b.updatedAt ?? 0) - (a.updatedAt ?? 0)
      if (byDate !== 0) return byDate
      return officialId(b) - officialId(a)
    })
  }
  return [...filtered].sort((a, b) => (b.useCount ?? 0) - (a.useCount ?? 0))
}

/**
 * 指定した key の並び（登録順）に揃える。一覧にない key は末尾に元の順で残す
 */
export const sortByRegistrationOrder = <T extends { key: string }>(
  items: T[],
  registrationKeys: string[],
): T[] => {
  const index = new Map(registrationKeys.map((key, i) => [key, i]))
  return [...items].sort(
    (a, b) =>
      (index.get(a.key) ?? Number.MAX_SAFE_INTEGER) -
      (index.get(b.key) ?? Number.MAX_SAFE_INTEGER),
  )
}

const VIEW_MODE_KEY = "aipictors.model-library.view"
const RECENT_KEY = "aipictors.model-library.recent"
const RECENT_MAX = 30

/**
 * グリッド / リスト表示（ローカルストレージに保存）
 */
export function useModelLibraryViewMode(): [
  ModelLibraryViewMode,
  (mode: ModelLibraryViewMode) => void,
] {
  const [mode, setMode] = useState<ModelLibraryViewMode>("grid")

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_KEY)
      if (saved === "grid" || saved === "list") setMode(saved)
    } catch {
      // 読めなければ既定のまま
    }
  }, [])

  const update = useCallback((next: ModelLibraryViewMode) => {
    setMode(next)
    try {
      localStorage.setItem(VIEW_MODE_KEY, next)
    } catch {
      // 保存できなくても表示は切り替わる
    }
  }, [])

  return [mode, update]
}

export const readRecentEntries = (): ModelLibraryRecentEntry[] => {
  try {
    const text = localStorage.getItem(RECENT_KEY)
    const parsed = text ? (JSON.parse(text) as unknown) : []
    return Array.isArray(parsed) ? (parsed as ModelLibraryRecentEntry[]) : []
  } catch {
    return []
  }
}

/**
 * 「最近使った」に追加する
 */
export const pushRecentEntry = (item: ModelLibraryItem) => {
  const entry: ModelLibraryRecentEntry = { ...item, usedAt: Date.now() }
  const next = [
    entry,
    ...readRecentEntries().filter((recent) => recent.key !== item.key),
  ].slice(0, RECENT_MAX)
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {
    // 保存できなくても生成には影響しない
  }
}

export const formatLibraryDate = (unixSeconds: number | null): string => {
  if (!unixSeconds) return "—"
  const date = new Date(
    unixSeconds > 10_000_000_000 ? unixSeconds : unixSeconds * 1000,
  )
  return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, "0")}/${String(date.getDate()).padStart(2, "0")}`
}

/**
 * 公式とみんなのモデルを 1 つの並びにまとめる。
 * 公式には利用数がないので、どちらも「それぞれの人気順の順位」で混ぜる
 * （公式 1 件につきみんなのモデル 3 件。同じ順位なら公式が先）。
 * みんなのモデルは無限スクロールで増えるので、順位は固定の比率で決め、先頭の並びが動かないようにしている
 */
export const COMMUNITY_PER_OFFICIAL = 3

export const mergeOfficialAndCommunity = (
  official: ModelLibraryItem[],
  community: ModelLibraryItem[],
): ModelLibraryItem[] => {
  const scored = [
    ...official.map((item, index) => ({ item, score: index, tie: 0 })),
    ...community.map((item, index) => ({
      item,
      score: index / COMMUNITY_PER_OFFICIAL,
      tie: 1,
    })),
  ]
  return scored
    .sort((a, b) => a.score - b.score || a.tie - b.tie)
    .map((entry) => entry.item)
}

/**
 * 人気順では、今のモデルで効かない LoRA を下に回す（効くものの順番はそのまま）
 * 効かない SD1.5 の公式 LoRA が先頭に並んで、押しても効かないことがあったため
 */
export const sortUsableLorasFirst = (
  items: ModelLibraryItem[],
  isUsable: ((item: ModelLibraryItem) => boolean | null) | undefined,
): ModelLibraryItem[] => {
  if (!isUsable) return items
  const usable: ModelLibraryItem[] = []
  const unusable: ModelLibraryItem[] = []
  for (const item of items) {
    if (item.kind === "LORA" && isUsable(item) === false) {
      unusable.push(item)
    } else {
      usable.push(item)
    }
  }
  return unusable.length === 0 ? items : [...usable, ...unusable]
}

/**
 * 今のモデルで効かない LoRA を一覧から外す（選択中のものは外せるよう残す）。
 * 相性が分からない（null）ものは外さない
 */
export const hideUnusableLoras = (
  items: ModelLibraryItem[],
  isUsable: ((item: ModelLibraryItem) => boolean | null) | undefined,
  keepKeys: string[] = [],
): { items: ModelLibraryItem[]; hiddenCount: number } => {
  if (!isUsable) return { items, hiddenCount: 0 }
  const visible = items.filter(
    (item) =>
      item.kind !== "LORA" ||
      keepKeys.includes(item.key) ||
      isUsable(item) !== false,
  )
  return {
    items: visible.length === items.length ? items : visible,
    hiddenCount: items.length - visible.length,
  }
}

/**
 * 星（お気に入り）を出せるか。公式モデルはいつでも、みんなのモデルは使える状態のものだけ
 */
export const canFavoriteLibraryItem = (item: ModelLibraryItem): boolean => {
  if (item.userModel) return item.userModel.status === "READY"
  return item.officialCheckpoint !== null || item.officialLora !== null
}

/**
 * 横に並べたチップ列で、縦のホイールを横スクロールに変える量。
 * 横の動きが主ならトラックパッドの横スクロールなのでそのまま（null）、縦が主なら縦の量を横へ回す
 */
export const wheelToHorizontalDelta = (event: {
  deltaX: number
  deltaY: number
  deltaMode?: number
}): number | null => {
  if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return null
  // 行単位（Firefox のマウスホイール）は 1 行 = 16px に換算する
  return event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY
}

/**
 * チップ列が左右にどれだけ隠れているか（矢印ボタンを出すかどうか）
 */
export const scrollEdgeState = (props: {
  scrollLeft: number
  clientWidth: number
  scrollWidth: number
}): { canScrollLeft: boolean; canScrollRight: boolean } => ({
  canScrollLeft: props.scrollLeft > 1,
  canScrollRight: props.scrollLeft + props.clientWidth < props.scrollWidth - 1,
})

/**
 * 選んだ（クリック・フォーカスした）一覧のモデルを右のパネルに出せる幅か
 */
export const DETAIL_PANEL_MEDIA_QUERY = "(min-width: 1024px)"
