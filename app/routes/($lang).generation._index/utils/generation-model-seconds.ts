import { findDitModelLabel } from "~/routes/($lang).generation._index/utils/dit-models"

/**
 * 1 枚の生成にかかるおおよその秒数（モデル一覧に出して、コイン数の目安にする）。
 * 生成の記録（2026-12-01〜06、今の GPU で 1 枚にかかった時間の中央値）から丸めた値で、混み具合やサイズで前後する。
 * Gemini・FLUX など外部のモデルは null（表示しない）
 */
export const getGenerationModelSeconds = (props: {
  modelName: string | null | undefined
  modelType?: string | null
  userCheckpointBaseModel?: string | null
}): number | null => {
  if (props.userCheckpointBaseModel === "MOSS") return 175
  const label = findDitModelLabel(props.modelName)
  if (label === "Z-Image Turbo") return 80
  if (label === "MOSS Image") return 160
  if (label === "Jib Mix Moss") return 45
  if (label !== null) return null
  if (props.modelType === "SD1") return 10
  if (props.modelType === "SDXL") return 25
  return null
}
