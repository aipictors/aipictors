import { useGenerationNoise } from "~/routes/($lang).generation._index/hooks/use-generation-noise"
import { toRestoredGenerationNoise } from "~/routes/($lang).generation._index/utils/generation-noise"

/**
 * 履歴の設定を再利用するとき、ノイズ法の種類と強さも履歴と同じにする
 */
export function useRestoreGenerationNoise() {
  const [, setNoise] = useGenerationNoise()
  return (task: Parameters<typeof toRestoredGenerationNoise>[0]) => {
    const next = toRestoredGenerationNoise(task)
    if (next !== null) setNoise(next)
  }
}
