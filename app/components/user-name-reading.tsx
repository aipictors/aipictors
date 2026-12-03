import { useLingui } from "@lingui/react/macro"
import { cn } from "~/lib/utils"
import { toUserNameReading } from "~/utils/user-name-reading"

type Props = {
  name: string | null | undefined
  /** 本人が付けた英語表記（ローマ字など） */
  enName?: string | null
  className?: string
}

/**
 * 名前の読み（ローマ字など）。日本語以外の画面で、名前の横か下に小さく出す。
 * 本人が付けた英語表記があればそれ、なければ、かなだけの名前のローマ字（漢字の読みは推定しない）
 */
export function UserNameReading(props: Props) {
  const { i18n } = useLingui()
  const reading = toUserNameReading({
    name: props.name ?? "",
    enName: props.enName,
    locale: i18n.locale,
  })
  if (reading === null) return null
  return (
    <span
      className={cn(
        "break-words text-muted-foreground text-xs",
        props.className,
      )}
      translate="no"
    >
      {reading}
    </span>
  )
}
