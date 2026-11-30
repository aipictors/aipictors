import { toLocalizedErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { useMutation } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { Card } from "~/components/ui/card"
import { Link } from "~/lib/app/locale-router"
import { GenerationTaskCancelButton } from "~/routes/($lang).generation._index/components/generation-cancel-button"

type Props = {
  taskNanoid: string
}

/**
 * 生成予約の履歴
 */
export function ReservedGenerationLinkCard(props: Props) {
  const { t, i18n } = useLingui()
  const [cancelReservedTask, { loading: isCancelingReservedTask }] =
    useMutation(cancelImageGenerationReservedTaskMutation)

  /**
   * 予約生成タスクをキャンセルする
   * @param taskNanoid
   * @returns
   */
  const onCancelReservedTask = async (taskNanoid: string | null) => {
    if (taskNanoid === null) return
    try {
      await cancelReservedTask({ variables: { input: { nanoid: taskNanoid } } })
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("generation:task-requested"))
      }
      toast(t`予約タスクをキャンセルしました`)
    } catch (error) {
      if (error instanceof Error) {
        toast(toLocalizedErrorMessage(i18n, error, t`エラーが発生しました`))
      }
    }
  }

  return (
    <>
      <Card className="relative h-full overflow-hidden">
        <GenerationTaskCancelButton
          onCancel={() => onCancelReservedTask(props.taskNanoid)}
          isCanceling={isCancelingReservedTask}
        />
        <Link
          className="h-full w-full"
          to={`/generation/tasks/${props.taskNanoid}`}
        >
          <div className="relative flex">
            <div className="m-auto flex flex-col gap-y-2 p-4">
              <Loader2Icon className="mr-auto size-6 animate-spin" />
              <span className="ta-c mb-4 text-sm">{"reserved..."}</span>
            </div>
          </div>
        </Link>
      </Card>
    </>
  )
}

const cancelImageGenerationReservedTaskMutation = graphql(
  `mutation CancelImageGenerationReservedTask($input: CancelImageGenerationReservedTaskInput!) {
    cancelImageGenerationReservedTask(input: $input) {
      id
    }
  }`,
)
