const splitTags = (text: string) =>
  text
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag !== "")

/**
 * 今のプロンプト本文を消さずに、スタイルのプロンプトを先頭に足す
 * - 空なら「スタイル, 」だけにして、続きを書けるようにする
 * - すでに先頭がスタイルのプロンプトなら何もしない
 */
export const mergeStylePrompt = (current: string, stylePrompt: string) => {
  const trimmed = current.trim()
  if (trimmed === "") return `${stylePrompt}, `
  if (trimmed.startsWith(stylePrompt)) return current
  return `${stylePrompt}, ${trimmed}`
}

/**
 * ネガティブプロンプトは、まだ入っていないタグだけを後ろに足す
 */
export const mergeStyleNegative = (current: string, styleNegative: string) => {
  const existing = new Set(splitTags(current).map((tag) => tag.toLowerCase()))
  const additions = splitTags(styleNegative).filter(
    (tag) => !existing.has(tag.toLowerCase()),
  )
  if (additions.length === 0) return current
  const base = current.trim()
  return base === "" ? additions.join(", ") : `${base}, ${additions.join(", ")}`
}
