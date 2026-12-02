import { useEffect, useRef } from "react"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import { getStudioTaskScene } from "~/routes/($lang).generation_.studio/utils/studio-scene-store"
import {
  buildGenerationRecipe,
  type GenerationRecipeSource,
} from "~/routes/($lang).generation._index/utils/generation-recipe"

type Props = {
  /** 投稿できた作品の ID（投稿前は null） */
  uploadedWorkId: string | null
  /** 生成情報を公開にしたときだけ付ける（構成にはプロンプトが入る） */
  isGenerationParamsPublic: boolean
  /** 作品の画像の元になった生成履歴（並び順。先頭の 1 枚の構成を付ける） */
  generationNanoids: string[]
  generationResults:
    | ReadonlyArray<GenerationRecipeSource & { nanoid?: string | null }>
    | null
    | undefined
}

/**
 * 生成履歴から投稿したら、その生成の構成（設定と 3D スタジオのシーン）を保存して作品に付ける。
 * 作品ページの「この構成で生成」から誰でも同じ構成で開ける。失敗しても投稿には関係ない
 */
export function useAttachGenerationRecipe(props: Props) {
  const attachedWorkId = useRef<string | null>(null)

  useEffect(() => {
    const workId = props.uploadedWorkId
    if (workId === null || attachedWorkId.current === workId) return
    if (!props.isGenerationParamsPublic) return
    const result = findFirstGenerationResult(
      props.generationNanoids,
      props.generationResults ?? [],
    )
    if (result === null) return
    attachedWorkId.current = workId
    void attachGenerationRecipe(workId, result.nanoid, result.source)
  }, [
    props.uploadedWorkId,
    props.isGenerationParamsPublic,
    props.generationNanoids,
    props.generationResults,
  ])
}

export const findFirstGenerationResult = (
  generationNanoids: string[],
  results: ReadonlyArray<GenerationRecipeSource & { nanoid?: string | null }>,
) => {
  for (const nanoid of generationNanoids) {
    const source = results.find((result) => result.nanoid === nanoid)
    if (source !== undefined) return { nanoid, source }
  }
  return null
}

const attachGenerationRecipe = async (
  workId: string,
  sourceNanoid: string,
  source: GenerationRecipeSource,
) => {
  try {
    const scene = await getStudioTaskScene(sourceNanoid)
    const recipe = buildGenerationRecipe(source, scene)
    const headers = await getViewerRequestHeaders({
      includeJsonContentType: true,
    })
    await fetch("/api/generation-recipes", {
      method: "POST",
      headers,
      body: JSON.stringify({ recipe, sourceNanoid, workId }),
    })
  } catch {
    // 付けられなくても投稿はできている
  }
}
