import { useLingui } from "@lingui/react/macro"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import type { IntrospectionEnum } from "~/lib/introspection-enum"

type Props = {
  passType?: IntrospectionEnum<"PassType">
}

/**
 * プランの認証マーク。継続の月数（+◯）は出さない（オーナーの判断）
 */
export function UserSubscriptionIcon(props: Props) {
  const { t } = useLingui()

  const iconUrl = () => {
    if (props.passType === "PREMIUM") {
      return "https://assets.aipictors.com/aipictors_stainless_premium_mark.webp"
    }
    if (props.passType === "STANDARD") {
      return "https://assets.aipictors.com/aipictors_mark.webp"
    }
    if (props.passType === "LITE") {
      return "https://assets.aipictors.com/aipictors_stainless_steel_mark.webp"
    }
    return null
  }

  const iconDescription = () => {
    if (props.passType === "PREMIUM") {
      return t`このアカウントはプレミアムプランで認証されたユーザです`
    }
    if (props.passType === "STANDARD") {
      return t`このアカウントはスタンダードプランで認証されたユーザです`
    }
    if (props.passType === "LITE") {
      return t`このアカウントはライトプランで認証されたユーザです`
    }
    return null
  }

  const url = iconUrl()

  if (url === null) {
    return null
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex min-h-6 min-w-6 shrink-0 cursor-pointer items-center justify-center"
          aria-label={t`Aipictorsサブスクアイコン`}
        >
          <img src={url} alt="" className="h-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="whitespace-pre-wrap font-size-md">
        {iconDescription()}
      </PopoverContent>
    </Popover>
  )
}
