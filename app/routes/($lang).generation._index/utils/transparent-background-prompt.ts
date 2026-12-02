/**
 * 背景を透過するとき、背景が抜けやすいように足すプロンプト（単色の背景にすると前景の境目がはっきりする）
 */
export const TRANSPARENT_BACKGROUND_PROMPT = "simple background, white background"

/**
 * 背景の透過がオンのとき、プロンプトの終わりに背景の補助を足す。すでに background を指定しているときは足さない
 */
export const withTransparentBackgroundPrompt = (
  prompt: string,
  transparentBackground: boolean | undefined,
): string => {
  if (!transparentBackground) return prompt
  if (/background/i.test(prompt)) return prompt
  const trimmed = prompt.trimEnd()
  if (trimmed === "") return TRANSPARENT_BACKGROUND_PROMPT
  return `${trimmed}${trimmed.endsWith(",") ? "" : ","} ${TRANSPARENT_BACKGROUND_PROMPT}`
}
