import type { I18n, MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { baseModelSupportsKind } from "~/lib/user-models/lora-compat"
import type {
  UserModelBaseModel,
  UserModelKind,
  UserModelRating,
  UserModelReportReason,
} from "~/lib/user-models/types"

/**
 * 選択肢のラベル。日本語の語は msg の記述子（表示するところで userModelOptionLabel）
 */
export type UserModelOptionLabel = string | MessageDescriptor

/**
 * ラベルの表示。i18n を渡さないとき（管理画面）は元の日本語
 */
export const userModelOptionLabel = (
  label: UserModelOptionLabel,
  i18n?: I18n,
): string => {
  if (typeof label === "string") return label
  if (i18n) return i18n._(label)
  return label.message ?? label.id
}

export const USER_MODEL_BASE_MODELS: {
  value: UserModelBaseModel
  label: UserModelOptionLabel
}[] = [
  { value: "SDXL", label: "SDXL" },
  { value: "ILLUSTRIOUS", label: "Illustrious" },
  { value: "NOOBAI", label: "NoobAI" },
  { value: "PONY", label: "Pony" },
  { value: "SD1.5", label: "SD 1.5" },
  // チェックポイントだけ（LoRA は生成で使えない）
  { value: "MOSS", label: "MOSS Image" },
  // LoRA だけ（Z-Image Turbo で効く。チェックポイントは生成で使えない）
  { value: "ZIMAGE", label: "Z-Image" },
  // 今の生成サーバーでは生成できない（登録して系統を覚えておく。合わない LoRA は一覧で隠れる）
  { value: "ANIMA", label: "Anima" },
  { value: "OTHER", label: msg({ message: "その他", context: "Other" }) },
]

export const USER_MODEL_KINDS: {
  value: UserModelKind
  label: string
  description: MessageDescriptor
}[] = [
  {
    value: "LORA",
    label: "LoRA",
    description: msg`画風やキャラクターを追加する小さなモデル（最大 1GB）`,
  },
  {
    value: "CHECKPOINT",
    label: "Checkpoint",
    description: msg`絵柄のベースになるモデル本体（最大 7.5GB、サブスクなら 10GB）`,
  },
]

export const USER_MODEL_RATINGS: {
  value: UserModelRating
  label: UserModelOptionLabel
}[] = [
  { value: "G", label: msg`全年齢` },
  { value: "R15", label: "R-15" },
  { value: "R18", label: "R-18" },
  { value: "R18G", label: "R-18G" },
]

const RATING_ORDER: UserModelRating[] = ["G", "R15", "R18", "R18G"]

/**
 * 下限（自動の判定・通報で決まった区分）より緩い区分か。下限が無ければどれも選べる
 */
export const isBelowMinRating = (
  rating: UserModelRating,
  minRating: UserModelRating | null | undefined,
) =>
  minRating != null &&
  RATING_ORDER.indexOf(rating) < RATING_ORDER.indexOf(minRating)

/**
 * R-18 / R-18G のモデルか（R-18 表示でないときはサムネイル・作例をぼかす）
 */
export const isSensitiveUserModelRating = (rating: string) =>
  rating === "R18" || rating === "R18G"

/**
 * 種類ごとのサイズ上限（バイト。無料プラン）
 */
export const USER_MODEL_MAX_BYTES: Record<UserModelKind, number> = {
  LORA: 1024 * 1024 * 1024,
  CHECKPOINT: 7.5 * 1024 * 1024 * 1024,
}

/**
 * サブスク（LITE / STANDARD / PREMIUM）の人のチェックポイントの上限（バイト）。
 * MOSS Image の派生の bf16 は 9.5GB 前後ある（API の defaultSubscriberCheckpointMaxBytes と同じ）
 */
export const USER_MODEL_SUBSCRIBER_CHECKPOINT_MAX_BYTES =
  10 * 1024 * 1024 * 1024

/**
 * プランごとの 1 ファイルの上限（バイト）。プランが分からないときは無料プランの上限
 */
export const userModelMaxBytes = (
  kind: UserModelKind,
  planType?: string | null,
): number =>
  kind === "CHECKPOINT" && planType && planType !== "FREE"
    ? USER_MODEL_SUBSCRIBER_CHECKPOINT_MAX_BYTES
    : USER_MODEL_MAX_BYTES[kind]

/**
 * ベースモデルの候補（登録できる種類は lora-compat.ts の BASE_MODEL_KINDS）
 */
export const userModelBaseModelsFor = (kind: UserModelKind) =>
  USER_MODEL_BASE_MODELS.filter((item) =>
    baseModelSupportsKind(item.value, kind),
  )

/**
 * 1 パートのサイズ（API が partSize を返したらそちらを優先）
 */
export const USER_MODEL_PART_SIZE = 50 * 1024 * 1024

/**
 * プランごとの登録上限（表示用の既定値。実際の上限は API が返す limitBytes）
 * 1 か月（JST）に登録できるファイルの合計サイズ（GB）。個数は無制限。
 * 枠は毎月 1 日に戻る（登録したモデルは削除できない）
 */
export const USER_MODEL_PLAN_LIMITS = {
  FREE: 10,
  LITE: 30,
  STANDARD: 60,
  PREMIUM: 150,
} as const

export const baseModelLabel = (value: string, i18n?: I18n): string => {
  const label = USER_MODEL_BASE_MODELS.find(
    (item) => item.value === value,
  )?.label
  return label === undefined ? value : userModelOptionLabel(label, i18n)
}

export const kindLabel = (value: string): string => {
  return USER_MODEL_KINDS.find((item) => item.value === value)?.label ?? value
}

export const ratingLabel = (value: string, i18n?: I18n): string => {
  const label = USER_MODEL_RATINGS.find((item) => item.value === value)?.label
  return label === undefined ? value : userModelOptionLabel(label, i18n)
}

export const USER_MODEL_REPORT_REASONS: {
  value: UserModelReportReason
  label: MessageDescriptor
}[] = [
  { value: "COPYRIGHT", label: msg`権利侵害・無断転載` },
  { value: "REAL_PERSON", label: msg`実在の人物を再現している` },
  { value: "ILLEGAL", label: msg`違法・有害な内容` },
  { value: "WRONG_RATING", label: msg`年齢区分が正しくない` },
  { value: "BROKEN", label: msg`壊れている・生成に使えない` },
  { value: "SPAM", label: msg`スパム・宣伝` },
  { value: "OTHER", label: msg({ message: "その他", context: "Other" }) },
]

export const reportReasonLabel = (value: string, i18n?: I18n): string => {
  const label = USER_MODEL_REPORT_REASONS.find(
    (item) => item.value === value,
  )?.label
  return label === undefined ? value : userModelOptionLabel(label, i18n)
}
