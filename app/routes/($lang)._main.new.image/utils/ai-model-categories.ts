import type { AiModel } from "~/routes/($lang)._main.new.image/types/model"

/**
 * 「使用AI」の一覧のまとまり。モデルの一覧には種類の情報がない（type はすべて IMAGE）ので、名前の形で分ける。
 * 利用者があとから足したモデルも、名前が合えば自動でそのまとまりに入る（合わなければ「その他」）
 */
export type AiModelCategory = "video" | "service" | "sdxl" | "modern" | "other"

/** 投稿するもの（小説は画像と同じ扱い） */
export type AiModelMedia = "image" | "video"

export const AI_MODEL_CATEGORY_ORDER: AiModelCategory[] = [
  "video",
  "service",
  "sdxl",
  "modern",
  "other",
]

/** 動画をつくる AI（名前に image が入るものは画像のモデルとして扱う） */
const VIDEO_PATTERN =
  /minimax|hailuo|seedance|kling|veo|vidu|video|sora|runway|luma|pika|^wan(?:[\s\d.-]|$)|hunyuan|ltx|animatediff|dreamina|pixverse|hedra|higgsfield|\bmochi\b/i

/** 画像も動画もつくれるサービス（どちらの投稿でも出す） */
const BOTH_PATTERN = /^grok|^gemini(?!.*nano\s*banana)|omni|^meta\s*ai/i

/** 画像生成のサービス・アプリ */
const SERVICE_PATTERN =
  /novel\s*ai|^nai\b|midjourney|niji|chat\s*g|gpt|4o image|dall[-\s]?e|gemini|nano\s*banana|imagefx|imagen|grok|copilot|bing|meta\s*ai|firefly|canva|seedream|mai-image|manus|holara|meitu|pixai|tsubaki|^pix\b|^pix\s*ai|days ai|dayseum|spellai|aipictors|ばりぐっどくん|trinart|ernie|krea|ideogram|leonardo|recraft|flux.*pro|^その他$/i

/** Stable Diffusion XL の系統（Illustrious・NoobAI・Pony・Animagine など） */
const SDXL_PATTERN =
  /xl|illustrious|illu|noob|pony|animagine|^wai(?:[-_\s]|illustrious|nsfw|snack)|\bil\b|ill(?:\s|_|$)|vpred|sdxl|semi-real mm/i

/** SDXL より新しい世代のモデル */
const MODERN_PATTERN =
  /flux|qwen|z-?image|hidream|sd\s*3|stable\s*diffusion\s*3|auraflow|lumina|\banima\b|moss|cosmos|kolors|pixart|playground|omnigen/i

const isVideoName = (name: string) =>
  VIDEO_PATTERN.test(name) && !/image/i.test(name)

/** モデル名からまとまりを決める */
export const toAiModelCategory = (name: string): AiModelCategory => {
  const trimmed = name.normalize("NFKC").trim()
  if (isVideoName(trimmed) && !BOTH_PATTERN.test(trimmed)) return "video"
  if (SERVICE_PATTERN.test(trimmed)) return "service"
  if (MODERN_PATTERN.test(trimmed)) return "modern"
  if (SDXL_PATTERN.test(trimmed)) return "sdxl"
  return "other"
}

/** このモデルがどちらの投稿で使われるか */
export const toAiModelMedia = (name: string): AiModelMedia | "both" => {
  const trimmed = name.normalize("NFKC").trim()
  if (BOTH_PATTERN.test(trimmed) || /^その他$/.test(trimmed)) return "both"
  return toAiModelCategory(trimmed) === "video" ? "video" : "image"
}

/** この投稿（画像・動画）の一覧に出すモデルか */
export const isAiModelForMedia = (model: AiModel, media: AiModelMedia) => {
  const modelMedia = toAiModelMedia(model.name)
  return modelMedia === "both" || modelMedia === media
}

/**
 * まとまりごとに分けた一覧。投稿の種類に合わないモデルは外す（画像のときは動画の AI を出さない）。
 * 検索しているときと、選ばれているモデルは種類に関係なく残す（名前で分けきれないモデルも探せるように）
 */
