import { useLingui } from "@lingui/react/macro"
import { FrownIcon } from "lucide-react"
import { useCallback } from "react"
import { Button } from "~/components/ui/button"

/**
 * エラーになった履歴
 */
export function GenerationTaskError() {
  const { t } = useLingui()
  const reloadPage = useCallback(() => {
    window.location.reload()
  }, [])

  return (
    <div className="flex flex-col gap-y-2 p-4">
      <FrownIcon className="size-6" />
      <span className="text-sm">
        {t`エラーが発生しました、画面を更新ください。`}
      </span>
      <Button onClick={reloadPage} className="mt-4">
        {t`更新`}
      </Button>{" "}
      {/* 更新ボタンを追加 */}
    </div>
  )
}
