import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLoyaltyStatus } from "~/lib/loyalty-perks"
import { PlusLoyaltyPerks } from "~/routes/($lang)._main.plus._index/components/plus-loyalty-perks"
import { useLingui } from "@lingui/react/macro"
import { useSuspenseQuery } from "@apollo/client/index"
import { getAuth, getIdToken } from "firebase/auth"
import { graphql } from "gql.tada"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { LeaveSurveyFields } from "~/components/leave-survey-fields"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog"
import { Button } from "~/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { Separator } from "~/components/ui/separator"
import { useLiteOffer } from "~/hooks/use-lite-offer"
import { useStandardUpgradeOffer } from "~/hooks/use-member-plan-change"
import { usePrepaidPass } from "~/hooks/use-prepaid-pass"
import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLocale } from "~/hooks/use-locale"
import { Link } from "~/lib/app/locale-router"
import { useApproxCurrency } from "~/hooks/use-approx-price-text"
import { DEFAULT_LOCALE, getLocaleConfig } from "~/lib/i18n/locales"
import {
  isForeignBilling,
  type SubscriptionBilling,
  toBillingPriceText,
} from "~/utils/billing-price"
import { cn } from "~/lib/utils"
import { PassBenefitList } from "~/routes/($lang)._main.plus._index/components/pass-benefit-list"
import { PassImageGenerationBenefitList } from "~/routes/($lang)._main.plus._index/components/pass-image-generation-benefit-list"
import { planCtaClassName } from "~/routes/($lang)._main.plus._index/components/pass-plan-description"
import { PlusAbout } from "~/routes/($lang)._main.plus._index/components/plus-about"
import { PrepaidPassPanel } from "~/routes/($lang)._main.plus._index/components/prepaid-pass-panel"
import { TrialStatusBanner } from "~/routes/($lang)._main.plus._index/components/trial-status-banner"
import type { SubscriptionPause } from "~/routes/api.stripe.subscription-pause/route"
import {
  emptyLeaveSurveyAnswer,
  isLeaveSurveyComplete,
  type LeaveSurveyAnswer,
  toLeaveSurveyDetails,
} from "~/utils/leave-survey"
import { toDateText } from "~/utils/to-date-text"
import { toTrialDateText } from "~/utils/to-trial-date-text"
import { trackGrowthEvent } from "~/utils/track-growth-event"

/**
 * Remix v3_singleFetch モードでは、action が Response を返しても
 * 通常の fetch() には HTML ページが返ることがある。
 * この関数はその両方を透過的にハンドリングし、JSON を取り出す。
 */
async function parseActionResponse<T>(response: Response): Promise<{
  ok: boolean
  json: T | null
  isHtmlWrapped: boolean
  statusHint: string | null
}> {
  const responseText = await response.text()
  const isHtmlWrapped =
    responseText.trim().startsWith("<!DOCTYPE") ||
    responseText.trim().startsWith("<html")

  if (isHtmlWrapped) {
    const statusMatch = responseText.match(/"status","([^"]+)"/)
    // Remix SSR ラップされた場合: streamController の enqueue 内に JSON が埋め込まれている
    // 例: "\"error\",\"data\",{...},\"status\",\"cancellation_requested\""
    // action が成功していれば "\"error\"" の次に null が来る
    // ここでは response.ok + HTML = action 成功とみなす
    return {
      ok: response.ok,
      json: null,
      isHtmlWrapped: true,
      statusHint: statusMatch?.[1] ?? null,
    }
  }

  const json = (() => {
    if (!responseText) return null
    try {
      return JSON.parse(responseText) as T
    } catch {
      return null
    }
  })()

  return { ok: response.ok, json, isHtmlWrapped: false, statusHint: null }
}

