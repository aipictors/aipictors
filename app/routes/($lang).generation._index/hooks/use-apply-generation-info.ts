import { useLingui } from "@lingui/react/macro"
import { toast } from "sonner"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useGenerationScheduler } from "~/routes/($lang).generation._index/hooks/use-generation-scheduler"
import { useRestoreGenerationNoise } from "~/routes/($lang).generation._index/hooks/use-restore-generation-noise"
import { toTaskSizeType } from "~/routes/($lang).generation._index/types/generation-size"
import type { GenerationInfoEntry } from "~/routes/($lang).generation._index/utils/generation-info-file"

/**
 * 生成情報（履歴の設定や読み込んだファイル）を生成画面の設定に入れる
 */
export function useApplyGenerationInfo() {
  const context = useGenerationContext()
  const [, setScheduler] = useGenerationScheduler()
  const restoreNoise = useRestoreGenerationNoise()
  const { t } = useLingui()

  return (entry: GenerationInfoEntry) => {
    context.updateSettings(
      entry.model.id,
      entry.steps,
      entry.model.type,
      entry.sampler,
      entry.scale,
      entry.vae ?? "",
      entry.prompt,
      entry.negativePrompt,
      entry.seed,
      toTaskSizeType(entry),
      entry.clipSkip,
      null,
      null,
      null,
      null,
    )
    setScheduler(entry.scheduler ?? null)
    restoreNoise(entry)
    toast(t({ message: `設定を復元しました`, context: "Settings restored" }))
  }
}
