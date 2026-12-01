import { useLingui } from "@lingui/react/macro"
import { useSearchParams } from "@remix-run/react"
import { useEffect, useRef } from "react"
import { toast } from "sonner"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useImagesPerRequestPreference } from "~/routes/($lang).generation._index/hooks/use-images-per-request"
import { focusGenerationPerk } from "~/routes/($lang).generation._index/utils/generation-perk-focus"
import { type GenerationPerk, isGenerationPerk } from "~/utils/generation-perk"
import { trackGrowthEvent } from "~/utils/track-growth-event"

const HIGHLIGHT_CLASSES = [
  "rounded-lg",
  "ring-2",
  "ring-violet-500",
  "ring-offset-4",
  "ring-offset-background",
]

/**
 * 画面に出ている（PC とスマホで同じ設定が別の場所にもある）最初の設定の欄
 */
const findVisibleSection = (perk: GenerationPerk) => {
  const elements = document.querySelectorAll<HTMLElement>(
    `[data-generation-perk="${perk}"]`,
  )
  for (const element of elements) {
    if (element.getClientRects().length > 0) return element
  }
  return null
}

/**
 * ?perk=<機能>&from=<resume|success|hint> で、プランで使えるようになった機能を選んだ状態にする
 * - resume: 止められた操作（画像から生成など）から決済して戻ってきた（設定は保存されているので、そのまま続けられる）
 * - success: 決済後の画面の「〇〇を試す」
 * - hint: 生成画面の中の一度だけの案内
 * 設定の欄までスクロールして少しのあいだ枠を付ける（配置は変えない）
 */
export function GenerationPerkFromUrl() {
  const { t } = useLingui()
  const [searchParams, setSearchParams] = useSearchParams()
  const perkParam = searchParams.get("perk")
  const from = searchParams.get("from") ?? "unknown"
  const context = useGenerationContext()
  const [, setImagesPerRequest] = useImagesPerRequestPreference()
  const appliedRef = useRef(false)
  /** URL から perk を外しても止まらないように、後片付けは画面を離れるときだけ */
  const cleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => () => cleanupRef.current?.(), [])

  useEffect(() => {
    // 外したあとにまた付いたとき（生成画面の中の案内から）はもう一度選ぶ
    if (!isGenerationPerk(perkParam)) {
      appliedRef.current = false
      return
    }
    if (appliedRef.current) return
    appliedRef.current = true
    cleanupRef.current?.()
    const perk = perkParam

    const hasI2iImage = context.config.i2iImageBase64 !== ""

    if (perk === "count4") {
      // 上限（プランなら 4 枚）でまとめて作る
      setImagesPerRequest(null)
    }
    focusGenerationPerk(perk)

    const message = (() => {
      if (perk === "i2i") {
        return hasI2iImage
          ? t`選んでいた画像のまま「画像から生成」できます。`
          : t`「画像から生成」を開きました。もとにする画像を選んで生成できます。`
      }
      if (perk === "count4")
        return t`1回の生成で4枚まとめて作る設定にしました。`
      if (perk === "size") {
        return t`2048×2048 より大きいサイズも選べます。「比率」の指定から変えられます。`
      }
      if (perk === "repeat") {
        return t`続けて生成する回数を選べます。生成中に次の生成も始められます。`
      }
      return t`選んでいたモデルのまま生成できます。`
    })()

    toast(from === "resume" ? t`プランが使えるようになりました` : message, {
      description: from === "resume" ? message : undefined,
      position: "top-center",
      duration: 6000,
    })
    trackGrowthEvent("perk_apply", `${perk}:${from}`)

    // URL から外す（再読み込みで何度も出さない）
    const next = new URLSearchParams(searchParams)
    next.delete("perk")
    next.delete("from")
    setSearchParams(next, { replace: true, preventScrollReset: true })

    // 設定の欄が描かれるまで少し待つ
    let attempts = 0
    let highlighted: HTMLElement | null = null
    let removeTimer: ReturnType<typeof setTimeout> | null = null
    const findTimer = setInterval(() => {
      attempts += 1
      const section = perk === "model" ? null : findVisibleSection(perk)
      if (section === null && attempts < 15) return
      clearInterval(findTimer)
      if (section === null) return
      section.scrollIntoView({ behavior: "smooth", block: "center" })
      section.classList.add(...HIGHLIGHT_CLASSES)
      highlighted = section
      removeTimer = setTimeout(() => {
        section.classList.remove(...HIGHLIGHT_CLASSES)
        focusGenerationPerk(null)
      }, 3500)
    }, 300)

    cleanupRef.current = () => {
      clearInterval(findTimer)
      if (removeTimer !== null) clearTimeout(removeTimer)
      highlighted?.classList.remove(...HIGHLIGHT_CLASSES)
    }
  }, [perkParam])

  return null
}
