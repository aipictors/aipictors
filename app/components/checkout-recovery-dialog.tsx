import { useLingui } from "@lingui/react/macro"
import { Loader2 } from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { AuthContext } from "~/contexts/auth-context"
import {
  useApproxPriceText,
  useLocalPrice,
} from "~/hooks/use-approx-price-text"
import { usePassCheckout } from "~/hooks/use-pass-checkout"
import { usePrepaidPass } from "~/hooks/use-prepaid-pass"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import {
  getViewerRequestHeaders,
  postAsViewer,
} from "~/lib/viewer-request-headers"
import type {
  CheckoutRecovery,
  CheckoutRecoveryPassType,
} from "~/routes/api.stripe.checkout-recovery/route"
import {
  clearCheckoutStarted,
  markCheckoutRecoveryChecked,
  markCheckoutRecoveryResumed,
  shouldCheckCheckoutRecovery,
} from "~/utils/checkout-recovery-storage"
import { trackFunnelEvent } from "~/utils/track-funnel-event"

type Props = {
  /** 出した場所（計測の source。generation / plus） */
  source: string
}

// 生成ページとプランのページの両方に置くので、同じページの表示中に 2 回聞かない
let pending: Promise<CheckoutRecovery | null> | null = null

const fetchRecovery = async (): Promise<CheckoutRecovery | null> => {
  const headers = await getViewerRequestHeaders()
  const response = await fetch("/api/stripe/checkout-recovery", { headers })
  const json = (await response.json().catch(() => null)) as {
    data: CheckoutRecovery | null
  } | null
  if (!response.ok) return null
  markCheckoutRecoveryChecked()
  return json?.data ?? null
}

const mark = (
  sessionId: string,
  action: "shown" | "dismissed" | "resumed",
  choice?: "same" | "prepaid",
) =>
  postAsViewer("/api/stripe/checkout-recovery", {
    sessionId,
    action,
    choice,
  }).catch(() => null)

/**
 * 決済画面を開いたのに払わずに離れた人に、次に来たとき 1 回だけ「お手続きの続き」を出す
 * （aipictors-api の lib/checkout-recovery.ts が出す相手と内容を決める。閉じた決済は二度と出さない）
 * 前に選んだプラン・払い方のまま新しい決済画面へ進める。カードを使えない人のために自動更新なしのパスも選べる
 */
export function CheckoutRecoveryDialog(props: Props) {
  const authContext = useContext(AuthContext)
  const [recovery, setRecovery] = useState<CheckoutRecovery | null>(null)

  useEffect(() => {
    if (authContext.isLoading || !authContext.isLoggedIn) return
    if (pending === null) {
      if (!shouldCheckCheckoutRecovery()) return
      pending = fetchRecovery().catch(() => null)
    }
    let isCancelled = false
    pending.then((value) => {
      if (!isCancelled) setRecovery(value)
    })
    return () => {
      isCancelled = true
    }
  }, [authContext.isLoading, authContext.isLoggedIn])

  if (recovery === null) return null

  return (
    <CheckoutRecoveryDialogContent
      recovery={recovery}
      source={props.source}
      onDone={() => {
        // 同じページの表示中に、ほかの場所でもう一度出さない
        pending = Promise.resolve(null)
        setRecovery(null)
      }}
    />
  )
}

