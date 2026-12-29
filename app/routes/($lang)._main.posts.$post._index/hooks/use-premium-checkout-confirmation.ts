import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import {
  useEffect,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from "react"
import { toast } from "sonner"
import type { useLocation } from "@remix-run/react"
import type { AuthContext } from "~/contexts/auth-context"
import type { useNavigate } from "~/lib/app/locale-router"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import type { PremiumConfirmResponse } from "~/routes/($lang)._main.posts.$post._index/components/work-comment-list-utils"

/**
 * プレミアムコインの決済から戻ってきたときの確認（URL の checkout と session_id を見る）
 */
export function usePremiumCheckoutConfirmation(args: {
  appContext: React.ContextType<typeof AuthContext>
  checkoutSessionId: string | null
  checkoutState: string | null
  clearPremiumCheckoutSearchParams: () => void
  handledPremiumCheckoutSessionRef: MutableRefObject<string | null>
  location: ReturnType<typeof useLocation>
  navigate: ReturnType<typeof useNavigate>
  reloadCoinSummary: () => Promise<void>
  setConfirmedPremiumCoins: Dispatch<SetStateAction<number | null>>
  setIsConfirmingPremiumPurchase: Dispatch<SetStateAction<boolean>>
  setIsPremiumPurchaseDialogOpen: Dispatch<SetStateAction<boolean>>
  setIsPremiumPurchaseResultDialogOpen: Dispatch<SetStateAction<boolean>>
  setPremiumPurchaseError: Dispatch<SetStateAction<string | null>>
  i18n: I18n
}) {
  const {
    appContext,
    checkoutSessionId,
    checkoutState,
    clearPremiumCheckoutSearchParams,
    handledPremiumCheckoutSessionRef,
    location,
    navigate,
    reloadCoinSummary,
    setConfirmedPremiumCoins,
    setIsConfirmingPremiumPurchase,
    setIsPremiumPurchaseDialogOpen,
    setIsPremiumPurchaseResultDialogOpen,
    setPremiumPurchaseError,
    i18n,
  } = args

  useEffect(() => {
    if (checkoutState === "premium-cancel") {
      if (handledPremiumCheckoutSessionRef.current === "premium-cancel") {
        return
      }
      handledPremiumCheckoutSessionRef.current = "premium-cancel"
      toast.message(i18n._(msg`プレミアムコインの購入をキャンセルしました`))
      clearPremiumCheckoutSearchParams()
      return
    }

    if (checkoutState !== "premium-success") {
      return
    }

    setIsPremiumPurchaseDialogOpen(false)
    setIsPremiumPurchaseResultDialogOpen(true)
    setPremiumPurchaseError(null)
    setConfirmedPremiumCoins(null)

    if (appContext.isLoading) {
      setIsConfirmingPremiumPurchase(true)
      return
    }

    if (!appContext.isLoggedIn) {
      setIsConfirmingPremiumPurchase(false)
      setPremiumPurchaseError(
        i18n._(
          msg`ログイン状態の確認中に購入完了処理を開始できませんでした。再読み込み後にもう一度ご確認ください。`,
        ),
      )
      return
    }

    if (checkoutSessionId && !checkoutSessionId.startsWith("cs_")) {
      handledPremiumCheckoutSessionRef.current = checkoutSessionId
      setPremiumPurchaseError(
        i18n._(msg`購入情報が不正です。もう一度購入画面からお試しください。`),
      )
      clearPremiumCheckoutSearchParams()
      return
    }

    if (!checkoutSessionId) {
      handledPremiumCheckoutSessionRef.current = "missing-session"
      setConfirmedPremiumCoins(null)
      setIsConfirmingPremiumPurchase(false)
      setPremiumPurchaseError(
        i18n._(msg`購入情報の確認に必要なセッションIDが見つかりませんでした`),
      )
      return
    }

    const checkoutKey = checkoutSessionId
    if (handledPremiumCheckoutSessionRef.current === checkoutKey) {
      return
    }
    handledPremiumCheckoutSessionRef.current = checkoutKey

    const confirmPremiumPurchase = async () => {
      try {
        setIsConfirmingPremiumPurchase(true)

        const headers = await getViewerRequestHeaders({
          includeJsonContentType: true,
        })
        const response = await fetch("/api/stripe/premium-coins-confirm", {
          method: "POST",
          headers,
          body: JSON.stringify({ sessionId: checkoutSessionId }),
        })

        const json = (await response.json()) as PremiumConfirmResponse

        const paymentStatus = json.data?.paymentStatus ?? null

        if (
          !response.ok ||
          json.error ||
          (!json.data?.reflected &&
            paymentStatus !== "rate_limited" &&
            paymentStatus !== "pending" &&
            paymentStatus !== "unpaid")
        ) {
          throw new Error(
            json.error ??
              (json.data?.paymentStatus === "paid"
                ? i18n._(
                    msg`購入内容の反映に失敗しました。再読み込み後も反映されない場合はお問い合わせください。`,
                  )
                : i18n._(msg`購入完了を確認できませんでした`)),
          )
        }

        if (!json.data?.reflected && paymentStatus === "rate_limited") {
          setPremiumPurchaseError(
            i18n._(
              msg`決済は完了しています。現在反映処理が混み合っているため、しばらくしてから残高をご確認ください。`,
            ),
          )
          clearPremiumCheckoutSearchParams()
          return
        }

        // コンビニ払いなど後から支払う方法では、決済画面から戻った時点ではまだ払われていない
        if (!json.data?.reflected && paymentStatus === "unpaid") {
          setPremiumPurchaseError(
            i18n._(
              msg`コンビニでのお支払いを待っています。お支払い番号は決済画面とメールでお知らせしています。お支払いが確認されると、コインが付きます。`,
            ),
          )
          clearPremiumCheckoutSearchParams()
          return
        }

        if (!json.data?.reflected && paymentStatus === "pending") {
          setPremiumPurchaseError(
            i18n._(msg`決済確認中です。しばらくしてから残高をご確認ください。`),
          )
          clearPremiumCheckoutSearchParams()
          return
        }

        setConfirmedPremiumCoins(json.data?.totalCoins ?? null)
        await reloadCoinSummary()
        clearPremiumCheckoutSearchParams()
      } catch (error) {
        setConfirmedPremiumCoins(null)
        const message =
          toDisplayErrorMessage(error, i18n._(msg`エラーが発生しました`))
        setPremiumPurchaseError(message)
        toast.error(message)
      } finally {
        setIsConfirmingPremiumPurchase(false)
      }
    }

    void confirmPremiumPurchase()
  }, [
    appContext.isLoading,
    appContext.isLoggedIn,
    checkoutSessionId,
    checkoutState,
    location.pathname,
    navigate,
    i18n,
  ])
}
