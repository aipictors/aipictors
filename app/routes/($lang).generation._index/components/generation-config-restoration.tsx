import { skipToken, useSuspenseQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { useSearchParams } from "@remix-run/react"
import { graphql } from "gql.tada"
import { useContext, useEffect } from "react"
import { toast } from "sonner"
import { config } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { fetchUserModel } from "~/lib/user-models/client"
import { GenerationConfigContext } from "~/routes/($lang).generation._index/contexts/generation-config-context"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useGenerationScheduler } from "~/routes/($lang).generation._index/hooks/use-generation-scheduler"
import { useRestoreGenerationNoise } from "~/routes/($lang).generation._index/hooks/use-restore-generation-noise"
import { useRestoreUserCheckpoint } from "~/routes/($lang).generation._index/hooks/use-restore-user-checkpoint"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import { toTaskSizeType } from "~/routes/($lang).generation._index/types/generation-size"
import {
  fetchGenerationRecipe,
  isGenerationRecipeId,
} from "~/routes/($lang).generation._index/utils/generation-recipe"
import { isWorkPromptPrivate } from "~/routes/($lang).generation._index/utils/is-work-prompt-private"
import { workTagsToPrompt } from "~/routes/($lang).generation._index/utils/work-tags-to-prompt"

type Props = {
  children: React.ReactNode
}

/**
 * URLからエディタの状態を復元する
 * @param props
 */
