import { toLocalizedErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { ArrowDownToLine, Loader2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { downloadGeneratedImageFiles } from "~/routes/($lang).generation._index/utils/download-generated-image-files"

type Props = {
  disabled: boolean
  selectedTaskIds: string[]
  title?: string
  isEnable?: boolean
}

/**
 * 生成画像のZip形式のダウンロードボタン
 */
export function GenerationImageDownloadButton(props: Props) {
  const { t, i18n } = useLingui()
  const _context = useGenerationContext()

  const [isLoading, setIsLoading] = useState(false)

  const onClick = () => {
    // Keep the download trigger directly under user gesture (click)
    setIsLoading(true)
    downloadGeneratedImageFiles(props.selectedTaskIds)
      .then((missingCount) => {
        if (missingCount > 0) {
          toast.success(
            t`画像が残っていない${missingCount}枚を除いて、ダウンロードを開始しました`,
          )
          return
        }
        toast.success(t`ダウンロードを開始しました`)
      })
      .catch((error: unknown) => {
        if (error instanceof Error) {
          toast.error(
            toLocalizedErrorMessage(i18n, error, t`エラーが発生しました`),
          )
          return
        }
        toast.error(t`ダウンロードに失敗しました`)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  return props.isEnable ? (
    <Button
      onClick={() => {
        toast(t`ダウンロード対象の履歴を選択してください。`)
      }}
      title={props.title}
      disabled={props.disabled}
      variant={"ghost"}
      size={"icon"}
    >
      <ArrowDownToLine className="w-4" />
    </Button>
  ) : (
    <Button
      title={props.title}
      disabled={props.disabled || isLoading}
      variant="ghost"
      size="icon"
      onClick={onClick}
    >
      {isLoading ? (
        <Loader2 className="w-4 animate-spin" />
      ) : (
        <ArrowDownToLine className="w-4" />
      )}
    </Button>
  )
}
