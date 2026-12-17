/** よく使うタグを保存する localStorage のキー */
export const SAVED_POST_TAGS_STORAGE_KEY = "post-form-saved-tags"

/** よく使うタグは 50 個まで */
export const MAX_SAVED_POST_TAGS = 50

/** タグ 1 つの長さの上限（投稿のタグと同じ） */
const MAX_SAVED_POST_TAG_LENGTH = 160

/**
 * 保存されている値を、よく使うタグの並びに直す
 * （壊れた値・空の文字・重なり・上限を超えた分は捨てる）
 */
export function normalizeSavedPostTags(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }
  const seen = new Set<string>()
  const tags: string[] = []
  for (const item of value) {
    if (typeof item !== "string") {
      continue
    }
    const text = item.trim()
    if (
      text === "" ||
      text.length > MAX_SAVED_POST_TAG_LENGTH ||
      seen.has(text)
    ) {
      continue
    }
    seen.add(text)
    tags.push(text)
    if (tags.length >= MAX_SAVED_POST_TAGS) {
      break
    }
  }
  return tags
}

/**
 * よく使うタグに足す（すでにあるタグはそのまま。上限を超える分は足さない）
 */
export function addSavedPostTags(saved: string[], texts: string[]): string[] {
  return normalizeSavedPostTags([...saved, ...texts])
}

/** よく使うタグから外す */
export function removeSavedPostTag(saved: string[], text: string): string[] {
  return saved.filter((tag) => tag !== text)
}
