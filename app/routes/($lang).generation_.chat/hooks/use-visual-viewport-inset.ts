import { useEffect, useState } from "react"

/**
 * スマホでキーボードが出たときに隠れる高さ（iOS の Safari は画面の高さを変えないので、入力欄の下に余白を足して持ち上げる）
 */
export function useVisualViewportInset() {
  const [inset, setInset] = useState(0)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const update = () => {
      const hidden = window.innerHeight - viewport.height - viewport.offsetTop
      setInset(hidden > 80 ? Math.round(hidden) : 0)
    }
    update()
    viewport.addEventListener("resize", update)
    viewport.addEventListener("scroll", update)
    return () => {
      viewport.removeEventListener("resize", update)
      viewport.removeEventListener("scroll", update)
    }
  }, [])
  return inset
}
