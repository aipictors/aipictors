import { toLocalizedErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { useMutation } from "@apollo/client/index"
import { toast } from "sonner"
import {
  logError,
  logInfo,
} from "~/routes/($lang).generation._index/utils/client-diagnostics-logger"
import { toGenerateErrorReason } from "~/routes/($lang).generation._index/utils/generate-error-reason"
import {
  createFluxImageGenerationTaskMutation,
  createGeminiImageGenerationTaskMutation,
  createImageGenerationTaskMutation,
  createImageGenerationTaskReservedMutation,
  viewerCurrentPassQuery,
} from "~/routes/($lang).generation._index/utils/generation-submit-queries"
import { trackFunnelEvent } from "~/utils/track-funnel-event"
import { getOriginalErrorMessage } from "~/lib/server-error-messages"

/**
 * 生成タスクを作る mutation。失敗はトーストで伝える（コインの不足は案内を開く）
 */
export function useGenerationTaskMutations(props: {
  isDesktop: boolean
  setIsCoinShortageOpen: (isOpen: boolean) => void
}) {
  const { t, i18n } = useLingui()
  const { isDesktop, setIsCoinShortageOpen } = props

  const showError = (error: Error) => {
    if (isDesktop) {
      toast.error(toLocalizedErrorMessage(i18n, error, t`エラーが発生しました`))
    } else {
      toast.error(
        toLocalizedErrorMessage(i18n, error, t`エラーが発生しました`),
        { position: "top-center" },
      )
    }
  }

  const [createTask, { loading: isCreatingTask }] = useMutation(
    createImageGenerationTaskMutation,
    {
      refetchQueries: [viewerCurrentPassQuery],
      onCompleted() {
        logInfo({
          source: "GenerationSubmit",
          message: "createImageGenerationTask completed",
        })
        trackFunnelEvent("generate_success", { kind: "standard" })
      },
      onError(error) {
        logError({
          source: "GenerationSubmit",
          message: "createImageGenerationTask error",
          details: { name: error.name, message: error.message },
        })
        trackFunnelEvent("generate_error", {
          kind: "standard",
          reason: toGenerateErrorReason(error),
        })
        // コインが足りないときはトーストではなく、プラン・コイン購入の案内を出す
        if (getOriginalErrorMessage(error).includes("コイン残高が不足")) {
          setIsCoinShortageOpen(true)
          return
        }
        showError(error)
      },
    },
  )

  const [createFluxTask] = useMutation(createFluxImageGenerationTaskMutation, {
    refetchQueries: [viewerCurrentPassQuery],
    onCompleted() {
      logInfo({
        source: "GenerationSubmit",
        message: "createFluxTask completed",
      })
      trackFunnelEvent("generate_success", { kind: "flux" })
    },
    onError(error) {
      logError({
        source: "GenerationSubmit",
        message: "createFluxTask error",
        details: { name: error.name, message: error.message },
      })
      trackFunnelEvent("generate_error", {
        kind: "flux",
        reason: toGenerateErrorReason(error),
      })
      showError(error)
    },
  })

  const [createGeminiTask] = useMutation<{
    createGeminiImageGenerationTask: {
      id: string
      nanoid: string
      status: string
    }
  }>(createGeminiImageGenerationTaskMutation, {
    refetchQueries: [viewerCurrentPassQuery],
    onCompleted(data) {
      if (data?.createGeminiImageGenerationTask) {
        logInfo({
          source: "GenerationSubmit",
          message: "createGeminiTask completed",
          details: {
            id: data.createGeminiImageGenerationTask.id,
            status: data.createGeminiImageGenerationTask.status,
            nanoid: data.createGeminiImageGenerationTask.nanoid,
          },
        })
        trackFunnelEvent("generate_success", { kind: "gemini" })
        toast(t`Geminiタスクが作成されました。完了後に結果が表示されます。`, {
          position: isDesktop ? "bottom-right" : "top-center",
        })
      }
    },
    onError(error) {
      logError({
        source: "GenerationSubmit",
        message: "createGeminiTask error",
        details: { name: error.name, message: error.message },
      })
      trackFunnelEvent("generate_error", {
        kind: "gemini",
        reason: toGenerateErrorReason(error),
      })
      // 理由を読めるように長めに出す（生成に時間がかかり、画面を見ていないことがある）
      toast.error(
        toLocalizedErrorMessage(i18n, error, t`エラーが発生しました`),
        {
          duration: 12_000,
          ...(isDesktop ? {} : { position: "top-center" as const }),
        },
      )
    },
  })

  const [createReservedTask] = useMutation(
    createImageGenerationTaskReservedMutation,
    {
      refetchQueries: [viewerCurrentPassQuery],
      onCompleted() {
        logInfo({
          source: "GenerationSubmit",
          message: "createReservedTask completed",
        })
        trackFunnelEvent("generate_success", { kind: "reserved" })
      },
      onError(error) {
        logError({
          source: "GenerationSubmit",
          message: "createReservedTask error",
          details: { name: error.name, message: error.message },
        })
        trackFunnelEvent("generate_error", {
          kind: "reserved",
          reason: toGenerateErrorReason(error),
        })
        showError(error)
      },
    },
  )

  return {
    createTask,
    isCreatingTask,
    createFluxTask,
    createGeminiTask,
    createReservedTask,
  }
}
