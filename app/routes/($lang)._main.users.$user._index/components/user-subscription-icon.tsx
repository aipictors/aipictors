import { useLingui } from "@lingui/react/macro"
import { useEffect, useState } from "react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import type { PublicLoyaltyMonths } from "~/routes/api.users.$userId.loyalty/route"

type Props = {
  passType?: IntrospectionEnum<"PassType">
  /** 継続の月数（+◯）を出すユーザー */
  userId?: string
}

/** 同じページで何度も読まない（ユーザーごとに 1 回） */
const loyaltyCache = new Map<string, Promise<PublicLoyaltyMonths | null>>()

const fetchLoyaltyMonths = (userId: string) => {
  let request = loyaltyCache.get(userId)
  if (!request) {
    request = fetch(`/api/users/${encodeURIComponent(userId)}/loyalty`)
      .then(async (response) => {
        if (!response.ok) return null
        const json = (await response.json()) as {
          data: PublicLoyaltyMonths | null
        }
        return json.data
      })
      .catch(() => null)
    loyaltyCache.set(userId, request)
  }
  return request
}

const isLoyaltyPlan = (
  passType: Props["passType"],
): passType is "LITE" | "STANDARD" | "PREMIUM" =>
  passType === "LITE" || passType === "STANDARD" || passType === "PREMIUM"

export function UserSubscriptionIcon(props: Props) {
  const { t } = useLingui()
  const [loyaltyMonths, setLoyaltyMonths] = useState<number | null>(null)

  useEffect(() => {
    setLoyaltyMonths(null)
    if (!props.userId || !isLoyaltyPlan(props.passType)) return
    const plan = props.passType
    let isActive = true
    fetchLoyaltyMonths(props.userId).then((months) => {
      if (isActive && months) setLoyaltyMonths(months[plan] ?? null)
    })
    return () => {
      isActive = false
    }
  }, [props.userId, props.passType])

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

  const hasLoyalty = loyaltyMonths !== null && loyaltyMonths > 0

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex min-h-6 min-w-6 shrink-0 cursor-pointer items-center justify-center gap-0.5"
          aria-label={
            hasLoyalty
              ? t`Aipictorsサブスクアイコン（継続${loyaltyMonths}か月目）`
              : t`Aipictorsサブスクアイコン`
          }
        >
          <img src={url} alt="" className="h-4" />
          {hasLoyalty && (
            <span className="font-bold text-[11px] text-muted-foreground tabular-nums leading-none">
              +{loyaltyMonths}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="whitespace-pre-wrap font-size-md">
        {iconDescription()}
        {hasLoyalty && (
          <span className="mt-1 block text-muted-foreground text-sm">
            {t`このプランを続けて${loyaltyMonths}か月目です`}
          </span>
        )}
      </PopoverContent>
    </Popover>
  )
}