function CheckoutRecoveryDialogContent(props: {
  recovery: CheckoutRecovery
  source: string
  onDone: () => void
}) {
  const { t: tl, i18n } = useLingui()
  const toApproxText = useApproxPriceText()
  // 現地通貨だけで見せる国では円を出さない
  const lp = useLocalPrice()
  const checkout = usePassCheckout()
  const prepaid = usePrepaidPass()
  const [isOpen, setIsOpen] = useState(true)
  const [isResuming, setIsResuming] = useState(false)
  const { recovery } = props

  const params = {
    source: props.source,
    kind: recovery.kind,
    item: recovery.passType,
    interval: recovery.interval,
  }

  useEffect(() => {
    trackFunnelEvent("checkout_recovery_view", params)
    void mark(recovery.sessionId, "shown")
  }, [recovery.sessionId])

  const planName = (passType: CheckoutRecoveryPassType) =>
    passType === "LITE"
      ? tl({ message: "ライト", context: "Lite" })
      : passType === "STANDARD"
        ? tl`スタンダード`
        : tl`プレミアム`

  // 英語などのページでは、ドルの目安を添える（請求は円）
  const toPriceText = (yen: number) => {
    if (lp.isLocalOnly) return lp.price(yen)
    const price = `¥${yen.toLocaleString("ja-JP")}`
    return i18n.locale === DEFAULT_LOCALE
      ? price
      : `${price} (${toApproxText(yen, i18n.locale)})`
  }

  const plan = planName(recovery.passType)
  const price = toPriceText(recovery.amountYen)
  const summary =
    recovery.kind === "trial"
      ? tl`${plan}の無料お試し（お試しのあとは ${price}/月）`
      : recovery.kind === "prepaid_pass"
        ? recovery.interval === "year"
          ? tl`${plan}の1年パス ${price}（自動更新なし）`
          : tl`${plan}の1か月パス ${price}（自動更新なし）`
        : recovery.interval === "year"
          ? tl`${plan}・年払い ${price}/年`
          : recovery.firstMonthHalfPrice
            ? tl`${plan}・月払い ${price}/月（初月は半額）`
            : tl`${plan}・月払い ${price}/月`

  const prepaidPlan = planName(recovery.prepaidPass.passType)
  const prepaidPrice = toPriceText(recovery.prepaidPass.amountYen)
  const prepaidLabel =
    recovery.prepaidPass.interval === "year"
      ? tl`${prepaidPlan}の1年パスを先払いで買う（${prepaidPrice}・自動更新なし）`
      : tl`${prepaidPlan}の1か月パスを先払いで買う（${prepaidPrice}・自動更新なし）`

  const close = () => {
    if (isResuming) return
    setIsOpen(false)
    trackFunnelEvent("checkout_recovery_dismiss", params)
    void mark(recovery.sessionId, "dismissed")
    clearCheckoutStarted()
    props.onDone()
  }

  const resume = async (choice: "same" | "prepaid") => {
    if (isResuming) return
    setIsResuming(true)
    trackFunnelEvent("checkout_recovery_click", { ...params, choice })
    markCheckoutRecoveryResumed(
      choice === "prepaid" ? "prepaid_pass" : recovery.kind,
    )
    clearCheckoutStarted()
    await mark(recovery.sessionId, "resumed", choice)
    try {
      if (choice === "prepaid" || recovery.kind === "prepaid_pass") {
        const pass = choice === "prepaid" ? recovery.prepaidPass : recovery
        await prepaid.startCheckout(pass.passType, pass.interval)
      } else if (recovery.kind === "trial") {
        await checkout.startTrialCheckout()
      } else {
        await checkout.startCheckout(recovery.passType, recovery.interval)
      }
    } finally {
      // 決済画面へ移れなかったとき（メッセージは各処理が出す）は閉じられるように戻す
      setIsResuming(false)
    }
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{tl`お手続きの続き`}</DialogTitle>
          <DialogDescription>
            {tl`前回はお支払いの途中で終わっていました。選んでいた内容のまま、続きから進められます。`}
          </DialogDescription>
        </DialogHeader>
        <p className="rounded-xl border bg-muted/40 px-3 py-2 font-bold text-sm">
          {summary}
        </p>
        <div className="flex flex-col gap-2">
          <Button
            onClick={() => resume("same")}
            disabled={isResuming}
            className="w-full"
          >
            {isResuming ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : null}
            {tl`この内容で手続きを続ける`}
          </Button>
          {recovery.kind !== "prepaid_pass" ? (
            <>
              <Button
                variant="outline"
                onClick={() => resume("prepaid")}
                disabled={isResuming}
                className="h-auto w-full whitespace-normal py-2"
              >
                {prepaidLabel}
              </Button>
              <p className="text-muted-foreground text-xs leading-relaxed">
                {tl`カードが使えなかった方・カードを登録したくない方向けです。1回払いで、カード以外の支払い方法も選べます。`}
              </p>
            </>
          ) : null}
        </div>
        <DialogFooter>
          <Button
            variant="ghost"
            onClick={close}
            disabled={isResuming}
            className="w-full sm:w-auto"
          >
            {tl`今はしない`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
