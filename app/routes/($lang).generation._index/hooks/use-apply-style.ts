import { useLingui } from "@lingui/react/macro"
import { toast } from "sonner"
import {
  mergeStyleNegative,
  mergeStylePrompt,
} from "~/lib/style-presets/merge-style-prompt"
import {
  buildStyleNegative,
  buildStylePrompt,
  type StyleGalleryModel,
  type StylePreset,
} from "~/lib/style-presets/style-presets"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"

/** 画面に出ているプロンプト欄（PC とスマホで別の欄がある）にフォーカスして末尾へ */
export const focusPromptField = () => {
  window.setTimeout(() => {
    const fields = document.querySelectorAll<HTMLTextAreaElement>(
      "textarea[data-generation-prompt]",
    )
    for (const field of fields) {
      if (field.getClientRects().length === 0) continue
      field.focus({ preventScroll: false })
      const end = field.value.length
      field.setSelectionRange(end, end)
      return
    }
    // スマホはプロンプトが下の入力バーにまとまっているので、押して入力シートを開く
    for (const opener of document.querySelectorAll<HTMLElement>(
      "[data-generation-prompt-opener]",
    )) {
      if (opener.getClientRects().length === 0) continue
      opener.click()
      return
    }
  }, 400)
}

/**
 * スタイル見本のモデルとプロンプト（品質タグ・スタイルのタグ・ネガティブ）を生成画面に入れる
 * 今のプロンプト本文は消さず、そのあと被写体を書けるようにプロンプト欄へフォーカスする
 */
export const useApplyStyle = () => {
  const { t } = useLingui()
  const context = useGenerationContext()
  const selection = useUserModelSelection()

  return (style: StylePreset, galleryModel: StyleGalleryModel) => {
    const official = context.imageModels.find((item) =>
      item.name.startsWith(galleryModel.modelName),
    )
    if (official) {
      if (selection.checkpoint) selection.clearCheckpoint({ restore: false })
      context.updateModelId(official.id, official.type)
    }
    context.updatePromptAndNegativePrompt(
      mergeStylePrompt(
        context.config.promptText,
        buildStylePrompt(style, galleryModel),
      ),
      mergeStyleNegative(
        context.config.negativePromptText,
        buildStyleNegative(style, galleryModel),
      ),
    )
    toast(t`スタイルを入れました。描きたいものを書いてください`, {
      position: "top-center",
    })
    focusPromptField()
    return official !== undefined
  }
}
