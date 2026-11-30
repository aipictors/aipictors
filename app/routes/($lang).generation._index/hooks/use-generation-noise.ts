import { useLocalStorage } from "usehooks-ts"
import {
  clampGenerationNoiseStrength,
  GENERATION_NOISE_DEFAULT_STRENGTH,
  type GenerationNoisePresetId,
  isGenerationNoisePresetId,
} from "~/routes/($lang).generation._index/utils/generation-noise"

const STORAGE_KEY = "generation.noise"

type Stored = { preset: string | null; strength: number }

export type GenerationNoiseSetting = {
  preset: GenerationNoisePresetId | null
  strength: number
}

/**
 * ノイズ法の種類と強さ。ほかの生成設定と同じく localStorage に覚える
 */
export function useGenerationNoise() {
  const [stored, setStored] = useLocalStorage<Stored>(
    STORAGE_KEY,
    { preset: null, strength: GENERATION_NOISE_DEFAULT_STRENGTH },
    { initializeWithValue: false },
  )

  const value: GenerationNoiseSetting = {
    preset: isGenerationNoisePresetId(stored?.preset) ? stored.preset : null,
    strength:
      typeof stored?.strength === "number" && Number.isFinite(stored.strength)
        ? clampGenerationNoiseStrength(stored.strength)
        : GENERATION_NOISE_DEFAULT_STRENGTH,
  }

  const setValue = (next: Partial<GenerationNoiseSetting>) => {
    setStored({ ...value, ...next })
  }

  return [value, setValue] as const
}
