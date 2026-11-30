import { useLingui } from "@lingui/react/macro"
import { FrownIcon } from "lucide-react"
import { Card } from "~/components/ui/card"

/**
 * エラーになった履歴
 */
export function ErrorResultCard() {
  const { t } = useLingui()
  return (
    <Card className="h-full overflow-hidden">
      <div className="flex flex-col gap-y-2 p-4">
        <FrownIcon className="size-6" />
        <span className="text-sm">{t`エラーが発生しました`}</span>
      </div>
    </Card>
  )
}
