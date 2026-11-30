import { useLingui } from "@lingui/react/macro"
import { Button } from "~/components/ui/button"

type Props = {
  name: string
  onClick(): void
}

export function MutedTag(props: Props) {
  const { t } = useLingui()
  return (
    <div className="flex justify-between">
      <div>
        <p>{props.name}</p>
      </div>
      <Button className="p-4" onClick={props.onClick}>
        {t({ message: "解除", context: "Unmute" })}
      </Button>
    </div>
  )
}
