import { useLingui } from "@lingui/react/macro"
import { useEffect } from "react"
import { toast } from "sonner"
import { TRIAL_DAYS, useLiteOffer } from "~/hooks/use-lite-offer"
import { useLocale } from "~/hooks/use-locale"
import { trackGrowthEvent } from "~/utils/track-growth-event"
import { toLocalePathPrefix } from "~/utils/locale-path"

const STORAGE_KEY = "aipictors-generation-plan-hint-date"

/**
 * 今日（日本時間）の日付。案内は 1 日 1 回まで
 */
export const toJstDateText = (now: Date) =>
  new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10)

/**
 * 無料の人の生成が終わった直後に、プランなら 1 回で 4 枚作れることを 1 行で知らせる（1 日 1 回）
 * 画像が出来上がった瞬間がいちばん「もっと作りたい」と思う場面なので、ここで伝える
 */
export function useGenerationPlanHint(isEnabled: boolean) {
  const locale = useLocale()
  const { t: tl } = useLingui()
  const liteOffer = useLiteOffer().offer

  useEffect(() => {
    // お試しか初月半額かが分かってから出す
    if (!isEnabled || liteOffer === "unknown" || liteOffer === "none") return
    const isTrial = liteOffer === "trial"
    const onCompleted = () => {
      const today = toJstDateText(new Date())
      try {
        if (window.localStorage.getItem(STORAGE_KEY) === today) return
        window.localStorage.setItem(STORAGE_KEY, today)
      } catch (_error) {
        // 覚えておけないときは出さない（終わるたびに出てしまうため）
        return
      }
      trackGrowthEvent("gen_done_view", "free")
      if (isTrial) trackGrowthEvent("trial_view", "gen_done")
      toast(
        isTrial
          ? tl`生成できました。プランなら同じ1回で4枚。ライトは${TRIAL_DAYS}日間無料で試せます（その後 ¥480/月）`
          : tl`生成できました。プランなら同じ1回で4枚まとめて作れます（初月半額）`,
        {
          duration: 8000,
          action: {
            label: tl`プランを見る`,
            onClick: () => {
              trackGrowthEvent("gen_done_click", "free")
              if (isTrial) trackGrowthEvent("trial_click", "gen_done")
              window.open(
                `${toLocalePathPrefix(locale)}/plus#plans`,
                "_blank",
                "noopener",
              )
            },
          },
        },
      )
    }
    window.addEventListener("generation:task-completed", onCompleted)
    return () =>
      window.removeEventListener("generation:task-completed", onCompleted)
  }, [isEnabled, locale, liteOffer])
}
