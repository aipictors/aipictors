import { useLingui } from "@lingui/react/macro"
import { Button } from "~/components/ui/button"

type Props = {
  isLoading: boolean
  onClick(): void
}

export function GenerationCancelButton(props: Props) {
  const { t } = useLingui()
  return (
    <Button
      variant={"destructive"}
      onClick={props.onClick}
      className="w-full"
      size={"lg"}
      disabled={props.isLoading}
    >
      {props.isLoading ? t`キャンセル中..` : t`キャンセルする`}
    </Button>
  )
}
