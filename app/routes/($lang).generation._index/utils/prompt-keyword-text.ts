import type { PromptKeyword } from "~/routes/($lang).generation._index/utils/prompt-keyword-catalog"

/**
 * プロンプトのタグ1つを比べやすい形にする。
 * 大文字小文字・`_` と空白・`\(` のエスケープ・`(long hair:1.2)` のような強調の書き方の違いは同じものとみなす
 */
export const normalizePromptPart = (part: string): string => {
  let value = part.toLowerCase().replaceAll("\\", "").replaceAll("_", " ")
  value = value.replace(/\s+/g, " ").trim()
  for (let i = 0; i < 4; i++) {
    const open = value[0]
    const close =
      open === "(" ? ")" : open === "[" ? "]" : open === "{" ? "}" : ""
    if (close === "" || !value.endsWith(close)) break
    value = value
      .slice(1, -1)
      .replace(/:\s*-?\d+(\.\d+)?$/, "")
      .trim()
  }
  return value
}

/** キーワード（`1girl, 1boy` のように複数のタグのこともある）をタグに分ける */
export const splitKeywordTags = (keyword: string): string[] =>
  keyword
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag.length !== 0)

/** プロンプトに入っているタグ（比べやすい形）の集まり */
export const promptPartSet = (text: string): Set<string> =>
  new Set(
    text
      .split(/[,\n]/)
      .map(normalizePromptPart)
      .filter((part) => part.length !== 0),
  )

/** タグが全部プロンプトに入っているか */
export const hasPromptTags = (
  parts: Set<string>,
  tags: readonly string[],
): boolean =>
  tags.length !== 0 && tags.every((tag) => parts.has(normalizePromptPart(tag)))

/** プロンプトにないタグだけを後ろに足す */
export const addPromptTags = (
  text: string,
  tags: readonly string[],
): string => {
  const parts = promptPartSet(text)
  const missing: string[] = []
  for (const tag of tags) {
    const key = normalizePromptPart(tag)
    if (key.length === 0 || parts.has(key)) continue
    parts.add(key)
    missing.push(tag)
  }
  if (missing.length === 0) return text
  const base = text.replace(/[\s,]+$/, "")
  return base.length === 0
    ? missing.join(", ")
    : `${base}, ${missing.join(", ")}`
}

/** タグをプロンプトから外す（強調の書き方が違っても外す）。ほかの部分の書き方は変えない */
export const removePromptTags = (
  text: string,
  tags: readonly string[],
): string => {
  const keys = new Set(tags.map(normalizePromptPart))
  const kept = text
    .split(",")
    .map((part) =>
      part
        .split("\n")
        .filter((line) => !keys.has(normalizePromptPart(line)))
        .join("\n"),
    )
    .filter((part) => part.trim().length !== 0)
  return kept.join(",").trimStart()
}

/** 全部入っていれば外し、そうでなければ足りないものを足す */
export const togglePromptTags = (
  text: string,
  tags: readonly string[],
): string =>
  hasPromptTags(promptPartSet(text), tags)
    ? removePromptTags(text, tags)
    : addPromptTags(text, tags)

/** 検索で比べる形（全角半角・カタカナひらがな・空白や記号の違いをなくす） */
export const normalizeKeywordQuery = (value: string): string =>
  value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (char) =>
      String.fromCharCode(char.charCodeAt(0) - 0x60),
    )
    .replace(/[\s_\-・･()（）「」【】]/g, "")

/** 検索語（空白区切りはすべてを含むもの）に当てはまるか */
export const matchesKeywordQuery = (
  fields: readonly (string | undefined)[],
  query: string,
): boolean => {
  const terms = query
    .split(/\s+/)
    .map(normalizeKeywordQuery)
    .filter((term) => term.length !== 0)
  if (terms.length === 0) return true
  const haystack = fields
    .filter((field): field is string => field !== undefined)
    .map(normalizeKeywordQuery)
  return terms.every((term) => haystack.some((field) => field.includes(term)))
}

export const matchesPromptKeyword = (
  keyword: PromptKeyword,
  query: string,
): boolean => matchesKeywordQuery([keyword[0], keyword[1], keyword[2]], query)
