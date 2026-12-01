import { useLingui } from "@lingui/react/macro"
import { useMutation } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { useState } from "react"
import { toast } from "sonner"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { createTrialCheckout } from "~/lib/trial-api"
import {
  hasViewerRequestSession,
  postAsViewer,
} from "~/lib/viewer-request-headers"
import type { BillingInterval } from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import {
  getCheckoutLocale,
  rememberCheckoutLocale,
} from "~/utils/checkout-locale"
import {
  type CheckoutResume,
  rememberCheckoutResume,
} from "~/utils/generation-perk"
import { trackFunnelEvent } from "~/utils/track-funnel-event"
import { trackGrowthEvent } from "~/utils/track-growth-event"

export type CheckoutPassType = "LITE" | "STANDARD" | "PREMIUM"

type CheckoutOptions = {
  /** 止められた操作から決済へ進んだとき: 決済後にその画面へ戻す（/plus/success が読む） */
  resume?: Omit<CheckoutResume, "at"> | null
}

/**
 * プランの決済画面（Stripe）へ移る
 * 月払いは GraphQL の createPassCheckoutSession（初月半額の判定は aipictors-api）、年払いと英語のページからの月払いは /api/stripe/subscription-checkout
 * /plus を経由せず、生成画面のダイアログなどからそのまま決済に進めるようにするため
 */
export function usePassCheckout() {
  const { t: tl, i18n } = useLingui()

  const [mutation] = useMutation(createPassCheckoutSessionMutation)

  const [loadingKey, setLoadingKey] = useState<string | null>(null)

  // ログインが切れているときは英語の "Login required" が出ていた
  const toastLoginRequired = () => {
    trackGrowthEvent("checkout_login_required", "checkout")
    toast(tl`ログインが必要です。ログインしてから、もう一度お試しください。`)
  }

  const startCheckout = async (
    passType: CheckoutPassType,
    interval: BillingInterval = "month",
    options: CheckoutOptions = {},
  ) => {
    if (!hasViewerRequestSession()) {
      toastLoginRequired()
      return
    }
    setLoadingKey(`${passType}:${interval}`)
    try {
      // GraphQL には表示言語を渡せないので、英語のページからの月払いは年払いと同じ口で作る（Stripe の決済画面を英語で出すため）
      const locale = getCheckoutLocale()
      const url =
        interval === "year" || locale === "en"
          ? await createCheckout(passType, interval, locale)
          : (await mutation({ variables: { input: { passType } } })).data
              ?.createPassCheckoutSession
      if (typeof url !== "string" || url.length === 0) {
        toast(
          tl`決済画面を開けませんでした。時間をおいてもう一度お試しください。`,
        )
        return
      }
      trackFunnelEvent("begin_checkout", { item: passType, interval })
      rememberCheckoutLocale()
      rememberCheckoutResume(options.resume ?? null)
      window.location.assign(url)
    } catch (error) {
      // 日本語ではエラーの文を出す
      toast(
        i18n.locale === DEFAULT_LOCALE && error instanceof Error
          ? error.message
          : tl`エラーが発生しました。`,
      )
    } finally {
      setLoadingKey(null)
    }
  }

  /**
   * ライトの 7 日間無料お試しの決済画面へ移る（対象かどうかは最後にサーバーが決める。
   * 対象外だった場合は、初月半額の通常の決済へ進む）
   */
  const startTrialCheckout = async (options: CheckoutOptions = {}) => {
    if (!hasViewerRequestSession()) {
      toastLoginRequired()
      return
    }
    setLoadingKey("LITE:month")
    try {
      const result = await createTrialCheckout()
      if (result.kind === "ineligible") {
        toast(tl`無料お試しの対象外のため、初月半額の決済画面へ進みます。`)
        trackGrowthEvent("trial_ineligible", "checkout")
        await startCheckout("LITE", "month", options)
        return
      }
      if (result.kind === "error") {
        toast(
          tl`決済画面を開けませんでした。時間をおいてもう一度お試しください。`,
        )
        return
      }
      trackFunnelEvent("begin_checkout", {
        item: "LITE_trial",
        interval: "month",
      })
      rememberCheckoutLocale()
      rememberCheckoutResume(options.resume ?? null)
      window.location.assign(result.url)
    } catch (_error) {
      toast(
        tl`決済画面を開けませんでした。時間をおいてもう一度お試しください。`,
      )
    } finally {
      setLoadingKey(null)
    }
  }

  return {
    startCheckout,
    startTrialCheckout,
    isLoading: loadingKey !== null,
    isLoadingFor: (
      passType: CheckoutPassType,
      interval: BillingInterval = "month",
    ) => loadingKey === `${passType}:${interval}`,
  }
}

const createCheckout = async (
  passType: CheckoutPassType,
  interval: BillingInterval,
  locale: "ja" | "en",
) => {
  const response = await postAsViewer("/api/stripe/subscription-checkout", {
    passType,
    interval,
    locale,
  })
  const json = (await response.json().catch(() => null)) as {
    error: string | null
    data: { url: string } | null
  } | null
  if (!response.ok || !json?.data?.url) {
    throw new Error(json?.error ?? "決済画面を開けませんでした。")
  }
  return json.data.url
}

const createPassCheckoutSessionMutation = graphql(
  `mutation CreatePassCheckoutSessionForHook($input: CreatePassCheckoutSessionInput!) {
    createPassCheckoutSession(input: $input)
  }`,
)
