import { useLingui } from "@lingui/react/macro"
import { Loader2Icon } from "lucide-react"
import { PremiumCoinIcon } from "~/components/premium-coin-icon"
import { Button } from "~/components/ui/button"
import { Switch } from "~/components/ui/switch"
import type { VideoPricePlan } from "~/routes/($lang).video-generation._index/utils/video-generation-utils"

type Props = {
  plan: VideoPricePlan
  freeLeft: number
  freeSlotMaxSec: number
  /** 無料枠を使えるときに、使うかどうか */
  wantsFree: boolean
  onWantsFreeChange: (value: boolean) => void
  /** プレミアムコインの残高（取得中・取得できなかったときは null） */
  balance: number | null
  isBalanceLoading: boolean
  onBuyCoins: () => void
}

/**
 * 生成ボタンの近くに出す料金。無料枠か、プレミアムコインか、をはっきり書く
 */
export function VideoPricePanel(props: Props) {
  const { t } = useLingui()
  const { plan } = props
  const coins = plan.coins
  const freeLeft = props.freeLeft
  const freeSlotMaxSec = props.freeSlotMaxSec
  const canUseFree = plan.notFreeReason === null
  const shortage =
    !plan.isFree &&
    coins !== null &&
    props.balance !== null &&
    props.balance < coins

  return (
    <div
      className="flex flex-col gap-2 rounded-xl border bg-muted/40 p-3 text-sm"
      data-testid="video-cost"
    >
      {canUseFree && (
        <label className="flex items-center justify-between gap-3">
          <span className="font-semibold">
            {t`今月の無料枠 あと${freeLeft}本を使う（0コイン）`}
          </span>
          <Switch
            checked={props.wantsFree}
            onCheckedChange={props.onWantsFreeChange}
            aria-label={t`無料枠を使う`}
            data-testid="video-use-free"
          />
        </label>
      )}

      {!plan.isFree && (
        <p className="flex flex-wrap items-center gap-1.5 font-semibold">
          <PremiumCoinIcon className="size-5 shrink-0" />
          {coins !== null
            ? t`${coins}コイン（プレミアムコイン）`
            : t`コイン: -`}
        </p>
      )}

      {plan.notFreeReason === "duration" && (
        <p className="text-muted-foreground text-xs">
          {t`${freeSlotMaxSec}秒をこえる長さは無料枠の対象外です`}
        </p>
      )}
      {plan.notFreeReason === "quality" && (
        <p className="text-muted-foreground text-xs">
          {t`高画質は無料枠の対象外です`}
        </p>
      )}
      {plan.notFreeReason === "used-up" && (
        <p className="text-muted-foreground text-xs">
          {t`今月の無料枠は使い切りました`}
        </p>
      )}

      {!plan.isFree && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2">
          <span className="text-muted-foreground text-xs">
            {props.isBalanceLoading ? (
              <Loader2Icon className="size-3 animate-spin" />
            ) : props.balance !== null ? (
              t`プレミアムコイン残高 ${props.balance}`
            ) : null}
          </span>
          {shortage && (
            <span className="font-semibold text-destructive text-xs">
              {t`プレミアムコインが足りません`}
            </span>
          )}
          <Button
            size="sm"
            variant={shortage ? "default" : "outline"}
            onClick={props.onBuyCoins}
            data-testid="video-buy-coins"
          >
            {t`コインを購入`}
          </Button>
        </div>
      )}

      <p className="text-muted-foreground text-xs">
        {t`払えるのはプレミアムコインだけです（日次のフリーコインは使えません）`}
      </p>
    </div>
  )
}
