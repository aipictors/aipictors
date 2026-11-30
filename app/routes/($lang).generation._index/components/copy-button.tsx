import { useLingui } from "@lingui/react/macro"
import { ClipboardCopy } from "lucide-react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { cn } from "~/lib/utils"

type Props = {
  text: string
  className?: string
  disabled?: boolean
}

export function CopyButton(props: Props) {
  const { t } = useLingui()

  const copyToClipboard = () => {
    navigator.clipboard
      .writeText(props.text)
      .then(() => {
        toast(t`クリップボードにコピーされました`)
      })
      .catch((err) => {
        console.error(t`クリップボードへのコピーに失敗しました:`, err)
      })
  }

  return (
    // 見出しの横に置く小さいボタン（入力欄の下に全幅で置くと縦の余白が大きくなっていた）
    <Button
      variant="ghost"
      disabled={props.disabled}
      size="sm"
      className={cn(
        "h-7 shrink-0 gap-1 px-2 text-muted-foreground text-xs",
        props.className,
      )}
      onClick={copyToClipboard}
    >
      <ClipboardCopy className="size-3.5" />
      {t`コピー`}
    </Button>
  )
}
