import { findControlNet3dDepthGuide } from "~/routes/($lang).generation._index/utils/controlnet-methods"

/**
 * ポーズの忠実さ（生成が 3D の構図にどのくらい従うか）。0 ゆるめ / 1 ふつう / 2 忠実 / 3 とても忠実
 * 段ごとの値は SDXL で、腕を上げる・振り返る・ペアの場面を 4 段で比べて決めた。
 * 骨格（openpose）は強さを上げて最後まで効かせ、奥行きは強く・長く効かせるほど背景が消えて霞む（強さ 0.8・終わり 0.5 でも教室が無地になった。0.6/0.4 までは背景が残った）ので上げ幅を抑える
 */
export type StudioFidelity = 0 | 1 | 2 | 3

export const studioFidelityLevels: StudioFidelity[] = [0, 1, 2, 3]
export const defaultStudioFidelity: StudioFidelity = 1
export const maxStudioFidelity: StudioFidelity = 3

type FidelityValues = {
  /** 骨格（1 つ目の ControlNet）の強さと終わり（null は最後まで） */
  poseWeight: number
  poseEnd: number | null
  /** 奥行きを添えるときの強さと終わり */
  depthWeight: number
  depthEnd: number
  /** 奥行きだけで作るときの強さの倍率 */
  depthOnlyScale: number
}

const sdxlValues: Record<StudioFidelity, FidelityValues> = {
  0: { poseWeight: 0.7, poseEnd: 0.8, depthWeight: 0.3, depthEnd: 0.25, depthOnlyScale: 0.8 },
  1: { poseWeight: 1, poseEnd: null, depthWeight: 0.5, depthEnd: 0.3, depthOnlyScale: 1 },
  2: { poseWeight: 1.15, poseEnd: null, depthWeight: 0.55, depthEnd: 0.35, depthOnlyScale: 1.15 },
  3: { poseWeight: 1.3, poseEnd: null, depthWeight: 0.65, depthEnd: 0.4, depthOnlyScale: 1.3 },
}

/** SD1.5 系: 今の値（骨格 1・奥行き 0.5/0.5）を「ふつう」にして、同じ幅で上下させる */
const sd1Values: Record<StudioFidelity, FidelityValues> = {
  0: { poseWeight: 0.7, poseEnd: 0.8, depthWeight: 0.3, depthEnd: 0.4, depthOnlyScale: 0.8 },
  1: { poseWeight: 1, poseEnd: null, depthWeight: 0.5, depthEnd: 0.5, depthOnlyScale: 1 },
  2: { poseWeight: 1.15, poseEnd: null, depthWeight: 0.6, depthEnd: 0.6, depthOnlyScale: 1.15 },
  3: { poseWeight: 1.3, poseEnd: null, depthWeight: 0.8, depthEnd: 0.7, depthOnlyScale: 1.3 },
}

export const findStudioFidelityValues = (
  level: StudioFidelity,
  modelType: string | null | undefined,
): FidelityValues =>
  (modelType === "SDXL" ? sdxlValues : sd1Values)[level]

/** 奥行きを骨格に添える 2 つ目の ControlNet（モデル名は既定のまま、強さ・終わりを段で変える） */
export const findStudioDepthGuideControl = (
  level: StudioFidelity,
  modelType: string | null | undefined,
) => {
  const values = findStudioFidelityValues(level, modelType)
  return {
    ...findControlNet3dDepthGuide(modelType),
    weight: values.depthWeight,
    guidanceEnd: values.depthEnd,
  }
}

export const toStudioFidelity = (value: unknown): StudioFidelity =>
  value === 0 || value === 1 || value === 2 || value === 3
    ? value
    : defaultStudioFidelity

/** 1 段上げる（最大のときはそのまま） */
export const raiseStudioFidelity = (level: StudioFidelity): StudioFidelity =>
  level >= maxStudioFidelity ? maxStudioFidelity : ((level + 1) as StudioFidelity)

/**
 * 「もっとポーズ通りに」の再生成の指定: 1 段上げる。すでに最大なら最大のまま seed を変える
 */
export const findMoreFaithfulRetry = (
  level: StudioFidelity,
): { level: StudioFidelity; shouldChangeSeed: boolean } => {
  const next = raiseStudioFidelity(level)
  return { level: next, shouldChangeSeed: next === level }
}