export function GenerationConfigRestoration(props: Props) {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)

  const context = useGenerationContext()

  const [, setScheduler] = useGenerationScheduler()
  const restoreNoise = useRestoreGenerationNoise()

  const userModelSelection = useUserModelSelection()

  const restoreUserCheckpoint = useRestoreUserCheckpoint()

  const [searchParams, setSearchParams] = useSearchParams()

  const ref = searchParams.get("ref")

  const workId = searchParams.get("work")

  const promptText = searchParams.get("prompts")

  const negativePromptText = searchParams.get("negativeprompts")

  const recipeId = searchParams.get("recipe")

  /** 作品ページの「この構成で生成」から来たときは Seed をランダム（-1）にする */
  const isRecipeSeedRandom = searchParams.get("seed") === "random"

  const { send } = GenerationConfigContext.useActorRef()

  /**
   * 読み込んだパラメータを URL から外す
   * 残しておくと、別のページから戻ったときや読み込み直したときに古い内容で上書きしてしまう
   */
  const removeParams = (names: string[]) => {
    const next = new URLSearchParams(window.location.search)
    for (const name of names) next.delete(name)
    setSearchParams(next, { replace: true, preventScrollReset: true })
  }

  const { data } = useSuspenseQuery(
    imageGenerationResultQuery,
    authContext.isLoggedIn && ref !== null
      ? { variables: { id: ref } }
      : skipToken,
  )

  const { data: work } = useSuspenseQuery(
    workQuery,
    workId !== null ? { variables: { id: workId } } : skipToken,
  )

  /**
   * URLのnanoidからタスクを復元
   */
  useEffect(() => {
    try {
      if (
        data !== null &&
        data !== undefined &&
        data.imageGenerationResult !== null &&
        data.imageGenerationResult !== undefined
      ) {
        const task = data.imageGenerationResult
        context.updateSettings(
          task.model.id,
          task.steps,
          task.model.type,
          task.sampler,
          task.scale,
          task.vae ?? "",
          task.prompt,
          task.negativePrompt,
          task.seed,
          toTaskSizeType(task),
          task.clipSkip,
          null,
          null,
          null,
          null,
        )
        setScheduler(task.scheduler ?? null)
        restoreNoise(task)
        void restoreUserCheckpoint(task.userCheckpointModelId)
        toast(t`タスクを復元しました。`, { position: "top-center" })
        removeParams(["ref", "work"])
        return
      }
    } catch (_error) {
      // captureException(error)
      toast(t`タスクの復元に失敗しました。`)
      removeParams(["ref"])
      return
    }

    try {
      if (
        work !== null &&
        work !== undefined &&
        work.work !== null &&
        work.work !== undefined
      ) {
        const workData = work.work
        // 生成情報を非公開にした作品は、投稿者本人にもプロンプトや設定を読み込まず、タグから下書きを作る
        const isPromptPrivate = isWorkPromptPrivate(workData.promptAccessType)
        const workPrompt = isPromptPrivate ? "" : (workData.prompt?.trim() ?? "")
        // Aipictors 以外で生成された作品はモデルやサンプラーが生成画面と合わないので、
        // 今の設定はそのままにプロンプトだけ読み込む
        if (
          isPromptPrivate ||
          !workData.isGeneration ||
          !workData.generationModelId
        ) {
          if (workPrompt.length > 0) {
            context.updatePromptAndNegativePrompt(
              workPrompt,
              workData.negativePrompt?.trim() ||
                context.config.negativePromptText,
            )
            toast(t`作品のプロンプトを読み込みました。`, {
              position: "top-center",
            })
          } else {
            // プロンプトが非公開・未登録の作品は、タグから下書きを作る
            const tagPrompt = workTagsToPrompt(
              workData.tagNames,
              context.promptCategories.flatMap((category) => category.prompts),
            )
            if (tagPrompt.length > 0) {
              context.updatePrompt(tagPrompt)
              toast(
                t`この作品はプロンプトが非公開のため、タグからプロンプトを作りました。`,
                { position: "top-center" },
              )
            } else {
              toast(
                t`この作品はプロンプトが非公開のため、読み込める情報がありませんでした。`,
                { position: "top-center" },
              )
            }
          }
          removeParams(["work"])
          return
        }
        if (workData) {
          context.updateSettings(
            workData.generationModelId ?? "",
            workData.steps ?? config.generationFeature.defaultStepsValue,
            // 作品の設定にはモデルの種類がないので、昔からの SD1 のまま読む（初期のモデルは SDXL）
            "SD1",
            workData.sampler ?? config.generationFeature.defaultSamplerValue,
            workData.scale ?? config.generationFeature.defaultScaleValue,
            workData.vae ?? config.generationFeature.defaultVaeValue,
            workData.prompt ?? config.generationFeature.defaultPromptValue,
            workData.negativePrompt ??
              config.generationFeature.defaultNegativePromptValue,
            -1,
            "SD1_512_512",
            workData.clipSkip ?? config.generationFeature.defaultClipSkipValue,
            null,
            null,
            null,
            null,
          )
          // 作品には Schedule type が残っていないので自動に戻す
          setScheduler(null)
          toast(t`タスクを復元しました。`, { position: "top-center" })
          removeParams(["work"])
          return
        }
      }
    } catch (_error) {
      // captureException(error)
      toast(t`タスクの復元に失敗しました。`)
      removeParams(["work"])
      return
    }
  }, [data?.imageGenerationResult.id, work?.work?.id])

  useEffect(() => {
    if (!promptText) return
    try {
      if (negativePromptText) {
        context.updatePromptAndNegativePrompt(promptText, negativePromptText)
      } else {
        context.updatePrompt(promptText)
      }
      toast(t`プロンプトを復元しました。`, { position: "top-center" })
    } catch (_error) {
      // captureException(error)
      toast(t`プロンプトの復元に失敗しました。`)
    }
    removeParams(["prompts", "negativeprompts"])
  }, [promptText])

  /** 構成の URL のみんなのモデル（チェックポイント）を選ぶ。無ければ今の選択を外す（公式モデルで生成した構成のため） */
  const applyRecipeCheckpoint = async (id: string | null) => {
    if (id === null) {
      if (userModelSelection.checkpoint) {
        userModelSelection.clearCheckpoint({ restore: false })
      }
      return
    }
    try {
      const model = await fetchUserModel(id)
      if (model.kind === "CHECKPOINT" && model.status === "READY") {
        userModelSelection.selectCheckpoint(model)
        return
      }
    } catch {
      // 読めないときは下で知らせる
    }
    toast(
      t`構成で使われたモデルを読み込めませんでした。削除された可能性があります`,
    )
  }

  /**
   * 構成の URL（/generation/recipe/:id → ?recipe=）から生成設定を読み込む（ログイン不要）
   */
  useEffect(() => {
    if (!isGenerationRecipeId(recipeId)) return
    let isCancelled = false
    void (async () => {
      const recipe = await fetchGenerationRecipe(recipeId)
      if (isCancelled) return
      removeParams(["recipe", "seed"])
      if (recipe === null) {
        toast(t`構成のURLを読み込めませんでした`)
        return
      }
      const c = recipe.config
      context.updateSettings(
        c.modelId,
        c.steps,
        c.modelType,
        c.sampler,
        c.scale,
        c.vae ?? "",
        c.prompt,
        c.negativePrompt,
        isRecipeSeedRandom ? -1 : c.seed,
        c.sizeType,
        c.clipSkip,
        null,
        null,
        null,
        null,
      )
      setScheduler(c.scheduler ?? null)
      await applyRecipeCheckpoint(c.userCheckpointModelId ?? null)
      toast(t`構成のURLから、生成設定を読み込みました`, {
        position: "top-center",
      })
    })()
    return () => {
      isCancelled = true
    }
  }, [recipeId])

  useEffect(() => {
    send({ type: "CLOSE_PREVIEW" })
  }, [])

  return props.children
}

const imageGenerationResultQuery = graphql(
  `query ImageGenerationResult($id: ID!) {
    imageGenerationResult(id: $id) {
      id
      steps
      sampler
      scheduler
      noisePreset
      noiseStrength
      scale
      vae
      prompt
      promptsText
      negativePrompt
      seed
      sizeType
      width
      height
      clipSkip
      userCheckpointModelId
      model {
        id
        type
      }
    }
  }`,
)

const workQuery = graphql(
  `query Work($id: ID!) {
    work(id: $id) {
      id
      generationModelId
      steps
      sampler
      scale
      vae
      prompt
      negativePrompt
      clipSkip
      isGeneration
      promptAccessType
      tagNames
    }
  }`,
)
