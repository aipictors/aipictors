import { useLocalStorage } from "usehooks-ts"

const MAX_RECENT_KEYWORDS = 24

/** 最近えらんだキーワードを新しい順に並べ替える（同じものは前に出す） */
export const pushRecentKeyword = (
  list: readonly string[],
  keyword: string,
  max = MAX_RECENT_KEYWORDS,
): string[] =>
  [keyword, ...list.filter((item) => item !== keyword)].slice(0, max)

/**
 * 「キーワードから選ぶ」で最近えらんだキーワード（この端末だけに残す）
 */
export function useRecentPromptKeywords(type: "prompt" | "negative") {
  const [stored, setStored] = useLocalStorage<string[]>(
    `generation-recent-keywords-${type}`,
    [],
    { initializeWithValue: false },
  )

  const recent = Array.isArray(stored)
    ? stored.filter((item): item is string => typeof item === "string")
    : []

  const push = (keyword: string) => {
    setStored((list) =>
      pushRecentKeyword(Array.isArray(list) ? list : [], keyword),
    )
  }

  const clear = () => {
    setStored([])
  }

  return { recent, push, clear }
}
