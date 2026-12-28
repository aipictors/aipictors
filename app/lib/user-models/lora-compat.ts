import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import type { UserModelBaseModel, UserModelKind } from "~/lib/user-models/types"

/**
 * LoRA が効くモデルの系統。SD1.5 の LoRA は SD1.5 のモデルだけ、SDXL の LoRA は SDXL 系
 * （SDXL・Illustrious・NoobAI・Pony）のモデルだけ、Z-Image の LoRA は Z-Image Turbo だけで効く。
 * Anima の LoRA は公式の Anima・Anima Turbo だけで効く。
 * 合わない組み合わせは生成サーバーが黙って無視する
 */
export type LoraFamily = "SD1" | "SDXL" | "ZIMAGE" | "ANIMA"

/**
 * モデル側の系統。NONE は LoRA を使えないモデル（Gemini・FLUX・Z-Image などの DiT）
 */
export type CheckpointLoraFamily = LoraFamily | "NONE"

/**
 * 公式 LoRA のうち SDXL 用のもの。
 * 生成サーバーの LoRA ファイル（safetensors のヘッダーのキー名）で確かめた。
 * 公式 LoRA は SD1.5 のものが大半で、DB の sd 列は当てにならない（SDXL のものが SD1 になっている）。
 * SDXL の公式 LoRA を足したらここにも足す
 */
const OFFICIAL_SDXL_LORAS = new Set(["pictorchan_ilxl20", "deltamon_beta"])

/** 公式の Anima 用 LoRA は名前を _anima で終える（animagine などの SDXL と区別するため末尾だけ見る） */
const ANIMA_NAME_PATTERN = /_anima$/i

const SDXL_NAME_PATTERN = /(^|[_\-\s])(sdxl|xl|ilxl|illustrious|noobai?|pony)/i

export const officialLoraFamily = (name: string): LoraFamily => {
  const normalized = name.replace(/\.safetensors$/i, "")
  if (ANIMA_NAME_PATTERN.test(normalized)) return "ANIMA"
  if (OFFICIAL_SDXL_LORAS.has(normalized)) return "SDXL"
  if (SDXL_NAME_PATTERN.test(normalized)) return "SDXL"
  return "SD1"
}

/**
 * みんなのモデルのベースモデルごとの扱い。ベースモデルを足すと、ここに項目が無い間は型エラーになる
 * （足し方は aipictors-api の docs/user-model-base-models.md）。
 * - lora: LoRA の系統（分からない・使えないものは null＝警告しない）
 * - checkpoint: チェックポイントの系統（LoRA を使えないものは NONE）
 * - kinds: 登録できる種類
 */
const BASE_MODEL_COMPAT: Record<
  UserModelBaseModel,
  {
    lora: LoraFamily | null
    checkpoint: CheckpointLoraFamily | null
    kinds: readonly UserModelKind[]
  }
> = {
  "SD1.5": { lora: "SD1", checkpoint: "SD1", kinds: ["LORA", "CHECKPOINT"] },
  SDXL: { lora: "SDXL", checkpoint: "SDXL", kinds: ["LORA", "CHECKPOINT"] },
  PONY: { lora: "SDXL", checkpoint: "SDXL", kinds: ["LORA", "CHECKPOINT"] },
  ILLUSTRIOUS: {
    lora: "SDXL",
    checkpoint: "SDXL",
    kinds: ["LORA", "CHECKPOINT"],
  },
  NOOBAI: { lora: "SDXL", checkpoint: "SDXL", kinds: ["LORA", "CHECKPOINT"] },
  // MOSS Image（DiT）は LoRA を使えない。チェックポイントだけ
  MOSS: { lora: null, checkpoint: "NONE", kinds: ["CHECKPOINT"] },
  // Z-Image は LoRA だけ（チェックポイントは生成で使えない）
  ZIMAGE: { lora: "ZIMAGE", checkpoint: "ZIMAGE", kinds: ["LORA"] },
  ANIMA: {
    lora: "ANIMA",
    checkpoint: "ANIMA",
    kinds: ["LORA", "CHECKPOINT"],
  },
  OTHER: { lora: null, checkpoint: null, kinds: ["LORA", "CHECKPOINT"] },
}

// API が新しいベースモデルを返し始めても、この画面がまだ知らない間は「その他」として扱う（落とさない）
const compatOf = (baseModel: UserModelBaseModel) =>
  BASE_MODEL_COMPAT[baseModel] ?? BASE_MODEL_COMPAT.OTHER

/**
 * このベースモデルで登録できる種類か
 */
export const baseModelSupportsKind = (
  baseModel: UserModelBaseModel,
  kind: UserModelKind,
): boolean => compatOf(baseModel).kinds.includes(kind)

/**
 * 今の生成サーバーで生成できる系統か（できないものは取り込み・詳細で注意を出す）。
 * その他（系統が分からない）は生成できない。Anima は LoRA だけ（公式の Anima に掛ける）
 */
export const isBaseModelGenerable = (
  baseModel: UserModelBaseModel,
  kind: UserModelKind,
): boolean =>
  baseModel !== "OTHER" && !(baseModel === "ANIMA" && kind === "CHECKPOINT")

/**
 * みんなのモデル（LoRA・チェックポイント）の系統。その他は分からないので null（警告しない）
 */
export const userModelLoraFamily = (
  baseModel: UserModelBaseModel | null | undefined,
): LoraFamily | null => (baseModel ? compatOf(baseModel).lora : null)

/**
 * みんなのモデルのチェックポイントの系統。MOSS Image（DiT）は LoRA を使えない
 */
export const userCheckpointLoraFamily = (
  baseModel: UserModelBaseModel | null | undefined,
): CheckpointLoraFamily | null =>
  baseModel ? compatOf(baseModel).checkpoint : null

/**
 * 公式モデルの系統（type は ImageModelNode.type）
 */
export const officialCheckpointLoraFamily = (props: {
  type: string | null | undefined
  isDit: boolean
}): CheckpointLoraFamily | null => {
  if (props.isDit) return "NONE"
  if (props.type === "SD1") return "SD1"
  if (props.type === "SDXL") return "SDXL"
  if (
    props.type === "GEMINI" ||
    props.type === "FLUX" ||
    props.type === "SD5"
  ) {
    return "NONE"
  }
  return null
}

/**
 * 効くかどうか。どちらかが分からないときは null（警告しない）
 */
export const isLoraUsableWith = (
  lora: LoraFamily | null,
  checkpoint: CheckpointLoraFamily | null,
): boolean | null => {
  if (lora === null || checkpoint === null) return null
  return lora === checkpoint
}

export const loraFamilyLabel = (
  family: CheckpointLoraFamily,
): MessageDescriptor => {
  if (family === "SD1") return msg`SD1.5`
  if (family === "SDXL") return msg`SDXL系`
  if (family === "ZIMAGE") return msg`Z-Image`
  if (family === "ANIMA") return msg`Anima`
  return msg`LoRA非対応`
}
