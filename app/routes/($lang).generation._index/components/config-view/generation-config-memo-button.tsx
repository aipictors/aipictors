import { useLingui } from "@lingui/react/macro"
import { StickyNote } from "lucide-react"
import { Button } from "~/components/ui/button"

type Props = {
  onClick(): void
}

/**
 * 履歴のメモボタン
 */
export function GenerationConfigMemoButton(props: Props) {
  const { t } = useLingui()
  return (
    <div
      title={t`生成情報にメモをつけて保存、復元することができます。`}
      className="flex w-16 flex-col gap-y-2"
    >
      <Button
        aria-label={t`メモ`}
        onClick={props.onClick}
        variant={"secondary"}
      >
        <StickyNote className="w-4" />
      </Button>
    </div>
  )
}
