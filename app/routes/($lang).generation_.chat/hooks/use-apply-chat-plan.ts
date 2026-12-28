import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useGenerationScheduler } from "~/routes/($lang).generation._index/hooks/use-generation-scheduler"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import {
  type ChatGenerationPlan,
  shouldResetChatModel,
} from "~/routes/($lang).generation_.chat/utils/chat-generation-plan"

/**
 * 提案を生成画面の設定（右のパネルと同じもの）に入れる。
 * 生成の内容はここで入れた設定のまま、今までの生成ボタンの処理で確かめて送る
 */
export function useApplyChatPlan() {
  const context = useGenerationContext()
  const [, setScheduler] = useGenerationScheduler()
  const userModelSelection = useUserModelSelection()

  return (plan: ChatGenerationPlan, sourceImage: string | null) => {
    if (shouldResetChatModel(plan, userModelSelection.checkpoint !== null)) {
      // みんなのモデル（チェックポイント）を選んでいたら外す（提案のカードに出した公式モデルで作る）
      if (userModelSelection.checkpoint) {
        userModelSelection.clearCheckpoint({ restore: false })
      }
      context.updateModelId(
        plan.model.id,
        plan.model.type,
        true,
        plan.settings.vae ?? undefined,
      )
      context.updateSamplingSettings({
        sampler: plan.settings.sampler,
        scale: plan.settings.scale,
        steps: plan.settings.steps,
        clipSkip: plan.settings.clipSkip,
      })
      setScheduler(plan.settings.scheduler)
    }
    context.updateSizeType(plan.sizeType)
    context.updatePromptAndNegativePrompt(
      plan.promptText,
      plan.negativePromptText,
    )
    // 英語のタグで作るので「日本語で生成」は使わない
    context.changeLanguageUsedForPrompt(null)
    // 同じ設定でもう一度作れるように、Seed は毎回ランダム
    context.updateSeed(-1)

    if (plan.reference.kind === "i2i" && sourceImage !== null) {
      context.changeControlNetModuleAndModelAndImage(null, null, null, null, null)
      context.changeControlNetEnabled(false)
      context.changeI2iImageBase64(sourceImage)
      context.changeI2iDenoisingStrengthSize(plan.reference.strength)
      return
    }
    context.changeI2iImageBase64("")
    if (plan.reference.kind === "controlnet" && sourceImage !== null) {
      // ControlNet は 1 回ずつ（生成画面と同じ決まり）
      if (context.config.generationCount > 1) context.changeGenerationCount(1)
      context.changeControlNetModuleAndModelAndImage(
        plan.reference.model,
        plan.reference.module,
        sourceImage,
        null,
        plan.reference.weight,
      )
      context.changeControlNetEnabled(true)
      return
    }
    context.changeControlNetModuleAndModelAndImage(null, null, null, null, null)
    context.changeControlNetEnabled(false)
  }
}
