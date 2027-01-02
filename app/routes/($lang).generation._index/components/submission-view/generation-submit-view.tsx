import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import {
  useApolloClient,
  useMutation,
  useQuery,
  useSuspenseQuery,
} from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { useSearchParams } from "@remix-run/react"
import { useContext, useEffect, useState } from "react"
import { toast } from "sonner"
import { useBoolean, useMediaQuery } from "usehooks-ts"
import { AppFixedContent } from "~/components/app/app-fixed-content"
import { VerificationDialog } from "~/components/verification-dialog"
import { AuthContext } from "~/contexts/auth-context"
import { useIpAddress } from "~/hooks/use-ip-address"
import { useNavigate } from "~/lib/app/locale-router"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import { getOriginalErrorMessage } from "~/lib/server-error-messages"
import { cn } from "~/lib/utils"
import { IMAGE_EDIT_DAILY_LIMIT } from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import { AiImageEditSuggestionDialog } from "~/routes/($lang).generation._index/components/submission-view/ai-image-edit-suggestion-dialog"
import { GeminiImageModificationDialog } from "~/routes/($lang).generation._index/components/submission-view/gemini-image-modification-dialog"
import { GenerationCoinShortageDialog } from "~/routes/($lang).generation._index/components/submission-view/generation-coin-shortage-dialog"
import { GenerationGeminiAllowanceNotice } from "~/routes/($lang).generation._index/components/submission-view/generation-gemini-allowance-notice"
import { GenerationGeminiLimitDialog } from "~/routes/($lang).generation._index/components/submission-view/generation-gemini-limit-dialog"
import {
  GenerationNoticeBanner,
  GenerationNoticeDialog,
  useGenerationMaintenance,
} from "~/routes/($lang).generation._index/components/submission-view/generation-notice"
import { GenerationPlanUpgradeDialog } from "~/routes/($lang).generation._index/components/submission-view/generation-plan-upgrade-dialog"
import { GenerationPremiumCoinConfirmDialog } from "~/routes/($lang).generation._index/components/submission-view/generation-premium-coin-confirm-dialog"
import { GenerationSubmitOperationParts } from "~/routes/($lang).generation._index/components/submission-view/generation-submit-operation-parts"
import { LiteDayTrialFollowupDialog } from "~/routes/($lang).generation._index/components/submission-view/lite-day-trial-followup-dialog"
import { GenerationMobileTabContext } from "~/routes/($lang).generation._index/contexts/generation-mobile-tab-context"
import { useAiImageEditSuggestion } from "~/routes/($lang).generation._index/hooks/use-ai-image-edit-suggestion"
import { useGeminiAllowance } from "~/routes/($lang).generation._index/hooks/use-gemini-allowance"
import { useGenerationAutoSubmit } from "~/routes/($lang).generation._index/hooks/use-generation-auto-submit"
import {
  useGenerationCoinSummary,
  useGenerationCoinSummaryRefresh,
} from "~/routes/($lang).generation._index/hooks/use-generation-coin-summary"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useGenerationFaceFix } from "~/routes/($lang).generation._index/hooks/use-generation-face-fix"
import { useGenerationNoise } from "~/routes/($lang).generation._index/hooks/use-generation-noise"
import { useGenerationNoticeConfirm } from "~/routes/($lang).generation._index/hooks/use-generation-notice-confirm"
import { useGenerationQuery } from "~/routes/($lang).generation._index/hooks/use-generation-query"
import { useGenerationRequestCoinCost } from "~/routes/($lang).generation._index/hooks/use-generation-request-coin-cost"
import { useGenerationScheduler } from "~/routes/($lang).generation._index/hooks/use-generation-scheduler"
import { useGenerationTaskMutations } from "~/routes/($lang).generation._index/hooks/use-generation-task-mutations"
import { useGenerationTransparentBackground } from "~/routes/($lang).generation._index/hooks/use-generation-transparent-background"
import { useIsEditingTextField } from "~/routes/($lang).generation._index/hooks/use-is-editing-text-field"
import { usePremiumCoinConfirm } from "~/routes/($lang).generation._index/hooks/use-premium-coin-confirm"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import { isImageEditInstruction } from "~/routes/($lang).generation._index/utils/ai-image-edit-suggestion"
// 追加: 診断ログ
import {
  logError,
  logInfo,
  logWarn,
} from "~/routes/($lang).generation._index/utils/client-diagnostics-logger"
import {
  findFreeCompositionControlNet,
  SHOW_CONTROL_NET_EVENT,
} from "~/routes/($lang).generation._index/utils/controlnet-methods"
import { isControlNetSupportedModel } from "~/routes/($lang).generation._index/utils/controlnet-support"
import { toDitCheckModelName } from "~/routes/($lang).generation._index/utils/dit-models"
import { findGenerationSubmitBlock } from "~/routes/($lang).generation._index/utils/find-generation-submit-block"
import { publishGenerationCoinSummary } from "~/routes/($lang).generation._index/utils/generation-coin-store"
import { toGenerationNoiseInput } from "~/routes/($lang).generation._index/utils/generation-noise"
import { openGenerationPlanUpgrade } from "~/routes/($lang).generation._index/utils/generation-plan-upgrade-store"
import {
  clearGenerationPendingPrompt,
  readGenerationPendingPrompt,
  savePrefersAdvancedEntry,
} from "~/routes/($lang).generation._index/utils/generation-simple-entry"
import {
  PREMIUM_COIN_GENERATION_DISABLED_SHORTAGE_MESSAGE,
  toGenerationCoinBalance,
} from "~/routes/($lang).generation._index/utils/generation-submit-coin"
import {
  signImageGenerationTermsMutation,
  ViewerTokenQuery,
  viewerCurrentPassQuery,
  viewerLineUserIdQuery,
  viewerUserQuery,
} from "~/routes/($lang).generation._index/utils/generation-submit-queries"
import type { PhotoInpaintOptions } from "~/routes/($lang).generation._index/utils/photo-composite"
import {
  getPhotoComposite,
  isPhotoCompositeActive,
  photoCompositeSizeOf,
  renderPhotoCompositeMask,
} from "~/routes/($lang).generation._index/utils/photo-composite"
import {
  estimateGeminiCoinUse,
  estimatePremiumCoinUse,
} from "~/routes/($lang).generation._index/utils/premium-coin-confirm"
import { requestGenerationTasks } from "~/routes/($lang).generation._index/utils/request-generation-tasks"
import { usePremiumCoinGenerationSetting } from "~/routes/($lang).settings/components/premium-coin-generation-setting"
import { trackGrowthEvent } from "~/utils/track-growth-event"
import { uploadPublicImage } from "~/utils/upload-public-image"

