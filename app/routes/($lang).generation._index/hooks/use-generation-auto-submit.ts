import { useLingui } from "@lingui/react/macro"
import { useEffect, useRef } from "react"
import { toast } from "sonner"
import { containsJapanese } from "~/hooks/use-content-text"
import { useR18Allowed } from "~/hooks/use-r18-allowed"
import { addQualityPrompt } from "~/lib/user-models/recommended-prompts"
import { useGenerationScheduler } from "~/routes/($lang).generation._index/hooks/use-generation-scheduler"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import {
  findRepresentativeModel,
  settingsForRepresentative,
} from "~/routes/($lang).generation._index/utils/representative-models"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { readGenerationPendingPrompt } from "~/routes/($lang).generation._index/utils/generation-simple-entry"

/**
 * かんたん入口のプロンプトを詳細画面のプロンプト欄に入れる。
 * 日本語なら既存の「日本語で生成」を使う（AI が日本語の文章からプロンプトを作る）
 */
export function useApplyGenerationEntryPrompt() {
  const context = useGenerationContext()
  return (prompt: string) => {
    context.updatePrompt(prompt)
    context.changeLanguageUsedForPrompt(containsJapanese(prompt) ? "jp" : null)
  }
}

type Props = {
  /**
   * 生成ボタンを押したときと同じ確認ができる状態か（ユーザー・モデル・コイン残高などが読めた）
   */
  isReady: boolean
  /**
   * 生成ボタンを押したときの処理（コイン不足の案内などもここで出る）
   */
  onSubmit: () => Promise<unknown>
}

/**
 * かんたん入口で「生成する」を押したあと（未ログインならログインのあと）に、詳細画面で生成を始める。
 * 生成ボタンを押したときと同じ処理を 1 回だけ呼ぶ。生成画面には送信欄がいくつかあるので、
 * 最初に保存を消した 1 つだけが呼ぶ
 */
export function useGenerationAutoSubmit(props: Props) {
  const context = useGenerationContext()

  const { t } = useLingui()

  const applyPrompt = useApplyGenerationEntryPrompt()

  const [, setScheduler] = useGenerationScheduler()

  const userModelSelection = useUserModelSelection()

  const isR18Allowed = useR18Allowed()

  /** おすすめの設定を入れたあとの、プロンプト欄の中身（品質タグつき） */
  const appliedPromptRef = useRef<string | null>(null)

  const hasSignedTerms = context.user?.hasSignedImageGenerationTerms === true

  const promptText = context.config.promptText

  const hasSubmittedRef = useRef(false)

  useEffect(() => {
    if (!props.isReady || hasSubmittedRef.current) return
    const pending = readGenerationPendingPrompt()
    if (pending === null) return

    // 画面に「おすすめの設定で作ります」と出しているので、イラスト向けの代表モデルとおすすめの設定
    // （サイズ・サンプラー・品質タグ・ネガティブ）に揃えてから、プロンプトを入れる。
    // 代表モデルが見つからないときは今の設定のまま
    if (appliedPromptRef.current === null) {
      const genre = isR18Allowed ? "r18-illustration" : "illustration"
      const model = findRepresentativeModel(genre, context.imageModels)
      if (model) {
        const settings = settingsForRepresentative(genre, model.name)
        if (userModelSelection.checkpoint) {
          userModelSelection.clearCheckpoint({ restore: false })
        }
        context.updateModelId(
          model.id,
          model.type,
          true,
          settings.vae ?? undefined,
        )
        context.updateSizeType(settings.sizeType)
        context.updateSamplingSettings({
          sampler: settings.sampler,
          scale: settings.scale,
          steps: settings.steps,
          clipSkip: settings.clipSkip,
        })
        setScheduler(settings.scheduler)
        const prompt = addQualityPrompt(pending.prompt, settings.qualityPrompt)
        context.updatePromptAndNegativePrompt(prompt, settings.negativePrompt)
        context.changeLanguageUsedForPrompt(
          containsJapanese(pending.prompt) ? "jp" : null,
        )
        appliedPromptRef.current = prompt
      } else {
        appliedPromptRef.current = pending.prompt
        applyPrompt(pending.prompt)
      }
      return
    }

    // 先にプロンプト欄に入れて、入ったあとの設定で生成する
    if (promptText !== appliedPromptRef.current) {
      applyPrompt(pending.prompt)
      return
    }

    // 利用規約への同意がまだなら、同意のボタンを押してもらう（同意すると読み込み直すので、そのあと始める）
    if (!hasSignedTerms) {
      // 送信欄がいくつあっても 1 つだけ出す
      toast(
        t`「生成」を押して利用規約に同意すると、入力したプロンプトで生成が始まります`,
        { id: "generation-entry-terms", position: "top-center" },
      )
      return
    }

    hasSubmittedRef.current = true
    void props.onSubmit()
  }, [props.isReady, promptText, hasSignedTerms])
}
