import { useLocalStorage } from "usehooks-ts"

const STORAGE_KEY = "generation.transparentBackground"

/**
 * 背景を透過する（生成した画像の前景を切り抜いて、背景が透明な PNG にする）。ほかの生成設定と同じく localStorage に覚える
 */
export function useGenerationTransparentBackground() {
  const [stored, setStored] = useLocalStorage<boolean>(STORAGE_KEY, false, {
    initializeWithValue: false,
  })

  return [stored === true, (value: boolean) => setStored(value)] as const
}
