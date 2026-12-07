/**
 * 画面に出ている LoRA 欄（PC とスマホで別の欄がある）までスクロールして、少しの間光らせる
 * スマホでは LoRA 欄がプロンプトの下にあり、モデル一覧で LoRA を選んでも変わったことが見えないため
 */
export const revealLoraSection = () => {
  window.setTimeout(() => {
    const sections = document.querySelectorAll<HTMLElement>(
      "[data-generation-lora-section]",
    )
    for (const section of sections) {
      if (section.getClientRects().length === 0) continue
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches
      section.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
      })
      section.animate?.(
        [
          { boxShadow: "0 0 0 3px rgb(168 85 247 / 0.7)" },
          { boxShadow: "0 0 0 3px rgb(168 85 247 / 0.7)", offset: 0.5 },
          { boxShadow: "0 0 0 3px rgb(168 85 247 / 0)" },
        ],
        { duration: 1800, easing: "ease-out" },
      )
      return
    }
  }, 300)
}