export const groupAiModels = (
  models: AiModel[],
  media: AiModelMedia,
  options: { selectedId: string | null; isSearching: boolean },
) => {
  const groups = new Map<AiModelCategory, AiModel[]>()
  for (const model of models) {
    const isShown =
      options.isSearching ||
      model.id === options.selectedId ||
      isAiModelForMedia(model, media)
    if (!isShown) continue
    const category = toAiModelCategory(model.name)
    groups.set(category, [...(groups.get(category) ?? []), model])
  }
  const order =
    media === "video"
      ? AI_MODEL_CATEGORY_ORDER
      : [
          ...AI_MODEL_CATEGORY_ORDER.filter((c) => c !== "video"),
          "video" as const,
        ]
  return order.flatMap((category) => {
    const items = groups.get(category)
    return items ? [{ category, models: items }] : []
  })
}

type UsageEntry = { id: string; count: number; lastUsedAt: number }

/** よく使うモデルの記録（投稿の種類ごと。端末の localStorage） */
export const AI_MODEL_USAGE_KEYS: Record<AiModelMedia, string> = {
  image: "aiModelUsage",
  video: "aiModelUsageVideo",
}

/** 一覧で畳んでいるまとまり（投稿の種類ごと） */
export const AI_MODEL_COLLAPSED_KEYS: Record<AiModelMedia, string> = {
  image: "aiModelCollapsed",
  video: "aiModelCollapsedVideo",
}

/** 畳んでいるまとまりの記録を読む（無い・壊れているときは null = まだ決めていない） */
export const parseCollapsedAiModelCategories = (
  raw: string | null,
): AiModelCategory[] | null => {
  if (raw === null) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return null
    return value.filter((item): item is AiModelCategory =>
      (AI_MODEL_CATEGORY_ORDER as unknown[]).includes(item),
    )
  } catch {
    return null
  }
}

/** 前回選んだモデル（画像は以前からの名前のまま） */
export const LAST_AI_MODEL_KEYS: Record<AiModelMedia, string> = {
  image: "selectedModel",
  video: "selectedVideoModel",
}

const MAX_USAGE_ENTRIES = 30

export const parseAiModelUsage = (raw: string | null): UsageEntry[] => {
  if (raw === null) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return value.filter(
      (entry): entry is UsageEntry =>
        typeof entry === "object" &&
        entry !== null &&
        typeof entry.id === "string" &&
        typeof entry.count === "number" &&
        typeof entry.lastUsedAt === "number",
    )
  } catch {
    return []
  }
}

/** 使ったモデルを記録する（回数を足し、古いものから消す） */
export const recordAiModelUsage = (
  entries: UsageEntry[],
  id: string,
  now = Date.now(),
): UsageEntry[] => {
  const current = entries.find((entry) => entry.id === id)
  const next = [
    { id, count: (current?.count ?? 0) + 1, lastUsedAt: now },
    ...entries.filter((entry) => entry.id !== id),
  ]
  return next
    .sort((a, b) => b.lastUsedAt - a.lastUsedAt)
    .slice(0, MAX_USAGE_ENTRIES)
}

export const removeAiModelUsage = (entries: UsageEntry[], id: string) =>
  entries.filter((entry) => entry.id !== id)

/**
 * よく使うモデル（使った回数の多い順、同じなら最近使った順）。
 * 一覧にないもの・もう選ばせないもの・この投稿の種類に合わないものは出さない
 */
export const toFrequentAiModels = (
  entries: UsageEntry[],
  models: AiModel[],
  media: AiModelMedia,
  limit = 6,
) => {
  const byId = new Map(models.map((model) => [model.id, model]))
  return [...entries]
    .sort((a, b) => b.count - a.count || b.lastUsedAt - a.lastUsedAt)
    .flatMap((entry) => {
      const model = byId.get(entry.id)
      return model && isAiModelForMedia(model, media) ? [model] : []
    })
    .slice(0, limit)
}
