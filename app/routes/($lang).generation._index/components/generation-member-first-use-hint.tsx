import { useLazyQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { useSearchParams } from "@remix-run/react"
import { graphql } from "gql.tada"
import { useEffect, useRef } from "react"
import { toast } from "sonner"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import {
  shouldShowMemberFirstUseHint,
  toGenerationPerkPath,
} from "~/utils/generation-perk"
import { trackGrowthEvent } from "~/utils/track-growth-event"

const STORAGE_PREFIX = "generation.memberFirstUseHint:"

const hasShown = (passId: string) => {
  try {
    return window.localStorage.getItem(`${STORAGE_PREFIX}${passId}`) !== null
  } catch (_error) {
    // 覚えておけない端末では出さない（毎回出してしまうため）
    return true
  }
}

const markShown = (passId: string) => {
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${passId}`, "1")
  } catch (_error) {
    // 出せないだけ
  }
}

/**
 * 契約から 3 日たっても生成していない人に、生成画面の中で一度だけ、控えめに（トーストで）プランの機能を案内する
 * 契約の直後に生成しなかった人ほど 1 か月で解約していたため。メール・プッシュ通知は送らない。
 * 出したら（閉じても押しても）同じ契約では二度と出さない。契約から 14 日を過ぎた人には出さない（「使っていない」系の案内は解約を早める）
 */
export function GenerationMemberFirstUseHint() {
  const { t } = useLingui()
  const context = useGenerationContext()
  const [, setSearchParams] = useSearchParams()
  const pass = context.currentPass
  const checkedRef = useRef(false)

  const [loadLatestTask] = useLazyQuery(latestImageGenerationTaskQuery, {
    fetchPolicy: "network-only",
  })

  const passType = pass?.type ?? null
  const passId = pass?.id ?? null
  const passCreatedAt = pass?.createdAt ?? null

  useEffect(() => {
    if (checkedRef.current) return
    if (passId === null || passCreatedAt === null) return
    const now = Math.floor(Date.now() / 1000)
    // 生成を問い合わせる前に、日数と表示済みかで絞る
    const isInWindow = shouldShowMemberFirstUseHint({
      passType,
      passCreatedAt,
      latestTaskAt: null,
      now,
    })
    if (!isInWindow || hasShown(passId)) return
    checkedRef.current = true

    let isCancelled = false
    const timer = setTimeout(async () => {
      const result = await loadLatestTask().catch(() => null)
      if (isCancelled || !result?.data?.viewer) return
      const [latest] = result.data.viewer.imageGenerationTasks
      const latestTaskAt =
        latest === undefined ? null : (latest.completedAt ?? now)
      if (
        !shouldShowMemberFirstUseHint({
          passType,
          passCreatedAt,
          latestTaskAt,
          now,
        })
      ) {
        return
      }
      markShown(passId)
      trackGrowthEvent("member_first_use_view", passType ?? "unknown")
      let isClicked = false
      toast(t`プランの機能を試してみませんか`, {
        description: t`1回で4枚まとめて作れます。画像から生成も使えます。`,
        duration: 15000,
        action: {
          label: t`4枚まとめて試す`,
          onClick: () => {
            isClicked = true
            trackGrowthEvent("member_first_use_click", passType ?? "unknown")
            const [, search] = toGenerationPerkPath("count4", "hint").split("?")
            setSearchParams(new URLSearchParams(search), {
              replace: true,
              preventScrollReset: true,
            })
          },
        },
        onDismiss: () => {
          if (isClicked) return
          trackGrowthEvent("member_first_use_dismiss", passType ?? "unknown")
        },
      })
    }, 2500)

    return () => {
      isCancelled = true
      clearTimeout(timer)
    }
  }, [passId, passCreatedAt, passType])

  return null
}

/** いちばん新しい生成（生成中なら completedAt が null） */
const latestImageGenerationTaskQuery = graphql(
  `query LatestImageGenerationTaskForHint {
    viewer {
      id
      imageGenerationTasks(offset: 0, limit: 1) {
        id
        completedAt
      }
    }
  }`,
)