export function PlusForm() {
  const { t: tl, i18n } = useLingui()
  const isDefaultLocale = i18n.locale === DEFAULT_LOCALE
  // この画面の金額は Stripe の決済画面を通らずに請求するので、実際に請求される通貨で出す（toBillingPriceText）
  const approx = useApproxCurrency()
  const locale = useLocale()
  const { intlLocale } = getLocaleConfig(locale)
  const toDate = (time: number) => toTrialDateText(time, locale)
  const toName = (type: "LITE" | "STANDARD" | "PREMIUM" | "TWO_DAYS") =>
    i18n._(PASS_NAMES[type])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCancelScheduled, setIsCancelScheduled] = useState(false)
  // 下のプランへの変更の予約（次回の更新日から切り替わる。API の scheduled-change）
  const [scheduledChange, setScheduledChange] = useState<{
    passType: "LITE" | "STANDARD" | "PREMIUM"
    effectiveAt: number
    renewalAmountJpy: number
    interval: "month" | "year"
  } | null>(null)
  // 更新の支払いに失敗して未払いのままの契約（プリペイドカードの残高不足など）
  const [unpaidInvoice, setUnpaidInvoice] = useState<{
    passType: string
    amount: number
    hostedInvoiceUrl: string
  } | null>(null)
  const [cancelCompletionMode, setCancelCompletionMode] = useState<
    null | "requested" | "already_canceled"
  >(null)
  const [isPlanChangeDialogOpen, setIsPlanChangeDialogOpen] = useState(false)
  // 解約の前に、安いプランへの変更を案内する（解約は加入 1 か月以内がいちばん多い）
  const [isRetentionOpen, setIsRetentionOpen] = useState(false)
  // 解約の理由と、理由ごとの追加質問の答え（app/utils/leave-survey.ts）
  const [cancelAnswer, setCancelAnswer] = useState<LeaveSurveyAnswer>(
    emptyLeaveSurveyAnswer,
  )
  const cancelReason = cancelAnswer.reason as CancelReason | null
  const isCancelAnswerComplete = isLeaveSurveyComplete(
    "subscription",
    cancelAnswer,
  )
  // 1 か月休止の予約・休止中（解約の代わり）
  const [pause, setPause] = useState<SubscriptionPause>(null)
  // 未払い・休止がないと確かめられたか（ログイン前に選んだプランの決済を自動で続けてよいかの判定に使う）
  const [resumeChecks, setResumeChecks] = useState({
    unpaid: false,
    pause: false,
  })
  // 自動更新なしのパス（PayPay などの 1 回払い）
  const prepaid = usePrepaidPass()
  // 無料お試し中かどうか（お試し中は、終了日とその後の料金・解約の場所を出す）
  const { latestTrial } = useLiteOffer()
  const [isPlanChangePreviewLoading, setIsPlanChangePreviewLoading] =
    useState(false)
  const [planChangeRequest, setPlanChangeRequest] = useState<{
    passType: "LITE" | "STANDARD" | "PREMIUM"
    currentPassType: "LITE" | "STANDARD" | "PREMIUM" | "TWO_DAYS"
  } | null>(null)
  const [planChangePreview, setPlanChangePreview] = useState<{
    passType: string
    renewalAmountJpy: number | null
    interval?: "month" | "year"
    chargedNowAmountJpy: number
    prorationDate: number | null
    // 下のプランへの変更は次回の更新日（effectiveAt）からの予約になる
    scheduled?: boolean
    effectiveAt?: number | null
    // ライト → スタンダードの初月割引（請求日がその日に変わる）
    upgradeOffer?: { firstMonthYen: number; regularYen: number } | null
    // 実際に請求される通貨（API が取れなければ null）
    billing?: SubscriptionBilling | null
  } | null>(null)
  // 契約中の自動更新が請求される通貨（次回の請求などの行に使う）
  const [billing, setBilling] = useState<SubscriptionBilling | null>(null)
  /**
   * 請求される通貨での金額の文。日本語の表示で円の契約（または不明）なら null（今まで通り「◯円」の文を使う）
   * 確認の画面はプレビューの通貨（その時点の契約）、ほかの行は契約の通貨
   */
  const toBillText = (
    yen: number,
    target: SubscriptionBilling | null,
    isYenFirst = false,
  ) =>
    toBillingPriceText({
      isYenFirst,
      yen,
      billing: target,
      locale: i18n.locale,
      isDefaultLocale,
      approx,
    })
  const { data } = useSuspenseQuery<{
    viewer: {
      id: string
      currentPass: {
        id: string
        type: "LITE" | "STANDARD" | "PREMIUM" | "TWO_DAYS"
        price: number
        periodEnd: number
        paymentProvider: string
      } | null
    } | null
  }>(viewerCurrentPassQuery, {})

  // ライト（Stripe）の人がスタンダードへ上げるときの初月割引（初月 ¥980。対象かどうかはプラン変更のときにサーバーが決める）
  const standardUpgradeOffer = useStandardUpgradeOffer(
    data.viewer?.currentPass?.type === "LITE" &&
      data.viewer.currentPass.paymentProvider !== "APP_STORE" &&
      data.viewer.currentPass.paymentProvider !== "GOOGLE_PLAY",
  )

  const loyaltyStatus = useLoyaltyStatus(Boolean(data.viewer?.currentPass))

  const withAuthHeader = async () => {
    const currentUser = getAuth().currentUser
    if (!currentUser) {
      throw new Error(
        tl({ message: `ログインが必要です`, context: "Please log in." }),
      )
    }

    const idToken = await getIdToken(currentUser)

    return {
      authorization: `Bearer ${idToken}`,
      "content-type": "application/json",
    }
  }

  const onOpenBillingPortal = async () => {
    setIsSubmitting(true)
    try {
      const headers = await withAuthHeader()
      const response = await fetch("/api/stripe/billing-portal", {
        method: "POST",
        headers,
      })
      const { ok, json } = await parseActionResponse<{
        error: string | null
        data: { url: string } | null
      }>(response)
      if (ok && !json?.error && json?.data?.url) {
        window.location.href = json.data.url
        return
      }
      toast(
        (isDefaultLocale ? json?.error : undefined) ??
          tl`お支払い方法の変更画面を開けませんでした。`,
      )
    } catch {
      toast(tl`お支払い方法の変更画面を開けませんでした。`)
    }
    setIsSubmitting(false)
  }

  const onCancelCurrentSubscription = async (reason?: CancelReason) => {
    if (isCancelScheduled) {
      toast(tl`すでに解約手続き済みです。次回更新日までは利用できます。`)
      return
    }

    // 理由を選んだ画面から来たときは、その画面を確認とする
    if (
      !reason &&
      !window.confirm(tl`現在のサブスクを解約します。よろしいですか？`)
    ) {
      return
    }

    try {
      setIsSubmitting(true)
      const headers = await withAuthHeader()
      const response = await fetch("/api/stripe/subscription-cancel", {
        method: "POST",
        headers,
        body: JSON.stringify({
          reason: reason ?? null,
          reasonNote:
            reason === "other" ? cancelAnswer.text.trim().slice(0, 500) : null,
          reasonDetails: reason
            ? toLeaveSurveyDetails("subscription", cancelAnswer)
            : null,
        }),
      })

      const { ok, json, isHtmlWrapped } = await parseActionResponse<{
        error: string | null
        data: { status: string } | null
      }>(response)

      if (isHtmlWrapped) {
        if (!ok) {
          toast(tl`解約に失敗しました。`)
          return
        }
        // Remix が HTML を返したが action は成功済み
        setIsCancelScheduled(true)
        setCancelCompletionMode("requested")
        toast(
          tl`解約手続きが完了しました。メールが届かない場合でも、この画面に解約予定日が表示されていれば完了しています。`,
        )
        return
      }

      if (!ok || json?.error || !json?.data) {
        toast(
          (isDefaultLocale ? json?.error : undefined) ??
            tl`解約に失敗しました。`,
        )
        return
      }

      setIsCancelScheduled(true)
      setCancelCompletionMode(
        json.data.status === "already_canceled"
          ? "already_canceled"
          : "requested",
      )
      toast(
        json.data.status === "already_canceled"
          ? tl`すでに解約手続きは完了しています。キャンセルボタンが表示される場合でも、表示キャッシュの可能性があるためご安心ください。`
          : tl`解約手続きが完了しました。メールが届かない場合でも、この画面に解約予定日が表示されていれば完了しています。`,
      )
    } catch (error) {
      if (error instanceof Error) {
        toast(toDisplayErrorMessage(error))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const loadPause = async () => {
    try {
      const headers = await withAuthHeader()
      const response = await fetch("/api/stripe/subscription-pause", {
        headers,
      })
      const { ok, json } = await parseActionResponse<{
        error: string | null
        data: SubscriptionPause
      }>(response)
      setPause(json?.data ?? null)
      if (ok && json && !json.error) {
        setResumeChecks((prev) => ({ ...prev, pause: true }))
      }
    } catch {
      // 休止の表示が出ないだけ
    }
  }

  useEffect(() => {
    if (data.viewer) void loadPause()
  }, [data.viewer?.id])

  const onPauseSubscription = async (reason: CancelReason | null) => {
    setIsSubmitting(true)
    try {
      const headers = await withAuthHeader()
      const response = await fetch("/api/stripe/subscription-pause", {
        method: "POST",
        headers,
        body: JSON.stringify({ reason }),
      })
      const { ok, json } = await parseActionResponse<{
        error: string | null
        data: SubscriptionPause
      }>(response)
      if (!ok || json?.error || !json?.data) {
        toast(
          (isDefaultLocale ? json?.error : undefined) ??
            tl`休止の手続きに失敗しました。時間をおいてもう一度お試しください。`,
        )
        return
      }
      setPause(json.data)
      setIsRetentionOpen(false)
      const toPauseDate = isDefaultLocale ? toDateText : toDate
      const pausedFrom = toPauseDate(json.data.pausedFrom)
      const resumesAt = toPauseDate(json.data.nextBillingAt)
      toast(
        tl`${pausedFrom} から1か月休止します。${resumesAt} に自動で再開します。`,
      )
    } catch (error) {
      toast(
        toDisplayErrorMessage(error, tl`休止の手続きに失敗しました。`),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const onUnpauseSubscription = async () => {
    setIsSubmitting(true)
    try {
      const headers = await withAuthHeader()
      const response = await fetch("/api/stripe/subscription-pause", {
        method: "DELETE",
        headers,
      })
      const { ok, json } = await parseActionResponse<{ error: string | null }>(
        response,
      )
      if (!ok || json?.error) {
        toast(
          (isDefaultLocale ? json?.error : undefined) ??
            tl`休止の取り消しに失敗しました。`,
        )
        return
      }
      trackGrowthEvent("pause_undo", "")
      setPause(null)
      toast(tl`休止を取り消しました。これまでどおり続きます。`)
    } catch (error) {
      toast(
        toDisplayErrorMessage(error, tl`休止の取り消しに失敗しました。`),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const onResumeSubscription = async () => {
    if (!window.confirm(tl`解約を取り消して、サブスクを継続しますか？`)) {
      return
    }

    try {
      setIsSubmitting(true)
      const headers = await withAuthHeader()
      const response = await fetch("/api/stripe/subscription-resume", {
        method: "POST",
        headers,
      })

      const { ok, json, isHtmlWrapped } = await parseActionResponse<{
        error: string | null
        data: { status: string } | null
      }>(response)

      if (isHtmlWrapped) {
        if (!ok) {
          toast(tl`解約取り消しに失敗しました。`)
          return
        }
        setIsCancelScheduled(false)
        setCancelCompletionMode(null)
        toast(tl`解約を取り消しました。引き続きご利用いただけます。`)
        return
      }

      if (!ok || json?.error || !json?.data) {
        toast(
          (isDefaultLocale ? json?.error : undefined) ??
            tl`解約取り消しに失敗しました。`,
        )
        return
      }

      setIsCancelScheduled(false)
      setCancelCompletionMode(null)
      toast(tl`解約を取り消しました。引き続きご利用いただけます。`)
    } catch (error) {
      if (error instanceof Error) {
        toast(toDisplayErrorMessage(error))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const onChangeCurrentPlan = async (
    passType: "LITE" | "STANDARD" | "PREMIUM",
    currentPassType: "LITE" | "STANDARD" | "PREMIUM" | "TWO_DAYS",
    prorationDate: number | null = null,
  ) => {
    try {
      setIsSubmitting(true)
      const headers = await withAuthHeader()
      const response = await fetch("/api/stripe/subscription-change-plan", {
        method: "POST",
        headers,
        body: JSON.stringify({
          passType,
          currentPassType,
          prorationDate: prorationDate === null ? null : String(prorationDate),
        }),
      })

      const { ok, json, isHtmlWrapped } = await parseActionResponse<{
        error: string | null
        data: {
          passType: string
          renewalAmountJpy: number | null
          chargedNowAmountJpy: number
          requiresAction?: boolean
          paymentPageUrl?: string | null
          paymentIntentStatus?: string | null
          scheduled?: boolean
          effectiveAt?: number | null
          canceledScheduledPassType?: string | null
        } | null
      }>(response)

      if (isHtmlWrapped) {
        if (!ok) {
          toast(tl`プラン変更に失敗しました。`)
          return
        }
        toast(tl`プラン変更を受け付けました。`)
        setTimeout(() => {
          window.location.reload()
        }, 1200)
        return
      }

      if (!ok || json?.error || !json?.data) {
        toast(
          (isDefaultLocale ? json?.error : undefined) ??
            tl`プラン変更に失敗しました。`,
        )
        return
      }

      if (json.data.requiresAction) {
        if (json.data.paymentPageUrl) {
          toast(tl`追加のカード認証が必要です。Stripe の決済画面へ移動します。`)
          window.location.href = json.data.paymentPageUrl
          return
        }

        toast(
          tl`追加のカード認証が必要ですが、決済画面を開けませんでした。時間をおいて再度お試しください。`,
        )
        return
      }

      const nextPassName = toName(
        (json.data.passType as "LITE" | "STANDARD" | "PREMIUM" | "TWO_DAYS") ??
          passType,
      )
      // 下のプランへの変更は予約（今の期間は今のプランのまま）。予約の取り消しも同じ API
      if (json.data.scheduled && json.data.effectiveAt) {
        const effectiveDate = toDate(json.data.effectiveAt)
        toast(
          tl`${nextPassName}への変更を予約しました。${effectiveDate} までは今のプランをそのままご利用いただけます。`,
        )
        setTimeout(() => {
          window.location.reload()
        }, 1200)
        return
      }
      if (json.data.canceledScheduledPassType) {
        toast(tl`プラン変更の予約を取り消しました。`)
        setTimeout(() => {
          window.location.reload()
        }, 1200)
        return
      }
      const chargedNowAmountJpy = json.data.chargedNowAmountJpy ?? 0
      const renewalAmountJpy = json.data.renewalAmountJpy ?? null

      const toastBilling = planChangePreview?.billing ?? billing
      const renewalPrice = toBillText(renewalAmountJpy ?? 0, toastBilling)
      const chargedPrice = toBillText(chargedNowAmountJpy, toastBilling)
      if (renewalPrice !== null && chargedPrice !== null) {
        toast(
          chargedNowAmountJpy > 0
            ? tl`プラン変更が完了しました。${nextPassName}に即時変更し、今回 ${chargedPrice}を決済しました。次回以降は月額${renewalPrice}です。`
            : tl`プラン変更が完了しました。${nextPassName}に変更しました。今回の即時請求はなく、次回以降は月額${renewalPrice}です。`,
        )
      } else if (chargedNowAmountJpy > 0) {
        toast(
          tl`プラン変更が完了しました。${nextPassName}に即時変更し、今回 ${chargedNowAmountJpy}円を決済しました。次回以降は月額${renewalAmountJpy}円です。`,
        )
      } else {
        toast(
          tl`プラン変更が完了しました。${nextPassName}に変更しました。今回の即時請求はなく、次回以降は月額${renewalAmountJpy}円です。`,
        )
      }
      setTimeout(() => {
        window.location.reload()
      }, 1200)
    } catch (error) {
      if (error instanceof Error) {
        toast(toDisplayErrorMessage(error))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const openPlanChangeDialog = async (
    passType: "LITE" | "STANDARD" | "PREMIUM",
    currentPassType: "LITE" | "STANDARD" | "PREMIUM" | "TWO_DAYS",
  ) => {
    try {
      setIsPlanChangePreviewLoading(true)
      setPlanChangeRequest({ passType, currentPassType })
      setPlanChangePreview(null)
      setIsPlanChangeDialogOpen(true)

      const headers = await withAuthHeader()
      const response = await fetch(
        "/api/stripe/subscription-change-plan-preview",
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            passType,
            currentPassType,
          }),
        },
      )

      const { ok, json } = await parseActionResponse<{
        error: string | null
        data: {
          passType: string
          renewalAmountJpy: number | null
          interval?: "month" | "year"
          chargedNowAmountJpy: number
          prorationDate: number | null
          scheduled?: boolean
          effectiveAt?: number | null
        } | null
      }>(response)

      if (!ok || json?.error || !json?.data) {
        setIsPlanChangeDialogOpen(false)
        toast(
          (isDefaultLocale ? json?.error : undefined) ??
            tl`プラン変更内容の確認に失敗しました。`,
        )
        return
      }

      setPlanChangePreview(json.data)
    } catch (error) {
      setIsPlanChangeDialogOpen(false)
      if (error instanceof Error) {
        toast(toDisplayErrorMessage(error))
      }
    } finally {
      setIsPlanChangePreviewLoading(false)
    }
  }

  if (data.viewer === null) {
    return <PlusAbout showUpgradePlansOnly={true} showFreePlan={true} />
  }

  const currentPass = data.viewer.currentPass

  const nextDateText = currentPass ? toDate(currentPass.periodEnd) : ""
  const scheduledDateText = planChangePreview?.effectiveAt
    ? toDate(planChangePreview.effectiveAt)
    : nextDateText
  const scheduledPassName = scheduledChange
    ? toName(scheduledChange.passType)
    : ""
  const scheduledChangeDateText = scheduledChange
    ? toDate(scheduledChange.effectiveAt)
    : ""

  const currentPassName = currentPass ? toName(currentPass.type) : ""
  // 日本語の画面は桁区切りなし（英語は桁区切りあり）
  const currentPassPrice = currentPass
    ? isDefaultLocale
      ? String(currentPass.price)
      : currentPass.price.toLocaleString(intlLocale)
    : ""
  const upgradeFirstMonthPrice =
    planChangePreview?.upgradeOffer?.firstMonthYen.toLocaleString(intlLocale)
  const renewalAmount = planChangePreview?.renewalAmountJpy ?? 0
  const standardFirstMonthPrice =
    standardUpgradeOffer?.firstMonthYen.toLocaleString(intlLocale)
  const unpaidPassName = unpaidInvoice
    ? toName(
        unpaidInvoice.passType as "LITE" | "STANDARD" | "PREMIUM" | "TWO_DAYS",
      )
    : ""
  const unpaidAmount = unpaidInvoice?.amount.toLocaleString() ?? ""
  // 請求される通貨での金額（日本語の表示で円の契約なら使わず、今まで通りの「◯円」の文）
  const dialogBilling = planChangePreview?.billing ?? billing
  const isDialogBillText = toBillText(0, dialogBilling) !== null
  const isBillText = toBillText(0, billing) !== null
  const isDialogForeign = isForeignBilling(dialogBilling)
  const dialogBillingCode = dialogBilling?.currency.toUpperCase() ?? ""
  const unpaidLocalPrice = toBillText(unpaidInvoice?.amount ?? 0, billing) ?? ""
  const currentLocalPrice = toBillText(currentPass?.price ?? 0, billing) ?? ""
  // 確認の画面の今お支払いする額・更新時の額は、確定している円を主に出して現地通貨の目安を添える
  const renewalLocalPrice = toBillText(renewalAmount, dialogBilling, true) ?? ""
  const chargedNowLocalPrice =
    toBillText(
      planChangePreview?.chargedNowAmountJpy ?? 0,
      dialogBilling,
      true,
    ) ?? ""
  const upgradeFirstMonthLocalPrice =
    toBillText(
      planChangePreview?.upgradeOffer?.firstMonthYen ?? 0,
      dialogBilling,
    ) ?? ""
  const upgradeRegularLocalPrice =
    toBillText(
      planChangePreview?.upgradeOffer?.regularYen ?? 0,
      dialogBilling,
      true,
    ) ?? ""
  const standardFirstMonthLocalPrice =
    toBillText(standardUpgradeOffer?.firstMonthYen ?? 0, billing) ?? ""
  const liteLocalPrice = toBillText(480, billing) ?? ""

  // 更新のたびに付く継続ボーナス（プレミアムコイン）
  const loyaltyCoins =
    currentPass?.type === "PREMIUM"
      ? 600
      : currentPass?.type === "STANDARD"
        ? 300
        : 100

  // iOS アプリ（App Store）・Android アプリ（Google Play）で買ったプランはウェブ（Stripe）では変更・解約できない
  const isGooglePlayPass = currentPass?.paymentProvider === "GOOGLE_PLAY"
  const isAppStorePass =
    currentPass?.paymentProvider === "APP_STORE" || isGooglePlayPass
  // 自動更新なしのパスは解約・変更・カードの変更がない（期限が来ると終わる）
  const isPrepaidPass =
    currentPass !== null && prepaid.status?.pass?.passType === currentPass?.type
  const isManagedElsewhere = isAppStorePass || isPrepaidPass
  const nextPassName = planChangePreview
    ? toName(
        planChangePreview.passType as
          | "LITE"
          | "STANDARD"
          | "PREMIUM"
          | "TWO_DAYS",
      )
    : ""

  useEffect(() => {
    const loadUnpaidInvoice = async () => {
      try {
        const headers = await withAuthHeader()
        const response = await fetch("/api/stripe/subscription-unpaid", {
          method: "POST",
          headers,
        })
        const { ok, json } = await parseActionResponse<{
          error: string | null
          data: {
            passType: string
            amount: number
            hostedInvoiceUrl: string
          } | null
        }>(response)
        if (ok && !json?.error && json?.data?.hostedInvoiceUrl) {
          setUnpaidInvoice(json.data)
        } else if (ok && json && !json.error) {
          setResumeChecks((prev) => ({ ...prev, unpaid: true }))
        }
      } catch {
        // 取得できなくても通常の表示を続ける
      }
    }

    loadUnpaidInvoice()
  }, [])

  // 契約中の自動更新が請求される通貨（円の契約なら円、Adaptive Pricing の契約ならその通貨で金額を出す）
  const hasStripeSubscription =
    currentPass !== null && !isAppStorePass && !isPrepaidPass
  useEffect(() => {
    if (!hasStripeSubscription) return
    const loadBilling = async () => {
      try {
        const headers = await withAuthHeader()
        const response = await fetch(
          "/api/stripe/subscription-billing-currency",
          { method: "POST", headers },
        )
        const { ok, json } = await parseActionResponse<{
          error: string | null
          data: SubscriptionBilling | null
        }>(response)
        if (ok && !json?.error && json?.data) setBilling(json.data)
      } catch {
        // 取れなければ円に目安を添えて出す
      }
    }
    loadBilling()
  }, [hasStripeSubscription])

  useEffect(() => {
    if (!hasStripeSubscription) return
    const loadScheduledChange = async () => {
      try {
        const headers = await withAuthHeader()
        const response = await fetch(
          "/api/stripe/subscription-scheduled-change",
          { method: "POST", headers },
        )
        const { ok, json } = await parseActionResponse<{
          error: string | null
          data: {
            passType: "LITE" | "STANDARD" | "PREMIUM"
            effectiveAt: number
            renewalAmountJpy: number
            interval: "month" | "year"
          } | null
        }>(response)
        if (ok && !json?.error && json?.data) setScheduledChange(json.data)
      } catch {
        // 取れなければ予約の表示を出さない
      }
    }
    loadScheduledChange()
  }, [hasStripeSubscription])

  useEffect(() => {
    const loadCancellationStatus = async () => {
      if (!currentPass || isAppStorePass || isPrepaidPass) {
        return
      }

      try {
        const headers = await withAuthHeader()
        const response = await fetch("/api/stripe/subscription-status", {
          method: "POST",
          headers,
        })

        const { ok, json, isHtmlWrapped, statusHint } =
          await parseActionResponse<{
            error: string | null
            data: { status: string | null } | null
          }>(response)

        if (isHtmlWrapped) {
          setIsCancelScheduled(
            statusHint === "cancellation_requested" ||
              statusHint === "canceled" ||
              statusHint === "already_canceled",
          )
          return
        }

        if (!ok || json?.error || !json?.data) {
          return
        }

        setIsCancelScheduled(
          json.data.status === "cancellation_requested" ||
            json.data.status === "canceled" ||
            json.data.status === "already_canceled",
        )
      } catch {
        // no-op: fallback to optimistic local state
      }
    }

    loadCancellationStatus()
  }, [currentPass])

  return (
    <>
      <AlertDialog open={isRetentionOpen} onOpenChange={setIsRetentionOpen}>
        <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {tl`解約する前に、理由を教えてください`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {tl`これからの改善に使わせていただきます。解約しても、今の期間の終わりまではそのまま使えます。`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <LeaveSurveyFields
            kind="subscription"
            value={cancelAnswer}
            onChange={setCancelAnswer}
            onReasonSelect={(reason) =>
              trackGrowthEvent("cancel_reason", reason)
            }
          />
          {/* 継続特典: 解約すると特典が止まり、累計も増えなくなることを伝える */}
          {currentPass && !isManagedElsewhere && (
            <div className="space-y-1.5" data-testid="cancel-loyalty-notice">
              {loyaltyStatus && loyaltyStatus.months > 0 && (
                <p className="rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/5 px-3 py-2 text-sm">
                  {tl`いまのプランで累計${loyaltyStatus.planMonths ?? loyaltyStatus.months}か月目（${loyaltyStatus.planDays ?? loyaltyStatus.activeDays}日）です。解約すると特典が止まり、累計の日数も増えなくなります。`}
                  {loyaltyStatus.next
                    ? tl`あと${loyaltyStatus.next.daysLeft}日で${loyaltyStatus.next.months}か月目の特典です。`
                    : ""}
                </p>
              )}
              <PlusLoyaltyPerks status={loyaltyStatus} isCompact />
            </div>
          )}
          {cancelReason && currentPass && (
            <RetentionSuggestion
              reason={cancelReason}
              passType={currentPass.type}
              canPause={!isManagedElsewhere && !isCancelScheduled}
              isSubmitting={isSubmitting}
              onPause={() => {
                trackGrowthEvent("retention_pause", currentPass.type)
                void onPauseSubscription(cancelReason)
              }}
              litePriceText={isBillText ? liteLocalPrice : null}
              onDowngrade={() => {
                trackGrowthEvent("retention_lite", currentPass.type)
                setIsRetentionOpen(false)
                openPlanChangeDialog("LITE", currentPass.type)
              }}
            />
          )}
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => {
                trackGrowthEvent("retention_keep", currentPass?.type ?? "")
              }}
            >
              {tl`続ける`}
            </AlertDialogAction>
            <AlertDialogCancel
              disabled={
                cancelReason === null || !isCancelAnswerComplete || isSubmitting
              }
              onClick={() => {
                if (!cancelReason || !isCancelAnswerComplete) return
                trackGrowthEvent("retention_cancel", currentPass?.type ?? "")
                onCancelCurrentSubscription(cancelReason)
              }}
            >
              {tl`解約する`}
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={isPlanChangeDialogOpen}
        onOpenChange={(open) => {
          if (isSubmitting) {
            return
          }
          setIsPlanChangeDialogOpen(open)
          if (!open) {
            setPlanChangeRequest(null)
            setPlanChangePreview(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tl`プラン変更の確認`}</AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              {isPlanChangePreviewLoading || !planChangeRequest ? (
                <p>{tl`Stripe の請求内容を確認しています...`}</p>
              ) : (
                <>
                  {planChangePreview?.scheduled ? null : (
                    <p>
                      {tl`現在の${currentPassName}から${nextPassName}へ、すぐに切り替えます。`}
                    </p>
                  )}
                  {planChangePreview?.scheduled ? (
                    // 下のプランへの変更は次回の更新日から（今の期間は今のプランのまま。差額の精算はしない）
                    <>
                      <p>
                        {tl`${currentPassName}は ${scheduledDateText} まで今のままご利用いただけます。${scheduledDateText} から${nextPassName}に切り替わります。`}
                      </p>
                      <p>
                        {isDialogBillText
                          ? planChangePreview.interval === "year"
                            ? tl`今回のお支払いはありません。${scheduledDateText} から年額 ${renewalLocalPrice} で継続されます。`
                            : tl`今回のお支払いはありません。${scheduledDateText} から月額 ${renewalLocalPrice} で継続されます。`
                          : planChangePreview.interval === "year"
                            ? tl`今回のお支払いはありません。${scheduledDateText} から年額 ${renewalAmount}円 で継続されます。`
                            : tl`今回のお支払いはありません。${scheduledDateText} から月額 ${renewalAmount}円 で継続されます。`}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {tl`切り替わる日までは、このページから予約を取り消せます。`}
                      </p>
                    </>
                  ) : planChangePreview?.upgradeOffer ? (
                    <>
                      <p className="font-bold text-fuchsia-700 dark:text-fuchsia-300">
                        {isDialogBillText
                          ? tl`ライトの方だけの初月 ${upgradeFirstMonthLocalPrice} が適用されます。`
                          : tl`ライトの方だけの初月 ¥${upgradeFirstMonthPrice} が適用されます。`}
                      </p>
                      <p>
                        {isDialogBillText
                          ? tl`今回の決済額は ${chargedNowLocalPrice} です（${currentPassName}の残りの日数分を差し引き済み）。今日から1か月が新しい期間になり、その後は月額 ${upgradeRegularLocalPrice} で継続されます。`
                          : tl`今回の決済額は ${planChangePreview.chargedNowAmountJpy}円 です（${currentPassName}の残りの日数分を差し引き済み）。今日から1か月が新しい期間になり、その後は月額 ${planChangePreview.upgradeOffer.regularYen}円 で継続されます。`}
                      </p>
                      {isDialogForeign && (
                        <p className="text-muted-foreground text-xs">
                          {tl`ご請求は円の額を請求時の Stripe のレートで ${dialogBillingCode} に換算した額です。（≈）は前回のお支払いのレートでの目安です。`}
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <p>
                        {planChangePreview?.chargedNowAmountJpy &&
                        planChangePreview.chargedNowAmountJpy > 0
                          ? isDialogBillText
                            ? tl`今回の即時決済額は ${chargedNowLocalPrice} です。未使用期間分の調整を反映した日割り差額として Stripe で決済します。`
                            : tl`今回の即時決済額は ${planChangePreview.chargedNowAmountJpy}円 です。未使用期間分の調整を反映した日割り差額として Stripe で決済します。`
                          : tl`今回は即時請求は発生しません。`}
                      </p>
                      <p>
                        {isDialogBillText
                          ? planChangePreview?.interval === "year"
                            ? tl`次回更新日 ${nextDateText} 以降は、年額 ${renewalLocalPrice} で継続されます。`
                            : tl`次回更新日 ${nextDateText} 以降は、月額 ${renewalLocalPrice} で継続されます。`
                          : planChangePreview?.interval === "year"
                            ? tl`次回更新日 ${nextDateText} 以降は、年額 ${renewalAmount}円 で継続されます。`
                            : tl`次回更新日 ${nextDateText} 以降は、月額 ${renewalAmount}円 で継続されます。`}
                      </p>
                      {isDialogForeign && (
                        // 現地通貨の契約は、請求のたびに Stripe がそのときのレートで換算するので、前もって正確な額は出せない
                        <p className="text-muted-foreground text-xs">
                          {tl`ご請求は円の額を請求時の Stripe のレートで ${dialogBillingCode} に換算した額です。（≈）は前回のお支払いのレートでの目安です。`}
                        </p>
                      )}
                    </>
                  )}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isSubmitting || isPlanChangePreviewLoading}
            >
              {tl({ message: `キャンセル`, context: "Go back" })}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={
                isSubmitting ||
                isPlanChangePreviewLoading ||
                !planChangeRequest ||
                !planChangePreview
              }
              onClick={(event) => {
                event.preventDefault()
                if (!planChangeRequest || !planChangePreview) {
                  return
                }
                void onChangeCurrentPlan(
                  planChangeRequest.passType,
                  planChangeRequest.currentPassType,
                  planChangePreview.prorationDate,
                )
              }}
            >
              {planChangePreview?.chargedNowAmountJpy &&
              planChangePreview.chargedNowAmountJpy > 0
                ? isDialogBillText
                  ? tl`${chargedNowLocalPrice} を決済して変更する`
                  : tl`${planChangePreview.chargedNowAmountJpy}円 を決済して変更する`
                : planChangePreview?.scheduled
                  ? tl`この内容で変更を予約する`
                  : tl`この内容で変更する`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {currentPass ? (
        <>
          {pause && (
            <PauseBanner
              pause={pause}
              isSubmitting={isSubmitting}
              onUnpause={onUnpauseSubscription}
            />
          )}
          {/* 下のプランへの変更の予約 */}
          {scheduledChange && !isCancelScheduled && (
            <div
              className="mb-4 rounded-lg border border-sky-300 bg-sky-50 px-4 py-3 dark:border-sky-700 dark:bg-sky-950/40"
              data-testid="plan-scheduled-change"
            >
              <p className="font-bold text-sky-800 text-sm dark:text-sky-300">
                {tl`${scheduledChangeDateText} から${scheduledPassName}に切り替わります`}
              </p>
              <p className="mt-0.5 text-sky-700 text-sm dark:text-sky-400">
                {tl`それまでは今の${currentPassName}をそのままご利用いただけます。`}
              </p>
              {currentPass.type !== "TWO_DAYS" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-2"
                  disabled={isSubmitting}
                  onClick={() => {
                    const type = currentPass.type
                    if (type === "TWO_DAYS") return
                    if (
                      !window.confirm(
                        tl`プラン変更の予約を取り消して、${currentPassName}を続けますか？`,
                      )
                    ) {
                      return
                    }
                    void onChangeCurrentPlan(type, type)
                  }}
                >
                  {tl`予約を取り消す`}
                </Button>
              )}
            </div>
          )}
          {/* 解約予約中バナー */}
          {isCancelScheduled && (
            <div className="mb-4 rounded-lg border border-orange-300 bg-orange-50 px-4 py-3 dark:border-orange-700 dark:bg-orange-950/40">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 text-xl">⚠️</span>
                <div className="flex-1">
                  <p className="font-bold text-orange-800 text-sm dark:text-orange-300">
                    {cancelCompletionMode === "already_canceled"
                      ? tl`すでに解約手続きは完了しています`
                      : tl`解約予約中`}
                  </p>
                  <p className="mt-0.5 text-orange-700 text-sm dark:text-orange-400">
                    {tl`${nextDateText} に解約されます。それまでは引き続きご利用いただけます。`}
                  </p>
                  <p className="mt-1 text-orange-600 text-xs dark:text-orange-500">
                    {tl`メールが届かない場合でも、この表示と解約予定日が見えていれば解約手続きは完了しています。`}
                  </p>
                  <p className="mt-1 text-orange-600 text-xs dark:text-orange-500">
                    {tl`キャンセルボタンが表示される場合でも、画面表示のキャッシュが残っているだけのことがあります。時間をおいて再表示してください。`}
                  </p>
                  <p className="mt-1 text-orange-600 text-xs dark:text-orange-500">
                    {tl`解約を取り消したい場合は「解約を取り消す」ボタンを押してください。`}
                  </p>
                  {/* 継続特典: 取り消せば日数がそのまま続くことを伝える */}
                  {loyaltyStatus && loyaltyStatus.months > 0 && (
                    <p
                      className="mt-2 rounded-md bg-white/70 px-2 py-1.5 font-semibold text-fuchsia-700 text-xs dark:bg-black/20 dark:text-fuchsia-300"
                      data-testid="cancel-scheduled-loyalty"
                    >
                      {loyaltyStatus.next
                        ? tl`いまのプランで累計${loyaltyStatus.planDays ?? loyaltyStatus.activeDays}日です。解約を取り消せば特典がそのまま続き、あと${loyaltyStatus.next.daysLeft}日で${loyaltyStatus.next.months}か月目の特典が届きます。`
                        : tl`いまのプランで累計${loyaltyStatus.planDays ?? loyaltyStatus.activeDays}日です。解約を取り消せば今の特典がそのまま続きます。`}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
          {latestTrial?.status === "trialing" &&
            currentPass.type === "LITE" &&
            !isManagedElsewhere && (
              <TrialStatusBanner
                trialEnd={latestTrial.trialEnd}
                isCancelScheduled={isCancelScheduled}
                cancelAnchorId="plan-cancel"
              />
            )}
          <div
            className={cn(
              "justify-between gap-x-6 space-y-4 rounded-3xl border bg-gradient-to-br from-violet-500/10 via-transparent to-sky-500/10 p-5 md:space-y-0 md:p-6",
              currentPass && "flex flex-col md:flex-row",
            )}
          >
            <div className="flex-1 space-y-4">
              <p className="inline-flex rounded-full bg-gradient-to-r from-violet-600 to-sky-500 px-3 py-1 font-bold text-white text-xs">
                {tl`ご利用中のプラン`}
              </p>
              <p className="font-bold text-lg">
                {tl`現在、あなたは「${currentPassName}」をご利用中です。`}
              </p>
              <div>
                <div className="flex">
                  <span className="mr-2 mb-2 rounded-full bg-gray-200 px-3 py-1 font-semibold text-gray-700 text-sm dark:bg-gray-700 dark:text-gray-200">
                    {isPrepaidPass
                      ? tl`パスの期限`
                      : isCancelScheduled
                        ? tl`解約予定日`
                        : isAppStorePass
                          ? tl`次回の更新日`
                          : tl`次回の請求日`}
                  </span>
                  <p>{nextDateText}</p>
                </div>
                {!isCancelScheduled && !isManagedElsewhere && (
                  <div className="flex">
                    <span className="mr-2 mb-2 rounded-full bg-gray-200 px-3 py-1 font-semibold text-gray-700 text-sm dark:bg-gray-700 dark:text-gray-200">
                      {tl`次回の請求額`}
                    </span>
                    <p>
                      {scheduledChange
                        ? isBillText
                          ? `${toBillText(scheduledChange.renewalAmountJpy, billing) ?? ""}（${scheduledPassName}）`
                          : tl`${scheduledChange.renewalAmountJpy}円（税込・${scheduledPassName}）`
                        : isBillText
                          ? currentLocalPrice
                          : tl`${currentPassPrice}円（税込）`}
                    </p>
                  </div>
                )}
                {!isCancelScheduled && !isManagedElsewhere && (
                  <div className="flex">
                    <span className="mr-2 mb-2 rounded-full bg-fuchsia-100 px-3 py-1 font-semibold text-fuchsia-800 text-sm dark:bg-fuchsia-900/40 dark:text-fuchsia-200">
                      {tl`継続ボーナス`}
                    </span>
                    <p className="text-sm">
                      {tl`更新のたびに${loyaltyCoins}プレミアムコイン（期限なし）`}
                    </p>
                  </div>
                )}
                {!isCancelScheduled &&
                  !isManagedElsewhere &&
                  loyaltyStatus &&
                  loyaltyStatus.months > 0 && (
                    <div className="flex">
                      <span className="mr-2 mb-2 shrink-0 rounded-full bg-amber-100 px-3 py-1 font-semibold text-amber-800 text-sm dark:bg-amber-900/40 dark:text-amber-200">
                        {tl`継続特典`}
                      </span>
                      <p className="text-sm">
                        {loyaltyStatus.next
                          ? tl`このプランで累計${loyaltyStatus.planMonths ?? loyaltyStatus.months}か月目・あと${loyaltyStatus.next.daysLeft}日で${loyaltyStatus.next.months}か月目の特典`
                          : tl`このプランで累計${loyaltyStatus.planMonths ?? loyaltyStatus.months}か月目・このプランの特典はすべて達成`}
                      </p>
                    </div>
                  )}
              </div>
              {isPrepaidPass ? (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-900 text-sm dark:border-red-900 dark:bg-red-950/30 dark:text-red-100">
                  <p className="font-bold">
                    {tl`自動更新なしのパスをご利用中です`}
                  </p>
                  <p className="mt-1 text-xs leading-5">
                    {tl`${nextDateText} に自動で終わります。解約の手続きは要りません。続けて使うときは、下からパスを延長してください（期限から1か月・1年延びます）。`}
                  </p>
                </div>
              ) : isAppStorePass ? (
                <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sky-900 text-sm dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-100">
                  <p className="font-bold">
                    {isGooglePlayPass
                      ? tl`このプランは Android アプリ（Google Play）でご購入いただいたものです`
                      : tl`このプランは iPhone アプリ（App Store）でご購入いただいたものです`}
                  </p>
                  <p className="mt-1 text-xs leading-5">
                    {isGooglePlayPass
                      ? tl`プランの変更・解約は、Google Play ストアアプリの［プロフィール］→［お支払いと定期購入］→［定期購入］から行えます。お支払いは Google が管理しているため、この画面からは変更・解約できません。`
                      : tl`プランの変更・解約は、iPhone の［設定］→［Apple ID］→［サブスクリプション］から行えます。お支払いは Apple が管理しているため、この画面からは変更・解約できません。`}
                  </p>
                </div>
              ) : (
                <p>
                  {tl`この画面からサブスクのキャンセル・プラン変更・お支払いカードの変更を行えます。`}
                </p>
              )}
              {!isCancelScheduled && !isManagedElsewhere && (
                <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sky-900 text-sm dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-100">
                  <p className="font-bold">{tl`解約後の確認について`}</p>
                  <p className="mt-1 text-xs leading-5">
                    {tl`解約完了メールが届かない場合でも、この画面に『解約予定日』と解約予約中の案内が表示されていれば手続きは完了しています。キャンセルボタンが一時的に見える場合でも、表示キャッシュの可能性があるためご安心ください。`}
                  </p>
                </div>
              )}
              {!isManagedElsewhere && (
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {isCancelScheduled ? (
                    /* 解約予約中 → 取り消しボタンを目立たせる */
                    <Button
                      className="w-full bg-green-600 font-bold text-white hover:bg-green-700 dark:bg-green-600 dark:text-white dark:hover:bg-green-700"
                      onClick={onResumeSubscription}
                      disabled={isSubmitting}
                    >
                      {tl`解約を取り消す（継続する）`}
                    </Button>
                  ) : (
                    /* 通常時 → 解約ボタン */
                    <Button
                      id="plan-cancel"
                      className="w-full scroll-mt-24 border-black text-black hover:bg-black/5 dark:border-white dark:bg-transparent dark:text-white dark:hover:bg-white/10"
                      onClick={() => {
                        trackGrowthEvent("retention_view", currentPass.type)
                        setCancelAnswer(emptyLeaveSurveyAnswer())
                        setIsRetentionOpen(true)
                      }}
                      disabled={isSubmitting}
                      variant="outline"
                    >
                      {tl`サブスクをキャンセルする`}
                    </Button>
                  )}
                  {/* 解約予約中のスタンダード・プレミアム → ライトに変えて続ける（プラン変更で解約の予約も取り消される。終わる 3 日前のメールからも案内） */}
                  {isCancelScheduled &&
                    (currentPass.type === "STANDARD" ||
                      currentPass.type === "PREMIUM") && (
                      <Button
                        className="w-full"
                        variant="outline"
                        onClick={() => {
                          trackGrowthEvent("resume_lite", currentPass.type)
                          openPlanChangeDialog("LITE", currentPass.type)
                        }}
                        disabled={isSubmitting}
                      >
                        {isBillText
                          ? tl`ライト（${liteLocalPrice}）で続ける`
                          : tl`ライト（480円）で続ける`}
                      </Button>
                    )}
                  {!isCancelScheduled && currentPass.type === "LITE" && (
                    <Button
                      className={planCtaClassName}
                      onClick={() =>
                        openPlanChangeDialog("STANDARD", currentPass.type)
                      }
                      disabled={isSubmitting}
                    >
                      {standardUpgradeOffer && !isManagedElsewhere
                        ? isBillText
                          ? tl`スタンダードに変更する（初月${standardFirstMonthLocalPrice}）`
                          : tl`スタンダードに変更する（初月¥${standardFirstMonthPrice}）`
                        : tl`スタンダードに変更する`}
                    </Button>
                  )}
                  {!isCancelScheduled && currentPass.type === "LITE" && (
                    <Button
                      className={planCtaClassName}
                      onClick={() =>
                        openPlanChangeDialog("PREMIUM", currentPass.type)
                      }
                      disabled={isSubmitting}
                    >
                      {tl`プレミアムに変更する`}
                    </Button>
                  )}
                  {!isCancelScheduled && currentPass.type === "STANDARD" && (
                    <Button
                      className={planCtaClassName}
                      onClick={() =>
                        openPlanChangeDialog("PREMIUM", currentPass.type)
                      }
                      disabled={isSubmitting}
                    >
                      {tl`プレミアムに変更する`}
                    </Button>
                  )}
                </div>
              )}
              {!isManagedElsewhere && (
                <div className="space-y-1">
                  <Button
                    className="w-full"
                    onClick={onOpenBillingPortal}
                    disabled={isSubmitting}
                    variant="secondary"
                  >
                    {tl`お支払いカードを変更する`}
                  </Button>
                  <p className="text-xs opacity-70">
                    {tl`カードの有効期限が切れるときや、別のカードに変えたいときはこちら（Stripe の画面に移動します）。次回の請求から新しいカードが使われます。`}
                  </p>
                </div>
              )}
            </div>
            <Card className="flex-1">
              <CardHeader>
                <CardTitle>{tl`${currentPassName}の特典`}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <Separator />
                <PassBenefitList passType={currentPass.type} />
                <Separator />
                <p className="font-bold text-sm opacity-60">
                  {tl`画像生成の特典`}
                </p>
                <PassImageGenerationBenefitList passType={currentPass.type} />
                <Separator />
                <p className="text-xs">
                  {tl`本プランは何らかの理由により内容を追加、又は廃止する場合があります。`}
                </p>
              </CardContent>
            </Card>
          </div>
          {!isManagedElsewhere &&
            (isCancelScheduled || currentPass.type !== "PREMIUM") && (
              <p className="mt-8 mb-1 font-bold">
                {isCancelScheduled
                  ? tl({
                      message: `プランを選び直す`,
                      context: "Choose a plan again",
                    })
                  : tl`上位のプランにすると、もっと生成できます`}
              </p>
            )}
          {!isManagedElsewhere &&
            (isCancelScheduled || currentPass.type !== "PREMIUM") && (
              <PlusAbout
                showUpgradePlansOnly={!isCancelScheduled}
                treatAsNoCurrentPass={isCancelScheduled}
              />
            )}
          {isPrepaidPass && currentPass && (
            <PrepaidPassPanel
              onlyPassType={
                currentPass.type === "TWO_DAYS" ? undefined : currentPass.type
              }
            />
          )}
        </>
      ) : unpaidInvoice ? (
        <Card className="border-amber-500">
          <CardHeader>
            <CardTitle>
              {tl`プランの更新のお支払いが完了していません`}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <p>
              {isBillText
                ? tl`${unpaidPassName}（${unpaidLocalPrice}）の更新のお支払いができなかったため、プランが一時停止しています。`
                : tl`${unpaidPassName}（${unpaidAmount}円）の更新のお支払いができなかったため、プランが一時停止しています。`}
            </p>
            <p>
              {tl`下のボタンからお支払いいただくと、すぐにプランが再開されます。カードの残高不足の場合は、別のカードを入力してお支払いいただけます。`}
            </p>
            <p className="text-xs opacity-70">
              {tl`新しくプランに申し込むと二重の契約になってしまうため、先にこちらからお支払いください。`}
            </p>
            <Button
              className="w-full font-bold"
              onClick={() => {
                window.location.href = unpaidInvoice.hostedInvoiceUrl
              }}
            >
              {tl`お支払いを完了する`}
            </Button>
            <Button
              className="w-full"
              onClick={onOpenBillingPortal}
              disabled={isSubmitting}
              variant="outline"
            >
              {tl`今後のお支払いカードを変更する`}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {pause && (
            <PauseBanner
              pause={pause}
              isSubmitting={isSubmitting}
              onUnpause={onUnpauseSubscription}
              isPausedNow={true}
            />
          )}
          <PlusAbout
            showUpgradePlansOnly={true}
            showFreePlan={true}
            showStickyCta={true}
            canResumeCheckout={
              resumeChecks.unpaid && resumeChecks.pause && pause === null
            }
          />
          <PrepaidPassPanel />
        </>
      )}
    </>
  )
}

const viewerCurrentPassQuery = graphql(
  `query ViewerCurrentPass {
    viewer {
      id
      currentPass {
        id
        type
        price
        periodEnd
        paymentProvider
      }
    }
  }`,
)

type CancelReason =
  | "not_using"
  | "coins"
  | "price"
  | "image_quality"
  | "bugs"
  | "slow"
  | "one_month"
  | "other_service"
  | "other"

const PASS_NAMES: Record<
  "LITE" | "STANDARD" | "PREMIUM" | "TWO_DAYS",
  MessageDescriptor
> = {
  LITE: msg({ message: `ライトプラン`, context: "Lite" }),
  STANDARD: msg({ message: `スタンダードプラン`, context: "Standard" }),
  PREMIUM: msg({ message: `プレミアムプラン`, context: "Premium" }),
  TWO_DAYS: msg`2日プラン`,
}

/**
 * 解約の理由に合わせた提案
 */
function RetentionSuggestion(props: {
  reason: CancelReason
  passType: string
  canPause: boolean
  isSubmitting: boolean
  onPause: () => void
  onDowngrade: () => void
  /** ライトの月額を請求される通貨で（日本語の表示で円の契約なら null で「480円」の文） */
  litePriceText: string | null
}) {
  const { t } = useLingui()
  const liteLocalPrice = props.litePriceText ?? ""
  const canDowngrade =
    props.passType === "STANDARD" || props.passType === "PREMIUM"

  // 使わない月がある・1か月だけのつもりだった・料金が気になる人には、解約の代わりに 1 か月休止を出す
  const pauseCard =
    props.canPause &&
    (props.reason === "not_using" ||
      props.reason === "one_month" ||
      props.reason === "price") ? (
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-3 text-sm">
        <p className="font-bold">{t`解約せずに、来月だけお休みしませんか？`}</p>
        <p className="mt-1 text-muted-foreground text-xs">
          {t`今の期間の終わりから1か月、請求もプランも止まります（その間は無料プランと同じです）。1か月後に自動で再開し、生成履歴や設定はそのまま残ります。休止はこの画面からいつでも取り消せます。`}
        </p>
        <Button
          size="sm"
          variant="outline"
          className="mt-2"
          disabled={props.isSubmitting}
          onClick={props.onPause}
        >
          {t`1か月休止する`}
        </Button>
      </div>
    ) : null

  // スタンダード・プレミアムの人には、やめる代わりにライトで残る道を出す（1,980 円で入って翌日に解約する人が多い）
  const downgradeCard = canDowngrade ? (
    <div className="rounded-lg border border-sky-500/40 bg-sky-500/5 p-3 text-sm">
      <p className="font-bold">
        {props.litePriceText !== null
          ? t`ライト（月額${liteLocalPrice}）に変えるのはいかがですか？`
          : t`ライト（月額480円）に変えるのはいかがですか？`}
      </p>
      <p className="mt-1 text-muted-foreground text-xs">
        {t`毎日500コイン（1日50枚）・1回4枚の生成・広告なしを、料金を抑えたまま続けられます。変更前に請求の内容を確認できます。`}
      </p>
      <Button size="sm" className="mt-2" onClick={props.onDowngrade}>
        {t`ライトに変更する`}
      </Button>
    </div>
  ) : null

  if (
    (props.reason === "price" ||
      props.reason === "not_using" ||
      props.reason === "other_service" ||
      props.reason === "other") &&
    canDowngrade
  ) {
    return (
      <div className="space-y-2">
        {pauseCard}
        {downgradeCard}
      </div>
    )
  }

  if (props.reason === "coins") {
    return (
      <div className="rounded-lg border border-sky-500/40 bg-sky-500/5 p-3 text-sm">
        <p className="font-bold">
          {t`コインは上のプランにすると毎日の量が増えます`}
        </p>
        <p className="mt-1 text-muted-foreground text-xs">
          {t`スタンダードは毎日1,000、プレミアムは毎日2,000コインです。続けると更新のたびに継続ボーナス（期限なし）も付きます。プランの変更はこのページの下からできます。`}
        </p>
      </div>
    )
  }

  if (
    props.reason === "image_quality" ||
    props.reason === "bugs" ||
    props.reason === "slow"
  ) {
    return (
      <div className="rounded-lg border border-sky-500/40 bg-sky-500/5 p-3 text-sm">
        <p className="font-bold">{t`よければ状況を教えてください`}</p>
        <p className="mt-1 text-muted-foreground text-xs">
          {t`失敗した生成はコインを使わずにやり直せます。直らないときは、Discord でご相談ください。`}
        </p>
        <Link
          to="/support/chat"
          className="mt-2 inline-block text-sky-600 text-xs underline dark:text-sky-300"
        >
          {t`お問い合わせを開く`}
        </Link>
      </div>
    )
  }

  if (props.reason === "one_month") {
    return (
      <div className="space-y-2">
        {pauseCard}
        {downgradeCard}
        <div className="rounded-lg bg-muted p-3 text-muted-foreground text-xs">
          {t`解約しても期間の終わりまでは使えます。終わる少し前にメールでお知らせするので、続けたくなったらそこから取り消せます。`}
        </div>
      </div>
    )
  }

  return pauseCard
}

/**
 * 1 か月休止の予約中・休止中の案内
 */
function PauseBanner(props: {
  pause: NonNullable<SubscriptionPause>
  isSubmitting: boolean
  isPausedNow?: boolean
  onUnpause: () => void
}) {
  const { t: tl } = useLingui()
  const locale = useLocale()
  const pausedFrom = toTrialDateText(props.pause.pausedFrom, locale)
  const nextBilling = toTrialDateText(props.pause.nextBillingAt, locale)
  return (
    <div className="mb-4 rounded-lg border border-emerald-400 bg-emerald-50 px-4 py-3 dark:border-emerald-700 dark:bg-emerald-950/40">
      <p className="font-bold text-emerald-800 text-sm dark:text-emerald-300">
        {props.isPausedNow ? tl`プランを休止中です` : tl`1か月休止の予約中`}
      </p>
      <p className="mt-0.5 text-emerald-700 text-sm dark:text-emerald-400">
        {props.isPausedNow
          ? tl`${nextBilling} に自動で再開し、そのときに請求します。すぐに戻りたいときは下からプランを選んでください（休止中の契約は自動で止まり、二重には請求されません）。`
          : tl`${pausedFrom} から1か月お休みし、${nextBilling} に自動で再開します。それまではこれまでどおり使えます。`}
      </p>
      {!props.isPausedNow && (
        <Button
          size="sm"
          variant="outline"
          className="mt-2"
          disabled={props.isSubmitting}
          onClick={props.onUnpause}
        >
          {tl`休止を取り消す（このまま続ける）`}
        </Button>
      )}
    </div>
  )
}
