import { useLingui } from "@lingui/react/macro"
import { useMutation } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { useState } from "react"
import { toast } from "sonner"
import { markGenerationRequested } from "~/hooks/use-generation-done"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"

/** 1 回にまとめて頼める枚数 */
export const CUTOUT_MAX_BATCH = 10

const dispatchGenerationEvent = (name: string, detail?: unknown) => {
  if (typeof window === "undefined") return
  try {
    window.dispatchEvent(new CustomEvent(name, { detail }))
  } catch {
    // noop
  }
}

/**
 * 生成履歴の画像の背景を切り抜く（新しい生成はしない。元の履歴は残り、透過版が新しい履歴になる）。
 * 送信中の仮カード・完了のお知らせ（赤丸）は、ふつうの生成と同じイベントで動かす
 */
export function useGenerationCutout() {
  const { t, i18n } = useLingui()
  const [createCutout] = useMutation(createCutoutMutation)
  const [isLoading, setIsLoading] = useState(false)

  const run = async (nanoids: string[]): Promise<number> => {
    const targets = [...new Set(nanoids)].slice(0, CUTOUT_MAX_BATCH)
    if (targets.length === 0 || isLoading) return 0
    const key = `cutout-${Date.now()}-${Math.random().toString(36).slice(2)}`
    setIsLoading(true)
    dispatchGenerationEvent("generation:task-sending", {
      key,
      count: targets.length,
    })
    const created: string[] = []
    let message: string | null = null
    try {
      // 1 枚ずつ順に頼む（1 日の上限に届いたらそこで止める）
      for (const sourceNanoid of targets) {
        try {
          const result = await createCutout({ variables: { sourceNanoid } })
          const nanoid = result.data?.createImageGenerationCutout.nanoid
          if (nanoid) created.push(nanoid)
        } catch (error) {
          message = toLocalizedErrorMessage(
            i18n,
            error,
            t`背景を透過できませんでした`,
          )
          break
        }
      }
    } finally {
      setIsLoading(false)
      dispatchGenerationEvent("generation:task-sent", {
        key,
        count: created.length,
        nanoids: created,
      })
    }
    if (created.length > 0) {
      dispatchGenerationEvent("generation:task-requested")
      markGenerationRequested()
      toast(
        t`背景を透過しています（${created.length}枚）。できあがると履歴に出ます`,
      )
    }
    if (message) toast(message)
    return created.length
  }

  return { run, isLoading }
}

const createCutoutMutation = graphql(
  `mutation CreateImageGenerationCutout($sourceNanoid: String!) {
    createImageGenerationCutout(sourceNanoid: $sourceNanoid) {
      id
      nanoid
    }
  }`,
)
