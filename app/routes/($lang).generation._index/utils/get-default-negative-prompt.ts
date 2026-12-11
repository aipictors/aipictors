/** SDXL（Illustrious 系）の初期ネガティブ。全年齢の表示では nsfw も入れる */
const SDXL_NEGATIVE_PROMPT =
  "worst quality, low quality, bad anatomy, bad hands, watermark"

export const SDXL_DEFAULT_NEGATIVE_PROMPTS = [
  SDXL_NEGATIVE_PROMPT,
  `nsfw, ${SDXL_NEGATIVE_PROMPT}`,
]

/**
 * モデルの種類ごとの初期ネガティブ
 * @param isR18Allowed R18 表示の人は nsfw を入れない
 */
export const getDefaultNegativePrompt = (
  modelType: string,
  isR18Allowed = false,
) => {
  if (modelType === "SD1") {
    return "EasyNegative"
  }
  if (modelType === "SD2") {
    return "Mayng"
  }
  if (modelType === "SDXL") {
    return isR18Allowed
      ? SDXL_NEGATIVE_PROMPT
      : `nsfw, ${SDXL_NEGATIVE_PROMPT}`
  }
  if (modelType === "FLUX") {
    return "negativeXL_D"
  }
  return "EasyNegative"
}
