import { useMutation } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import {
  Loader2Icon,
  LockKeyholeIcon,
  LockKeyholeOpenIcon,
} from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { planProtectAction } from "~/routes/($lang).generation._index/utils/plan-protect-action"

type Props = {
  /** 選んだ履歴の nanoid */
  selectedTaskIds: string[]
  /** いま保護している履歴の nanoid（選んだものが保護済みか見るため） */
  protectedTaskIds: string[]
  /** いま保護している枚数 */
  protectedCount: number
  /** 保護できる枚数（無料 56・ライト 100・スタンダード 150・プレミアム 200） */
  maxProtectedCount: number
  /** 終わったあと（保護済みの数を取り直す・選択を解く） */
  onDone(): void
}

/**
 * 選んだ画像をまとめて保護する・保護を外す。
 * 選んだものが全部保護済みなら「保護を外す」、そうでなければ「保護する」（上限を超える分は保護しない）
 */
export function GenerationTasksProtectButton(props: Props) {
  const { t } = useLingui()
  const [updateProtected] = useMutation(updateProtectedMutation)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(
    null,
  )

  const plan = planProtectAction({
    selectedIds: props.selectedTaskIds,
    protectedIds: props.protectedTaskIds,
    protectedCount: props.protectedCount,
    maxCount: props.maxProtectedCount,
  })

  const isBusy = progress !== null
  const isEmpty = props.selectedTaskIds.length === 0

  const run = async () => {
    if (isBusy || isEmpty) return
    if (plan.mode === "protect" && plan.targetIds.length === 0) {
      toast(
        t`保護できるのは${props.maxProtectedCount}枚までです。保護を外してから選び直してください`,
      )
      return
    }
    const isProtected = plan.mode === "protect"
    const ids = plan.targetIds
    setProgress({ done: 0, total: ids.length })
    let done = 0
    let failed = 0
    // 4 件ずつ（1 件ずつだと 56 枚で十数秒かかる。上限は先に絞っているので、同時に送っても超えない）
    const queue = [...ids]
    const worker = async () => {
      while (queue.length > 0) {
        const nanoid = queue.shift()
        if (!nanoid) return
        try {
          await updateProtected({ variables: { input: { nanoid, isProtected } } })
        } catch {
          failed += 1
        }
        done += 1
        setProgress({ done, total: ids.length })
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()])
    setProgress(null)
    const succeeded = ids.length - failed
    if (isProtected) {
      if (plan.skippedCount > 0) {
        toast(
          t`${succeeded}枚を保護しました。上限（${props.maxProtectedCount}枚）のため、${plan.skippedCount}枚は保護していません`,
        )
      } else {
        toast(t`${succeeded}枚を保護しました`)
      }
    } else {
      toast(t`${succeeded}枚の保護を外しました`)
    }
    if (failed > 0) {
      toast(t`${failed}枚は変更できませんでした。時間をおいてお試しください`)
    }
    props.onDone()
  }

  const label =
    plan.mode === "unprotect" ? t`保護を外す` : t`保護する`

  return (
    <Button
      type="button"
      size="sm"
      variant={plan.mode === "unprotect" ? "outline" : "default"}
      disabled={isEmpty || isBusy}
      onClick={() => void run()}
      title={
        plan.mode === "unprotect"
          ? t`選んだ画像の保護を外します（保存期間が来ると消えるようになります）`
          : t`選んだ画像を保護します。保護した画像は保存期間を過ぎても消えません（${props.protectedCount}/${props.maxProtectedCount}枚）`
      }
      className="gap-1"
    >
      {isBusy ? (
        <Loader2Icon className="size-4 animate-spin" />
      ) : plan.mode === "unprotect" ? (
        <LockKeyholeOpenIcon className="size-4" />
      ) : (
        <LockKeyholeIcon className="size-4" />
      )}
      {isBusy && progress
        ? t`${progress.done}/${progress.total}`
        : label}
    </Button>
  )
}

const updateProtectedMutation = graphql(
  `mutation UpdateProtectedImageGenerationResults($input: UpdateProtectedImageGenerationResultInput!) {
    updateProtectedImageGenerationResult(input: $input) {
      id
      isProtected
    }
  }`,
)
