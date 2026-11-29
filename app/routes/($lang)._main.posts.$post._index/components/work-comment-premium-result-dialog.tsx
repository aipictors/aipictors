import { useLingui } from "@lingui/react/macro"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import type { WorkCommentListState } from "~/routes/($lang)._main.posts.$post._index/hooks/use-work-comment-list"

/**
 * プレミアムコインの購入から戻ってきたときの結果
 */
export function WorkCommentPremiumResultDialog(
  props: Pick<
    WorkCommentListState,
    | "clearPremiumCheckoutSearchParams"
    | "confirmedPremiumCoins"
    | "isConfirmingPremiumPurchase"
    | "isPremiumPurchaseResultDialogOpen"
    | "premiumPurchaseError"
    | "setIsPremiumPurchaseResultDialogOpen"
  >,
) {
  const { t } = useLingui()
  const {
    clearPremiumCheckoutSearchParams,
    confirmedPremiumCoins,
    isConfirmingPremiumPurchase,
    isPremiumPurchaseResultDialogOpen,
    premiumPurchaseError,
    setIsPremiumPurchaseResultDialogOpen,
  } = props

  return (
    <Dialog
      open={isPremiumPurchaseResultDialogOpen}
      onOpenChange={(open) => {
        setIsPremiumPurchaseResultDialogOpen(open)
        if (!open) {
          clearPremiumCheckoutSearchParams()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t`プレミアムコイン購入完了`}</DialogTitle>
          <DialogDescription>
            {isConfirmingPremiumPurchase
              ? t`購入内容を反映しています。残高を更新中です。`
              : premiumPurchaseError
                ? premiumPurchaseError
                : confirmedPremiumCoins !== null
                  ? t`${confirmedPremiumCoins.toLocaleString()}枚のプレミアムコインを反映しました。`
                  : t`購入完了を確認しました。`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          {premiumPurchaseError ? (
            <Button variant="outline" onClick={() => window.location.reload()}>
              {t({ message: `再読み込み`, context: "Reload" })}
            </Button>
          ) : null}
          <Button
            onClick={() => {
              clearPremiumCheckoutSearchParams()
              setIsPremiumPurchaseResultDialogOpen(false)
            }}
            disabled={isConfirmingPremiumPurchase}
          >
            {t`作品に戻る`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
