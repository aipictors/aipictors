import { useRef, useState } from "react"

const DISMISSED_KEY = "aipictors.aiImageEditSuggestionDismissed"

const isDismissed = () => {
  try {
    return sessionStorage.getItem(DISMISSED_KEY) === "1"
  } catch {
    return false
  }
}

const dismiss = () => {
  try {
    sessionStorage.setItem(DISMISSED_KEY, "1")
  } catch {
    // 覚えられなければ、次も案内を出すだけ
  }
}

/** proceed: このまま生成する / edit: AI 画像修正を開く / cancel: 閉じただけ */
export type AiImageEditChoice = "proceed" | "edit" | "cancel"

/**
 * 生成を送る前に AI 画像修正を案内する。「このまま生成」を選んだら、タブを閉じるまで出さない
 */
export function useAiImageEditSuggestion() {
  const [isOpen, setIsOpen] = useState(false)
  const resolveRef = useRef<((choice: AiImageEditChoice) => void) | null>(null)

  const settle = (choice: AiImageEditChoice) => {
    // ボタンを押したあとの「閉じた」の知らせは、もう答えが出ているので何もしない
    if (resolveRef.current === null) return
    if (choice === "proceed") dismiss()
    resolveRef.current(choice)
    resolveRef.current = null
    setIsOpen(false)
  }

  const suggest = () => {
    if (isDismissed()) return Promise.resolve<AiImageEditChoice>("proceed")
    return new Promise<AiImageEditChoice>((resolve) => {
      resolveRef.current = resolve
      setIsOpen(true)
    })
  }

  return { isOpen, settle, suggest }
}
