import { useSyncExternalStore } from "react"
import type { GenerationPerk } from "~/utils/generation-perk"

let current: GenerationPerk | null = null

const listeners = new Set<() => void>()

/**
 * 決済のあとなどに、プランで使えるようになった機能の設定を開いた状態にする（設定の部品が読む）
 */
export const focusGenerationPerk = (perk: GenerationPerk | null) => {
  current = perk
  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useGenerationPerkFocus() {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  )
}
