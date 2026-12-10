import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { removeEmptyPromptParts as formatPromptText } from "~/routes/($lang).generation._index/utils/format-prompt-text"
import {
  addPromptTags,
  removePromptTags,
  togglePromptTags,
} from "~/routes/($lang).generation._index/utils/prompt-keyword-text"

/**
 * キーワード一覧からプロンプト（またはネガティブプロンプト）を足し引きする
 */
export function usePromptKeywordSelection(type: "prompt" | "negative") {
  const context = useGenerationContext()

  const isNegative = type === "negative"

  const text = isNegative
    ? context.config.negativePromptText
    : context.config.promptText

  const categories = isNegative
    ? context.negativePromptCategories
    : context.promptCategories

  const categoryPrompts = categories.flatMap((category) => {
    return category.prompts
  })

  const selectedIds = categoryPrompts
    .filter((prompt) => text.indexOf(prompt.words.join(",")) !== -1)
    .map((prompt) => prompt.id)

  const update = (nextText: string) => {
    if (nextText === text) return
    if (isNegative) {
      context.updateNegativePrompt(nextText)
      return
    }
    context.updatePrompt(nextText)
  }

  /** サーバーのキーワード（お題・二次創作など）を足し引きする */
  const onSelect = (promptId: string) => {
    const formattedText = formatPromptText(text)
    const categoryPrompt = categoryPrompts.find((prompt) => {
      return prompt.id === promptId
    })
    const promptText = categoryPrompt?.words.join(",") ?? ""
    const draftText = formattedText.includes(promptText)
      ? formattedText.replaceAll(promptText, "")
      : [formattedText, promptText].join(",")
    update(formatPromptText(draftText))
  }

  /** タグ（キーワード集・おすすめセット）を、全部入っていれば外し、そうでなければ足す */
  const toggleTags = (tags: readonly string[]) => {
    update(togglePromptTags(text, tags))
  }

  const addTags = (tags: readonly string[]) => {
    update(addPromptTags(text, tags))
  }

  const removeTags = (tags: readonly string[]) => {
    update(removePromptTags(text, tags))
  }

  return {
    text,
    categories,
    selectedIds,
    onSelect,
    toggleTags,
    addTags,
    removeTags,
  }
}
