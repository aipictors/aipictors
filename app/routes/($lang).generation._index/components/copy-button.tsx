import { useLingui } from "@lingui/react/macro"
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
    <Button
      variant="secondary"
      disabled={props.disabled}
      size="sm"
      className={cn(props.className, "pad-16 m-0 w-full whitespace-normal")}
      onClick={copyToClipboard}
    >
      <p className="break-all text-left">{t`コピー`}</p>
    </Button>
  )
}
