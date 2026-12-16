import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import type {
  UserModel,
  UserModelBaseModel,
  UserModelRating,
  UserModelRecommendedSettings,
} from "~/lib/user-models/types"

/**
 * 生成リクエストの model に入れるチェックポイント名
 */
export const toUserCheckpointModelName = (id: string): string => {
  return `user/${id}.safetensors`
}

/**
 * プロンプトの <lora:NAME:weight> に入れる LoRA 名
 */
export const toUserLoraName = (id: string): string => {
  return `user_${id}`
}

/**
 * LoRA 名がユーザーモデルなら ID を返す
 */
export const parseUserLoraName = (name: string): string | null => {
  const match = name.match(/^user_([A-Za-z0-9_-]+)$/)
  return match ? match[1] : null
}

/**
 * 生成画面のモデル種別（サイズ・VAE の既定値に使う）
 */
export const toGenerationModelType = (
  baseModel: UserModelBaseModel,
): string => {
  if (baseModel === "SD1.5") {
    return "SD1"
  }
  return "SDXL"
}

/**
 * 推奨ウェイトを LoRA の範囲（生成画面のスライダーと同じ -1〜1）に丸める
 */
export const normalizeLoraWeight = (
  weight: number | null | undefined,
): number => {
  if (typeof weight !== "number" || !Number.isFinite(weight)) {
    return 0.8
  }
  return Math.round(Math.min(Math.max(weight, -1), 1) * 100) / 100
}

/**
 * 生成画面で選択中のユーザーチェックポイント（ローカルストレージに保存）
 */
export type SelectedUserCheckpoint = {
  id: string
  name: string
  baseModel: UserModelBaseModel
  thumbnailUrl: string | null
  /**
   * 年齢区分（R-18 表示でないときはサムネイルをぼかす。古い保存データには無い）
   */
  rating?: UserModelRating
  /**
   * 選択前の公式モデル（解除時に戻す）
   */
  officialModelId: string
  /**
   * 登録者が勧める生成設定（古い保存データには無い）
   */
  recommendedSettings?: UserModelRecommendedSettings | null
}

/**
 * トリガーワード（カンマ区切り）を配列にする
 */
export const splitTriggerWords = (
  text: string | null | undefined,
): string[] => {
  if (!text) return []
  return text
    .split(/[,、\n]/)
    .map((word) => word.trim())
    .filter((word) => word.length > 0)
}

/**
 * みんなのモデルのトリガーワードを、プロンプトに入れる文字列にする。
 * 語が 1 つだけで空白を含むとき（"stylized anime illustration" のような 1 続きの語句）は、
 * 末尾にカンマを付けて「区切り済み」にする（付けないと公式 LoRA 用の空白区切りの変換で分割される）
 */
export const joinUserTriggerWords = (
  text: string | null | undefined,
): string => {
  const words = splitTriggerWords(text)
  const joined = words.join(", ")
  return words.length === 1 && /\s/.test(joined) ? `${joined},` : joined
}

export const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B"
  const units = ["B", "KB", "MB", "GB", "TB"]
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  )
  const value = bytes / 1024 ** index
  return `${value >= 100 || index === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[index]}`
}

/** 残り時間の表示（i18n を渡すと画面の言語で。渡さないと日本語） */
export const formatDuration = (seconds: number, i18n?: I18n): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return "--"
  if (seconds < 60) {
    const secs = Math.max(1, Math.round(seconds))
    return i18n ? i18n._(msg`${secs}秒`) : `${secs}秒`
  }
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) {
    const secs = Math.round(seconds % 60)
    return i18n ? i18n._(msg`${minutes}分${secs}秒`) : `${minutes}分${secs}秒`
  }
  const hours = Math.floor(minutes / 60)
  const restMinutes = minutes % 60
  return i18n
    ? i18n._(msg`${hours}時間${restMinutes}分`)
    : `${hours}時間${restMinutes}分`
}

/** 回数の短い表示（日本語は「1.2万」。locale を渡すとその言語の短い書き方） */
export const formatCount = (count: number, locale?: string): string => {
  if (!Number.isFinite(count)) return "0"
  if (locale && locale !== "ja" && count >= 10000) {
    return new Intl.NumberFormat(locale, {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(count)
  }
  if (count >= 10000)
    return `${(count / 10000).toFixed(count >= 100000 ? 0 : 1)}万`
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`
  return String(count)
}
