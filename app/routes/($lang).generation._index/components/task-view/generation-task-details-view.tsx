import { useLingui } from "@lingui/react/macro"
import { Button } from "~/components/ui/button"
import { GenerationViewCard } from "~/routes/($lang).generation._index/components/generation-view-card"
import { GenerationTaskDetails } from "~/routes/($lang).generation._index/components/task-view/generation-task-details"
import { GenerationConfigContext } from "~/routes/($lang).generation._index/contexts/generation-config-context"

type Props = {
  onReroll?: () => void
}

/**
 * 生成履歴詳細
 */
export function GenerationTaskDetailsView(props: Props) {
  const { send } = GenerationConfigContext.useActorRef()
  const { t } = useLingui()

  const onCancel = () => {
    send({ type: "CLOSE_PREVIEW" })
  }

  return (
    <GenerationViewCard
      title={t`履歴詳細`}
      tooltip={t`履歴に関する操作が可能です`}
    >
      <Button className="mx-4 my-2" variant={"secondary"} onClick={onCancel}>
        {t`閉じる`}
        <span className="hidden md:inline-block">{t`（Escape）`}</span>
      </Button>

      <GenerationTaskDetails onReroll={props.onReroll} />
    </GenerationViewCard>
  )
}
