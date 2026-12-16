import { useMutation } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { Loader2Icon, XIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { markGenerationRequested } from "~/hooks/use-generation-done"
import { useGenerationProgress } from "~/routes/($lang).generation._index/hooks/use-generation-progress"

type Props = {
  nanoid: string
  /** 頼んだ時刻（秒） */
  createdAt: number
  now: number
  /** 結果がまだ無い（生成履歴に出ていない）か、待ち・生成中 */
  status: string | null
}

const RAINBOW =
  "linear-gradient(90deg, #ff6b9d, #ffb86b, #ffe66b, #6bffb8, #6bd5ff, #9d8bff)"

/** GPU の途中経過が来ないうちの目安（1 枚の生成にかかるおよその秒数） */
const TYPICAL_SECONDS = 25

/**
 * 会話から頼んだ生成の「生成中」。順番待ち・進み具合（%・残り秒数）・途中の絵・キャンセル
 * 進み具合は生成画面と同じ /api/generation/progress を読む（useGenerationProgress）
 */
export function ChatGeneratingTile(props: Props) {
  const { t } = useLingui()
  const [isCanceling, setIsCanceling] = useState(false)
  const [isCanceled, setIsCanceled] = useState(false)
  const progress = useGenerationProgress(props.nanoid, !isCanceled)
  const [cancelTask] = useMutation(cancelChatGenerationTaskMutation)

  const elapsed = Math.max(0, Math.round(props.now / 1000 - props.createdAt))
  const isActive = progress?.state === "active"
  const isCompleted = progress?.state === "completed"
  const isQueued = progress?.state === "queued"
  const percent = isCompleted
    ? 100
    : isActive
      ? Math.max(4, Math.round((progress?.progress ?? 0) * 100))
      : 0
  // 残り秒数: GPU の目安があればそれ、無ければ経過時間から大まかに
  const remaining = isActive
    ? progress?.eta !== null && progress?.eta !== undefined
      ? Math.max(1, Math.round(progress.eta))
      : null
    : null

  const label = (() => {
    if (isCanceled) return t`キャンセルしました`
    if (isCompleted) return t`仕上げ中…`
    if (isActive) {
      return remaining !== null
        ? t`生成中 ${percent}%・あと約${remaining}秒`
        : t`生成中 ${percent}%`
    }
    if (isQueued) {
      return progress?.queuePosition
        ? t`順番待ち（あと${progress.queuePosition}件）`
        : t`まもなく開始`
    }
    return t`準備中…`
  })()

  // 待ち・準備中は、経過時間から「だいたいこのくらい」を見せる（止まって見えないように）
  const waitingHint =
    !isActive && !isCompleted && !isCanceled
      ? elapsed < TYPICAL_SECONDS
        ? t`ふつうは30秒ほどでできます`
        : t`混み合っています（${elapsed}秒経過）`
      : null

  const canCancel =
    !isCanceled &&
    !isCompleted &&
    (props.status === null ||
      props.status === "PENDING" ||
      props.status === "IN_PROGRESS" ||
      props.status === "RESERVED")

  const cancel = async () => {
    if (isCanceling) return
    setIsCanceling(true)
    try {
      await cancelTask({ variables: { input: { nanoid: props.nanoid } } })
      setIsCanceled(true)
      window.dispatchEvent(new CustomEvent("generation:task-requested"))
      markGenerationRequested()
      toast(t`生成をキャンセルしました`)
    } catch {
      toast(t`キャンセルできませんでした（もう仕上がっているかもしれません）`)
    } finally {
      setIsCanceling(false)
    }
  }

  return (
    <div className="relative flex size-full flex-col overflow-hidden">
      <div className="absolute inset-0">
        {progress?.preview ? (
          <img
            src={progress.preview}
            alt=""
            className="size-full object-cover transition-[filter] duration-700"
            style={{
              filter: `blur(${Math.max(0, 6 - (progress.progress ?? 0) * 8)}px) saturate(1.15)`,
            }}
          />
        ) : (
          <div
            aria-hidden
            className="-inset-1/2 absolute animate-[spin_9s_linear_infinite] opacity-40 blur-2xl"
            style={{ background: RAINBOW }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />
      </div>

      {canCancel && (
        <div className="relative flex justify-end p-1.5">
          <button
            type="button"
            onClick={cancel}
            disabled={isCanceling}
            className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[11px] text-white backdrop-blur-sm hover:bg-black/60 disabled:opacity-60"
            data-testid="chat-generation-cancel"
          >
            {isCanceling ? (
              <Loader2Icon className="size-3 animate-spin" />
            ) : (
              <XIcon className="size-3" />
            )}
            {t`キャンセル`}
          </button>
        </div>
      )}

      <div className="relative mt-auto space-y-1 p-2.5 text-white">
        <p
          className="font-bold text-xs drop-shadow"
          data-testid="chat-generation-progress-label"
        >
          {label}
        </p>
        {!isCanceled && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
            {isActive || isCompleted ? (
              <div
                className="h-full rounded-full transition-[width] duration-700 ease-out"
                style={{ width: `${percent}%`, background: RAINBOW }}
              />
            ) : (
              <div
                className="h-full w-full animate-pulse rounded-full opacity-60"
                style={{ background: RAINBOW }}
              />
            )}
          </div>
        )}
        {waitingHint && (
          <p className="text-[10px] text-white/80">{waitingHint}</p>
        )}
      </div>
    </div>
  )
}

const cancelChatGenerationTaskMutation = graphql(
  `mutation CancelChatGenerationTask($input: CancelImageGenerationTaskInput!) {
    cancelImageGenerationTask(input: $input) {
      id
      status
    }
  }`,
)
