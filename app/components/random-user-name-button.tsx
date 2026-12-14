import { useLingui } from "@lingui/react/macro"
import { Dice5Icon } from "lucide-react"
import { Button } from "~/components/ui/button"
import { generateRandomUserName } from "~/lib/random-user-name"

type Props = {
  onPick: (name: string) => void
  className?: string
}

/**
 * 名前の入力欄の横に置くボタン。押すとランダムな英単語の名前を入れる（保存は利用者が別に押したときだけ）
 */
export function RandomUserNameButton(props: Props) {
  const { t } = useLingui()

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className={props.className}
      onClick={() => props.onPick(generateRandomUserName())}
      title={t`ランダムな名前`}
      aria-label={t`ランダムな名前を入れる`}
    >
      <Dice5Icon className="size-4" />
    </Button>
  )
}