type Props = {
  termsText: string
  /**
   * スマホで生成ボタンの上に出すプロンプト欄
   */
  composer?: React.ReactNode
  centerSubmitButton?: boolean
  onReadyToSubmit?: (submit: (() => Promise<unknown>) | null) => void
  submitButtonTarget?: HTMLDivElement | null
  isComposerSubmit?: boolean
}

export function GenerationSubmissionView(props: Props) {
  const context = useGenerationContext()

  const [scheduler] = useGenerationScheduler()

  const [faceFix] = useGenerationFaceFix()
  const [transparentBackground] = useGenerationTransparentBackground()

  const [noise] = useGenerationNoise()

  const userModelSelection = useUserModelSelection()

  const queryData = useGenerationQuery()

  const navigate = useNavigate()

  const isDesktop = useMediaQuery("(min-width: 768px)")

  const isEditingTextField = useIsEditingTextField()

  const {
    isPremiumCoinConfirmEnabled,
    setIsPremiumCoinConfirmEnabled,
    premiumCoinConfirmAmount,
    settlePremiumCoinConfirm,
    confirmPremiumCoinUse,
  } = usePremiumCoinConfirm()

  const {
    generationNotice,
    generationNoticeDialogMode,
    setGenerationNoticeDialogMode,
    settleGenerationNotice,
    confirmGenerationNotice,
  } = useGenerationNoticeConfirm()

  const aiImageEditSuggestion = useAiImageEditSuggestion()

  const [isAiImageEditOpen, setIsAiImageEditOpen] = useState(false)

  // 画像生成のメンテナンス中は生成ボタンを押せなくする（帯は生成画面の枠に出す）
  const generationMaintenance = useGenerationMaintenance()

  const [beforeGenerationParams, setBeforeGenerationParams] = useState("")

  // コインが足りないときの案内（プラン・コイン購入）
  const [isCoinShortageOpen, setIsCoinShortageOpen] = useState(false)

  const [isGeminiLimitOpen, setIsGeminiLimitOpen] = useState(false)

  // プレミアムコインの確認で「Gemini の枠を超えるため」と伝えるか
  const [isPremiumCoinForGemini, setIsPremiumCoinForGemini] = useState(false)

  const authContext = useContext(AuthContext)

  const apolloClient = useApolloClient()

  const { t: tl, i18n } = useLingui()

  const { coinSummary, loadCoinSummary } = useGenerationCoinSummary({
    isLoggedIn: authContext.isLoggedIn,
  })

  // 「生成にプレミアムコインを使わない」設定なら、残りの判定・表示はフリーコインだけ
  const isPremiumCoinGenerationDisabled =
    usePremiumCoinGenerationSetting().isDisabled

  const { data: tokenData } = useQuery(ViewerTokenQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
  })

  // IPアドレス取得
  const { ipInfo } = useIpAddress()

  const isGeminiModelSelected =
    context.config.modelType === "GEMINI" ||
    context.config.modelId === "gemini-2.5-flash-image" ||
    context.config.modelId === "gemini-3.1-flash-image-preview"

  const { allowance: geminiAllowance, refetch: refetchGeminiAllowance } =
    useGeminiAllowance({
      isEnabled: isGeminiModelSelected && authContext.isLoggedIn,
    })

  const { data: pass, refetch: refetchPass } = useQuery(
    viewerCurrentPassQuery,
    {
      skip: authContext.isLoading || authContext.isNotLoggedIn,
    },
  )

  const getSelectedModelName = () =>
    toDitCheckModelName({
      officialModelName: context.imageModels.find(
        (model) => model.id === context.config.modelId,
      )?.name,
      userCheckpointBaseModel: userModelSelection.checkpoint?.baseModel,
    })

  const {
    createTask,
    isCreatingTask,
    createFluxTask,
    createGeminiTask,
    createReservedTask,
  } = useGenerationTaskMutations({
    isDesktop,
    setIsCoinShortageOpen,
    // 枚数はページを開いたときの値なので、途中で使い切った人は送ってから分かる
    onVerifyRequired: () => openVerificationModal(),
    onImageEditLimit: () =>
      openGenerationPlanUpgrade({
        requiredPlan: "STANDARD",
        title: tl`今日の「画像から生成」は上限まで使いました`,
        description: tl`画像から生成と部分修正は、ライトでは合わせて1日${IMAGE_EDIT_DAILY_LIMIT.LITE}回まで、無料では部分修正だけ1日${IMAGE_EDIT_DAILY_LIMIT.FREE}回まで使えます。次の0時（日本時間）に回数が戻ります。スタンダード以上は回数の制限がありません。`,
        source: "image_edit_limit",
        freeAlternative:
          context.config.i2iImageBase64 !== "" &&
          isControlNetSupportedModel({
            modelType: context.config.modelType,
            modelName: getSelectedModelName(),
          })
            ? {
                label: tl`構図だけ引き継いで続ける`,
                description: tl`選んだ画像の輪郭や配置を参考にした生成なら、今日もこのまま作れます。顔や色は引き継ぎません。`,
                onSelect: () => onUseImageAsComposition(),
              }
            : undefined,
      }),
  })

  const { data: lineUserId } = useQuery(viewerLineUserIdQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
  })

  const [signTerms, { loading: isSigningTerms }] = useMutation(
    signImageGenerationTermsMutation,
    {
      refetchQueries: [viewerCurrentPassQuery],
      awaitRefetchQueries: true,
    },
  )

  /**
   * 規約に同意する
   */
  const onSignTerms = async () => {
    try {
      await signTerms({ variables: { input: { version: 1 } } })
      toast(tl`画像生成の利用規約に同意しました`)
      window.location.reload()
    } catch (error) {
      if (error instanceof Error) {
        toast(toDisplayErrorMessage(error))
      }
    }
  }

  /**
   * 同じSeedでリクエストを行ったかどうか、同じならエラーを表示する
   */
  const checkSameBeforeRequestAndToast: (
    modelName: string,
    generationType: string,
    i2iFileUrl: string,
  ) => boolean = (modelName, generationType, i2iFileUrl) => {
    const generationParams = {
      model: modelName,
      vae: context.config.vae ?? "",
      prompt: context.config.promptText,
      negativePrompt: context.config.negativePromptText,
      seed: context.config.seed,
      steps: context.config.steps,
      scale: context.config.scale,
      sampler: context.config.sampler,
      scheduler: scheduler,
      faceFix,
      clipSkip: context.config.clipSkip,
      sizeType: context.config
        .sizeType as IntrospectionEnum<"ImageGenerationSizeType">,
      type: generationType,
      i2iFileUrl: i2iFileUrl,
      t2tImageUrl: i2iFileUrl,
      t2tDenoisingStrengthSize:
        context.config.i2iDenoisingStrengthSize.toString(),
      noise: noise.preset === null ? null : noise,
    }
    const generationParamsJson = JSON.stringify(generationParams)
    if (beforeGenerationParams === generationParamsJson) {
      toast(
        tl`前回と同じ生成条件での連続生成はできません。Seedを変更してください。`,
      )
      return true
    }
    if (context.config.seed !== -1) {
      setBeforeGenerationParams(generationParamsJson)
    }
    return false
  }

  const getControlNetImageUrl = async (base64: string | null) => {
    if (base64 === null) {
      return null
    }

    const userNanoid = context.user?.nanoid ?? null
    if (userNanoid === null) {
      navigate("/new/profile")
      return null
    }

    const viewerToken = tokenData?.viewer?.token
    if (!viewerToken) {
      logError({
        source: "GenerationSubmit",
        message: "Viewer token missing for ControlNet upload",
      })
      toast(tl`認証エラーが発生しました。ログインし直してください。`)
      return null
    }

    const controlNetImageUrl = await uploadPublicImage(base64, viewerToken)

    if (controlNetImageUrl === "") return null

    return controlNetImageUrl
  }

  // 認証モーダルの開閉
  const {
    value: isOpenVerificationModal,
    setTrue: openVerificationModal,
    setFalse: closeVerificationModal,
  } = useBoolean()

  const appContext = useContext(AuthContext)

  const { data = null } = useSuspenseQuery(viewerUserQuery, {
    skip: appContext.isLoading || appContext.isNotLoggedIn,
  })

  const generatedCount = data?.viewer?.user.generatedCount ?? 0

  /**
   * 「画像から生成」の画像を ControlNet に移す（無料で使える。構図だけ引き継ぐ）
   */
  const onUseImageAsComposition = () => {
    const controlNet = findFreeCompositionControlNet(context.config.modelType)
    const image = context.config.i2iImageBase64
    context.changeI2iImageBase64("")
    context.changeControlNetModuleAndModelAndImage(
      controlNet.model,
      controlNet.module,
      image,
      null,
      controlNet.weight,
    )
    window.dispatchEvent(new Event(SHOW_CONTROL_NET_EVENT))
    toast(tl`画像を構図の参考に設定しました。そのまま生成できます`)
  }

  /**
   * タスクを作成ボタンを押したときのコールバック
   */
  const onCreateTask = async () => {
    // 送信開始ログ
    logInfo({
      source: "GenerationSubmit",
      message: "Submit start",
      details: {
        plan: context.currentPass?.type ?? null,
        modelId: context.config.modelId,
        modelType: context.config.modelType,
        sizeType: context.config.sizeType,
        promptLength: context.config.promptText.length,
        negativePromptLength: context.config.negativePromptText.length,
        generationCount: context.config.generationCount,
        hasI2iImage: Boolean(context.config.i2iImageBase64),
        upscaleSize: context.config.upscaleSize,
      },
    })

    if (generationMaintenance.enabled) {
      toast(tl`画像生成はメンテナンス中です`)
      return
    }

    if (!(await confirmGenerationNotice())) {
      logInfo({
        source: "GenerationSubmit",
        message: "Cancelled: generation notice",
        details: { kind: generationNotice?.kind ?? null },
      })
      return
    }

    const isStandardOrPremium =
      context.currentPass?.type === "STANDARD" ||
      context.currentPass?.type === "PREMIUM"

    const isLiteOrStandardOrPremium =
      context.currentPass?.type === "LITE" ||
      context.currentPass?.type === "STANDARD" ||
      context.currentPass?.type === "PREMIUM"

    if (
      !context.currentPass?.type &&
      !lineUserId?.viewer?.lineUserId &&
      !pass?.viewer?.currentPass?.type &&
      generatedCount >= 10 &&
      !isExistedPreviousPass
    ) {
      logWarn({
        source: "GenerationSubmit",
        message: "Blocked: verification required",
        details: { generatedCount },
      })
      await refetchPass()
      if (!pass?.viewer?.currentPass?.type) {
        toast(tl`本人確認が完了していません。本人確認を完了してください。`)
        openVerificationModal()
        return
      }
    }

    /**
     * 生成種別
     */
    // 写真への合成（Gemini・FLUX は部分的な描き直しができないので、ふつうの「画像から生成」になる）
    const isPhotoComposite =
      isPhotoCompositeActive(
        getPhotoComposite(),
        context.config.i2iImageBase64,
      ) &&
      context.config.modelType !== "GEMINI" &&
      context.config.modelType !== "FLUX"
    const generationType =
      context.config.i2iImageBase64 &&
      (isLiteOrStandardOrPremium || context.config.modelType === "GEMINI")
        ? isPhotoComposite
          ? "INPAINTING"
          : "IMAGE_TO_IMAGE"
        : "TEXT_TO_IMAGE"

    logInfo({
      source: "GenerationSubmit",
      message: "Decided generationType",
      details: { generationType },
    })

    const selectedModelName = getSelectedModelName()

    const submitBlock = findGenerationSubmitBlock({
      config: context.config,
      passType: context.currentPass?.type,
      generationType,
      inProgressImageGenerationTasksCount,
      maxTasksCount,
      modelName: selectedModelName,
    })

    if (submitBlock !== null) {
      logWarn({ source: "GenerationSubmit", ...submitBlock.log })
      if (submitBlock.planGate) {
        openGenerationPlanUpgrade({
          ...submitBlock.planGate,
          title: i18n._(submitBlock.planGate.title),
          description: i18n._(submitBlock.planGate.description),
          freeAlternative:
            submitBlock.planGate.source === "i2i" &&
            isControlNetSupportedModel({
              modelType: context.config.modelType,
              modelName: selectedModelName,
            })
              ? {
                  label: tl`無料で続ける（構図だけ引き継ぐ）`,
                  description: tl`プランに入らなくても、選んだ画像の輪郭や配置を参考にして新しい絵を作れます。顔や色は引き継ぎません。`,
                  onSelect: onUseImageAsComposition,
                }
              : undefined,
        })
        return
      }
      if (submitBlock.isTopCenterOnMobile && !isDesktop) {
        toast(i18n._(submitBlock.toast), { position: "top-center" })
      } else {
        toast(i18n._(submitBlock.toast))
      }
      return
    }

    // 元の画像のどこを直すかを書いているなら、その指示が通る AI 画像修正を案内する
    if (
      generationType === "IMAGE_TO_IMAGE" &&
      context.config.modelType !== "GEMINI" &&
      context.config.controlNetImageBase64 === null &&
      isImageEditInstruction(context.config.promptText)
    ) {
      const choice = await aiImageEditSuggestion.suggest()
      trackGrowthEvent("ai_image_edit_suggestion", choice)
      if (choice === "edit") setIsAiImageEditOpen(true)
      if (choice !== "proceed") return
    }

    const userId = context.user?.id ?? null
    if (userId === null) {
      logWarn({ source: "GenerationSubmit", message: "Blocked: no userId" })
      return null
    }

    const userNanoid = context.user?.nanoid ?? null
    if (userNanoid === null) {
      logWarn({ source: "GenerationSubmit", message: "Blocked: no userNanoid" })
      navigate("/new/profile")
      return null
    }

    const model = context.imageModels.find((model) => {
      return model.id === context.config.modelId
    })

    if (typeof model === "undefined") {
      logWarn({
        source: "GenerationSubmit",
        message: "Blocked: model not found",
      })
      toast(tl`モデルが見つかりません、再度モデルを選択しなおしてください。`)
      return
    }

    if (
      (model.name === "flux.1 schnell" || model.name === "flux.1 pro") &&
      !isStandardOrPremium
    ) {
      logWarn({
        source: "GenerationSubmit",
        message: "Blocked: flux.1 requires STANDARD+",
        details: { model: model.name },
      })
      toast(tl`flux.1は、STANDARD以上のプランで生成可能です。`)
      return
    }

    // みんなのモデル（チェックポイント）を選択中なら user/<id>.safetensors で生成する
    const requestModelName =
      userModelSelection.checkpointModelName ?? model.name

    // コインが足りないときは、送る前にプラン・コイン購入の案内を出す
    if (
      coinSummary !== null &&
      isPremiumCoinGenerationDisabled &&
      coinSummary.freeBalance < requestCoinCost
    ) {
      logInfo({
        source: "GenerationSubmit",
        message: "Blocked: free coin shortage (premium coins disabled)",
        details: { requestCoinCost, freeBalance: coinSummary.freeBalance },
      })
      toast(i18n._(PREMIUM_COIN_GENERATION_DISABLED_SHORTAGE_MESSAGE))
      return
    }

    if (coinSummary !== null && coinSummary.totalBalance < requestCoinCost) {
      logInfo({
        source: "GenerationSubmit",
        message: "Blocked: coin shortage",
        details: { requestCoinCost, totalBalance: coinSummary.totalBalance },
      })
      setIsCoinShortageOpen(true)
      return
    }

    // Gemini は毎日のフリーコインから使える量に週の枠がある。足りなければ先に案内する
    const geminiCoinUse =
      isGeminiModelSelected &&
      geminiAllowance?.isEnforced === true &&
      coinSummary !== null
        ? estimateGeminiCoinUse({
            requestCoinCost,
            freeBalance: coinSummary.freeBalance,
            premiumBalance: coinSummary.premiumBalance,
            allowanceRemaining: geminiAllowance.remaining,
          })
        : null

    if (
      geminiCoinUse !== null &&
      isPremiumCoinGenerationDisabled &&
      geminiCoinUse.premiumUse > 0
    ) {
      logInfo({
        source: "GenerationSubmit",
        message: "Blocked: gemini allowance (premium coins disabled)",
        details: { requestCoinCost, remaining: geminiAllowance?.remaining },
      })
      toast(
        tl`今週の Gemini の枠を使い切りました。設定でプレミアムコインを生成に使わないようにしているため、毎週月曜 0 時に枠が戻るまで Gemini では作れません（ほかのモデルは今まで通り使えます）。`,
      )
      return
    }

    if (geminiCoinUse !== null && !geminiCoinUse.canGenerate) {
      logInfo({
        source: "GenerationSubmit",
        message: "Blocked: gemini allowance",
        details: { requestCoinCost, remaining: geminiAllowance?.remaining },
      })
      setIsGeminiLimitOpen(true)
      return
    }

    // フリーコインが足りずプレミアムコインを使うときは確認する
    if (isPremiumCoinConfirmEnabled && coinSummary !== null) {
      const premiumCoinUse =
        geminiCoinUse !== null
          ? geminiCoinUse.premiumUse
          : estimatePremiumCoinUse({
              requestCoinCost,
              freeBalance: coinSummary.freeBalance,
              premiumBalance: coinSummary.premiumBalance,
            })
      if (premiumCoinUse > 0) {
        setIsPremiumCoinForGemini(
          geminiCoinUse !== null && coinSummary.freeBalance >= requestCoinCost,
        )
        const isConfirmed = await confirmPremiumCoinUse(premiumCoinUse)
        if (!isConfirmed) {
          logInfo({
            source: "GenerationSubmit",
            message: "Cancelled: premium coin confirmation",
            details: { premiumCoinUse },
          })
          return
        }
      }
    }

    // 生成リクエストしたい回数分生成リクエストを行う
    // もし通常の連続生成を超過したら予約生成に切り替える
    try {
      if (
        checkSameBeforeRequestAndToast(requestModelName, generationType, "") ===
        true
      ) {
        logWarn({
          source: "GenerationSubmit",
          message: "Blocked: same parameters as previous",
        })
        return
      }

      if (
        generationType === "IMAGE_TO_IMAGE" ||
        generationType === "INPAINTING"
      ) {
        const i2iFileUrl = await (async () => {
          const viewerToken = tokenData?.viewer?.token
          if (!viewerToken) {
            logError({
              source: "GenerationSubmit",
              message: "Viewer token missing for IMG2IMG upload",
            })
            toast(tl`認証エラーが発生しました。ログインし直してください。`)
            return ""
          }

          logInfo({
            source: "GenerationSubmit",
            message: "Uploading IMG2IMG (public)",
            details: { size: context.config.i2iImageBase64?.length ?? 0 },
          })
          return uploadPublicImage(context.config.i2iImageBase64, viewerToken)
        })()

        if (i2iFileUrl === "") {
          logError({
            source: "GenerationSubmit",
            message: "Upload failed (token missing or upload error)",
          })
          return
        }
        logInfo({
          source: "GenerationSubmit",
          message: "Upload success",
          details: {
            urlOrigin: (() => {
              try {
                return new URL(i2iFileUrl).origin
              } catch {
                return undefined
              }
            })(),
          },
        })
        // 写真への合成: キャラを置く範囲（マスク）も送る
        const inpaintInput =
          generationType === "INPAINTING"
            ? await (async () => {
                const viewerToken = tokenData?.viewer?.token
                const composite = getPhotoComposite()
                if (!viewerToken) return null
                const size = photoCompositeSizeOf(composite.sizeType)
                const maskUrl = await uploadPublicImage(
                  composite.maskDataUrl ??
                    renderPhotoCompositeMask(
                      size.width,
                      size.height,
                      composite.placement,
                    ),
                  viewerToken,
                )
                return maskUrl === ""
                  ? null
                  : {
                      maskUrl,
                      fill: composite.fill,
                      options: composite.options,
                    }
              })()
            : null
        if (generationType === "INPAINTING" && inpaintInput === null) {
          toast(tl`写真の範囲の送信に失敗しました。もう一度お試しください。`)
          return
        }
        await createTaskCore(
          context.config.generationCount,
          requestModelName,
          generationType,
          i2iFileUrl,
          inpaintInput,
        )
      } else {
        await createTaskCore(
          context.config.generationCount,
          requestModelName,
          generationType,
          "",
        )
      }
    } catch (error) {
      if (error instanceof Error) {
        logError({
          source: "GenerationSubmit",
          message: "onCreateTask threw",
          details: { name: error.name, message: error.message },
        })
        if (getOriginalErrorMessage(error).includes("コイン残高が不足")) {
          setIsCoinShortageOpen(true)
          return
        }
        if (getOriginalErrorMessage(error).includes("Gemini の枠")) {
          setIsGeminiLimitOpen(true)
          return
        }
        toast(toDisplayErrorMessage(error))
      }
    }
  }

  useEffect(() => {
    if (!props.onReadyToSubmit) return
    const submit = async () => {
      if (isCreatingTask) return
      await onCreateTask()
    }
    props.onReadyToSubmit(submit)
    return () => props.onReadyToSubmit?.(null)
  }, [props.onReadyToSubmit, onCreateTask, isCreatingTask])

  /**
   * 最大生成枚数
   */
  const availableImageGenerationMaxTasksCount =
    queryData.userStatus?.availableImageGenerationMaxTasksCount ?? 10

  /**
   * 残り生成可能枚数
   */
  const remainingImageGenerationTasksCount =
    queryData.userStatus?.remainingImageGenerationTasksCount ?? 0

  /**
   * 同時生成最大枚数
   */
  const maxTasksCount =
    queryData.userStatus?.availableConsecutiveImageGenerationsCount ?? 0

  /**
   * 生成中の枚数
   */
  const inProgressImageGenerationTasksCount =
    queryData.userStatus?.inProgressImageGenerationTasksCount ?? 0

  /**
   * 予約生成中の枚数
   */
  const inProgressImageGenerationReservedTasksCount =
    queryData.userStatus?.inProgressImageGenerationReservedTasksCount ?? 0

  const [searchParams] = useSearchParams()

  const verificationResult = searchParams.get("result")

  const subscription = pass?.viewer?.currentPass?.type

  const isExistedPreviousPass = pass?.viewer?.isExistedPreviousPass

  // コインの計算は「対話で作る」の確認と同じ（use-generation-request-coin-cost）
  const {
    perImageCoinCost: selectedModelCoinCost,
    imagesPerRequest,
    regularCoinCost,
    requestCoinCost,
  } = useGenerationRequestCoinCost()

  const isCoinSummaryLoading = authContext.isLoggedIn && coinSummary === null
  const ownedCoinCount =
    coinSummary === null
      ? 0
      : toGenerationCoinBalance(coinSummary, isPremiumCoinGenerationDisabled)

  useGenerationCoinSummaryRefresh({
    isLoggedIn: authContext.isLoggedIn,
    loadCoinSummary,
  })

  // スマホの見出しのコインにも同じ残高を出す（読み直さない）
  useEffect(() => {
    publishGenerationCoinSummary(coinSummary)
  }, [coinSummary])

  // スマホの「つくる / 履歴」（どちらでも生成ボタンを出し、隣のボタンで行き来する）
  const mobileTab = useContext(GenerationMobileTabContext)

  // 移動: createTaskCore をコンポーネント内に配置（スコープ修正）
  const createTaskCore = async (
    taskCount: number,
    modelName: string,
    generationType: string,
    i2iFileUrl: string,
    inpaintInput: {
      maskUrl: string
      fill: string
      options: PhotoInpaintOptions | null
    } | null = null,
  ) => {
    const createdCount = await requestGenerationTasks({
      taskCount,
      modelName,
      generationType,
      i2iFileUrl,
      inpaintInput,
      config: context.config,
      scheduler,
      faceFix: faceFix && context.config.modelType !== "GEMINI",
      // 外のサービスのモデル（Gemini・FLUX）と、写真への合成（INPAINTING）では使わない
      transparentBackground:
        transparentBackground &&
        inpaintInput === null &&
        context.config.modelType !== "GEMINI" &&
        context.config.modelType !== "FLUX" &&
        context.config.modelType !== "SD5",
      noiseInput: toGenerationNoiseInput({
        preset: noise.preset,
        strength: noise.strength,
        generationType,
        modelType: context.config.modelType,
        modelName,
      }),
      imagesPerRequest,
      inProgressImageGenerationTasksCount,
      maxTasksCount,
      getControlNetImageUrl,
      createTask,
      createFluxTask,
      createGeminiTask,
      createReservedTask,
      onFinished: async () => {
        if (isGeminiModelSelected) {
          refetchGeminiAllowance()
        }
        await loadCoinSummary().catch((error) => {
          if (error instanceof Error) {
            logWarn({
              source: "GenerationSubmit",
              message: "Failed to refresh coin summary",
              details: { message: error.message },
            })
          }
        })
        if (typeof context.user?.nanoid !== "string") {
          logWarn({
            source: "GenerationSubmit",
            message: "Missing user nanoid after tasks",
          })
          toast(tl`画面更新して再度お試し下さい。`)
          return
        }
      },
    })
    // 初回入口は、実際に生成タスクを作れたあとで完了にする。
    // コイン不足や確認キャンセルでは pending を残し、次回も初回入口を出す。
    if (createdCount > 0 && readGenerationPendingPrompt() !== null) {
      clearGenerationPendingPrompt()
      savePrefersAdvancedEntry()
    }
  }

  // かんたん入口で「生成する」を押したあと（未ログインならログインのあと）に、ここで生成を始める
  useGenerationAutoSubmit({
    isReady:
      authContext.isLoggedIn &&
      context.user !== null &&
      context.imageModels.length > 0 &&
      coinSummary !== null &&
      pass !== undefined,
    onSubmit: onCreateTask,
  })

  return (
    <>
      <AppFixedContent
        position="bottom"
        className={cn(
          "aip-above-tabbar",
          props.composer &&
            "pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]",
          !isDesktop && isEditingTextField && "hidden",
        )}
      >
        <div className="space-y-2">
          {props.composer && (
            <div className="empty:hidden">{props.composer}</div>
          )}
          {generationNotice !== null && (
            <GenerationNoticeBanner
              notice={generationNotice}
              onOpen={() => setGenerationNoticeDialogMode("info")}
            />
          )}
          {isGeminiModelSelected && geminiAllowance !== null && (
            <GenerationGeminiAllowanceNotice
              allowance={geminiAllowance}
              coinCost={selectedModelCoinCost}
              premiumBalance={coinSummary?.premiumBalance ?? 0}
            />
          )}
          <GenerationSubmitOperationParts
            isCreatingTask={isCreatingTask || isSigningTerms}
            inProgressImageGenerationTasksCount={
              inProgressImageGenerationTasksCount
            }
            inProgressImageGenerationReservedTasksCount={
              inProgressImageGenerationReservedTasksCount
            }
            maxTasksCount={maxTasksCount}
            remainingImageGenerationTasksCount={
              remainingImageGenerationTasksCount
            }
            isCoinSummaryLoading={isCoinSummaryLoading}
            requestCoinCost={requestCoinCost}
            regularCoinCost={regularCoinCost}
            imagesPerRequest={imagesPerRequest}
            ownedCoinCount={ownedCoinCount}
            freeCoinBalance={coinSummary?.freeBalance ?? 0}
            premiumCoinBalance={coinSummary?.premiumBalance ?? 0}
            isPremiumCoinGenerationDisabled={isPremiumCoinGenerationDisabled}
            termsText={props.termsText}
            centerSubmitButton={props.centerSubmitButton}
            submitButtonTarget={props.submitButtonTarget}
            isComposerSubmit={props.isComposerSubmit}
            availableImageGenerationMaxTasksCount={
              remainingImageGenerationTasksCount
            }
            isMaintenance={generationMaintenance.enabled}
            isMobileApp={mobileTab !== null}
            mobileSwitch={
              mobileTab === null
                ? undefined
                : {
                    target: mobileTab.tab === "create" ? "history" : "create",
                    runningCount:
                      inProgressImageGenerationTasksCount +
                      inProgressImageGenerationReservedTasksCount,
                    onClick: () =>
                      mobileTab.setTab(
                        mobileTab.tab === "create" ? "history" : "create",
                      ),
                  }
            }
            onCreateTask={onCreateTask}
            onSignTerms={onSignTerms}
          />
        </div>
      </AppFixedContent>
      <LiteDayTrialFollowupDialog />
      <GenerationCoinShortageDialog
        open={isCoinShortageOpen}
        onOpenChange={setIsCoinShortageOpen}
        passType={subscription ?? null}
        isExistedPreviousPass={isExistedPreviousPass === true}
        totalBalance={coinSummary?.totalBalance ?? 0}
        affordableImages={
          selectedModelCoinCost > 0
            ? Math.floor(
                (coinSummary?.totalBalance ?? 0) / selectedModelCoinCost,
              )
            : 0
        }
        liteDayTrialStatus={context.liteDayTrial?.status ?? null}
        onLiteDayTrialStarted={() => {
          // 体験中は 1 回 4 枚・コインはライトの分まで増える。プランの扱いとコインの残りを取り直す
          void apolloClient.refetchQueries({ include: ["CurrentPassQuery"] })
          loadCoinSummary().catch(() => {})
          window.dispatchEvent(new Event("generation:task-requested"))
        }}
      />
      <GenerationPlanUpgradeDialog passType={subscription ?? null} />
      <GenerationGeminiLimitDialog
        open={isGeminiLimitOpen}
        onOpenChange={setIsGeminiLimitOpen}
        coinCost={selectedModelCoinCost}
        premiumBalance={coinSummary?.premiumBalance ?? 0}
        passType={subscription ?? null}
        resetsAt={geminiAllowance?.resetsAt ?? null}
      />
      <AiImageEditSuggestionDialog
        open={aiImageEditSuggestion.isOpen}
        onEdit={() => aiImageEditSuggestion.settle("edit")}
        onProceed={() => aiImageEditSuggestion.settle("proceed")}
        onClose={() => aiImageEditSuggestion.settle("cancel")}
      />
      {isAiImageEditOpen && context.config.i2iImageBase64 !== "" && (
        <GeminiImageModificationDialog
          isOpen={isAiImageEditOpen}
          onClose={() => setIsAiImageEditOpen(false)}
          imageUrl={context.config.i2iImageBase64}
          initialInstruction={context.config.promptText}
        />
      )}
      <GenerationNoticeDialog
        notice={generationNoticeDialogMode === null ? null : generationNotice}
        mode={generationNoticeDialogMode ?? "info"}
        onProceed={() => settleGenerationNotice(true)}
        onClose={() => settleGenerationNotice(false)}
      />
      <GenerationPremiumCoinConfirmDialog
        key={premiumCoinConfirmAmount === null ? "closed" : "open"}
        premiumCoinAmount={premiumCoinConfirmAmount}
        isGeminiAllowance={isPremiumCoinForGemini}
        onConfirm={({ isNeverAskAgain }) => {
          if (isNeverAskAgain) setIsPremiumCoinConfirmEnabled(false)
          settlePremiumCoinConfirm(true)
        }}
        onCancel={() => settlePremiumCoinConfirm(false)}
      />
      {subscription === undefined && !isExistedPreviousPass && (
        <VerificationDialog
          verificationResult={verificationResult}
          isOpen={isOpenVerificationModal}
          onClose={closeVerificationModal}
        />
      )}
    </>
  )
}
