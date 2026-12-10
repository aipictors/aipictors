import { useQuery } from "@apollo/client/index"
import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { useNavigate, useSearchParams } from "@remix-run/react"
import {
  CheckIcon,
  ChevronRight,
  ImageIcon,
  InfoIcon,
  LayoutGrid,
  Loader2,
  Maximize2,
  Repeat,
} from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { InviteLinkRow } from "~/components/invite-link-row"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import {
  useApproxPriceText,
  useLocalPrice,
} from "~/hooks/use-approx-price-text"
import { clearTrialStatusCache } from "~/hooks/use-lite-offer"
import { useLocale } from "~/hooks/use-locale"
import { viewerPlusStatusQuery } from "~/hooks/use-plus-status"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE, getLocaleConfig } from "~/lib/i18n/locales"
import { fetchTrialStatus } from "~/lib/trial-api"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import { takeEnglishReturnPath } from "~/utils/checkout-locale"
import {
  type CheckoutResume,
  type GenerationPerk,
  takeCheckoutResume,
  toGenerationPerkPath,
  toPlanPerks,
} from "~/utils/generation-perk"
import { toDateText } from "~/utils/to-date-text"
import { toTrialDateText } from "~/utils/to-trial-date-text"
import {
  trackGrowthEvent,
  trackGrowthEventOnce,
} from "~/utils/track-growth-event"

/**
 * サブスクの決済を完了した場合のページ
 * 自動更新なしのパス（?prepaid=1&session_id=）のときは、ここで反映を確かめる（webhook でも反映される）
 */
export default function PlusSuccess() {
  const [searchParams] = useSearchParams()

  const { t: tl, i18n } = useLingui()
  const toApproxText = useApproxPriceText()
  // 現地通貨だけで見せる国では円を出さない
  const lp = useLocalPrice()
  const trialMonthlyPrice = lp.price(480)
  const isDefaultLocale = i18n.locale === DEFAULT_LOCALE
  const locale = useLocale()
  const { intlLocale } = getLocaleConfig(locale)

  const navigate = useNavigate()

  // 英語のページから決済へ進んだ人は、英語のページに戻す（Stripe から戻る URL は日本語のページに決まっている）
  useEffect(() => {
    const path = takeEnglishReturnPath()
    if (path !== null) navigate(path, { replace: true })
  }, [])

  // 止められた操作（画像から生成など）から決済へ進んだ人は、その操作を選んだ状態の生成画面へ戻す
  const [resume, setResume] = useState<CheckoutResume | null>(null)
  useEffect(() => {
    const value = takeCheckoutResume()
    if (value === null) return
    setResume(value)
    trackGrowthEvent("success_resume_view", value.perk)
  }, [])

  const resumeButton =
    resume === null ? null : (
      <Button asChild className="h-11 w-full rounded-xl">
        <Link
          to={toGenerationPerkPath(resume.perk, "resume", resume.path)}
          onClick={() => trackGrowthEvent("success_resume_click", resume.perk)}
        >
          {i18n._(RESUME_LABELS[resume.perk])}
        </Link>
      </Button>
    )

  const authContext = useContext(AuthContext)

  const sessionId = searchParams.get("session_id")

  const isPrepaid = searchParams.get("prepaid") === "1" && sessionId !== null

  const [prepaidState, setPrepaidState] = useState<
    | { kind: "loading" }
    | { kind: "done"; periodEnd: number | null }
    | { kind: "pending" }
    | { kind: "unpaid" }
  >({ kind: "loading" })

  useEffect(() => {
    if (!isPrepaid || authContext.isLoading || authContext.isNotLoggedIn) return
    let isCancelled = false
    const confirm = async (attempt: number) => {
      try {
        const headers = await getViewerRequestHeaders({
          includeJsonContentType: true,
        })
        const response = await fetch("/api/stripe/prepaid-pass-confirm", {
          method: "POST",
          headers,
          body: JSON.stringify({ sessionId }),
        })
        const json = (await response.json().catch(() => null)) as {
          data: {
            reflected: boolean
            periodEnd?: number
            paymentStatus?: string | null
          } | null
        } | null
        if (isCancelled) return
        if (json?.data?.reflected) {
          setPrepaidState({
            kind: "done",
            periodEnd: json.data.periodEnd ?? null,
          })
          return
        }
        // コンビニ払いなど後から支払う方法では、まだ払われていない。お支払いの確認後に webhook で反映する
        if (json?.data?.paymentStatus === "unpaid") {
          setPrepaidState({ kind: "unpaid" })
          return
        }
      } catch {
        // 下で再試行する
      }
      if (attempt < 5) {
        setTimeout(() => confirm(attempt + 1), 2000)
      } else if (!isCancelled) {
        setPrepaidState({ kind: "pending" })
      }
    }
    confirm(0)
    return () => {
      isCancelled = true
    }
  }, [isPrepaid, authContext.isLoading, authContext.isNotLoggedIn])

  // 無料お試し（?trial=1）: お試しが始まったか、カードの重複などで取り消されたかを確かめる
  const isTrial = searchParams.get("trial") === "1"

  const [trialState, setTrialState] = useState<
    | { kind: "loading" }
    | { kind: "trialing"; trialEnd: number }
    | { kind: "duplicate_card" }
    | { kind: "repeat" }
    | { kind: "pending" }
  >({ kind: "loading" })

  useEffect(() => {
    if (!isTrial || authContext.isLoading || authContext.isNotLoggedIn) return
    let isCancelled = false
    // 始めた直後より前のお試しの記録（以前のもの）は、今回の結果として扱わない
    const startedAfter = Date.now() / 1000 - 30 * 60
    const confirm = async (attempt: number) => {
      clearTrialStatusCache()
      const status = await fetchTrialStatus()
      if (isCancelled) return
      const latest = status?.latestTrial ?? null
      if (latest !== null && latest.createdAt >= startedAfter) {
        if (latest.status === "trialing") {
          setTrialState({ kind: "trialing", trialEnd: latest.trialEnd })
          trackGrowthEventOnce("trial_started", "success")
          return
        }
        if (latest.status === "rejected_duplicate_card") {
          setTrialState({ kind: "duplicate_card" })
          trackGrowthEventOnce("trial_rejected", "duplicate_card")
          return
        }
        if (latest.status === "rejected_repeat") {
          setTrialState({ kind: "repeat" })
          trackGrowthEventOnce("trial_rejected", "repeat")
          return
        }
      }
      // 反映（Stripe からの通知）はふつう数秒で届く
      if (attempt < 5) {
        setTimeout(() => confirm(attempt + 1), 2000)
      } else {
        setTrialState({ kind: "pending" })
      }
    }
    confirm(0)
    return () => {
      isCancelled = true
    }
  }, [isTrial, authContext.isLoading, authContext.isNotLoggedIn])

  if (isTrial) {
    const isRejected =
      trialState.kind === "duplicate_card" || trialState.kind === "repeat"
    const date =
      trialState.kind === "trialing"
        ? toTrialDateText(trialState.trialEnd, locale)
        : ""
    const usd = isDefaultLocale ? "" : toApproxText(480, i18n.locale)
    return (
      <div className="mx-auto w-full max-w-md space-y-6 px-6 pt-12 text-center">
        <div className="flex w-full justify-center">
          {trialState.kind === "loading" ? (
            <Loader2 className="size-10 animate-spin text-violet-500" />
          ) : isRejected || trialState.kind === "pending" ? (
            <span className="flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <InfoIcon className="size-8" />
            </span>
          ) : (
            <span className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-sky-500 text-white shadow-lg shadow-violet-500/25">
              <CheckIcon className="size-8" />
            </span>
          )}
        </div>
        {trialState.kind === "loading" && (
          <p className="text-sm">{tl`お試しの開始を確認しています…`}</p>
        )}
        {trialState.kind === "trialing" && (
          <div className="space-y-4">
            <p className="text-balance font-bold text-xl">
              {tl`7日間の無料お試しを開始しました`}
            </p>
            <dl className="grid gap-2 text-left text-sm sm:grid-cols-2">
              <div className="rounded-xl border bg-card px-3 py-2">
                <dt className="text-muted-foreground text-xs">
                  {tl`無料の期間`}
                </dt>
                <dd className="font-bold">{tl`${date} まで`}</dd>
              </div>
              <div className="rounded-xl border bg-card px-3 py-2">
                <dt className="text-muted-foreground text-xs">
                  {tl`その後の料金`}
                </dt>
                <dd className="font-bold">
                  {lp.isLocalOnly
                    ? tl`${date} から ${trialMonthlyPrice}/月`
                    : tl`${date} から ¥480/月（税込）${usd}`}
                </dd>
              </div>
            </dl>
            <p className="text-left text-sm leading-relaxed">
              {tl`お試し中に解約すれば料金はかかりません（解約しても、お試しの終わりまで使えます）。解約はプランのページからいつでもできます。`}
            </p>
          </div>
        )}
        {trialState.kind === "duplicate_card" && (
          <div className="space-y-3">
            <p className="text-balance font-bold text-xl">
              {tl`無料お試しを開始できませんでした`}
            </p>
            <p className="text-left text-sm leading-relaxed">
              {tl`このカードは別のアカウントの無料お試しで使われているため、今回の申込みは取り消しました。料金は請求されていません。別のカードでもう一度お試しいただくか、初月半額でプランを始められます。`}
            </p>
          </div>
        )}
        {trialState.kind === "repeat" && (
          <div className="space-y-3">
            <p className="text-balance font-bold text-xl">
              {tl`無料お試しは1回だけご利用いただけます`}
            </p>
            <p className="text-left text-sm leading-relaxed">
              {tl`すでにお試しをご利用のため、今回の申込みは取り消しました。料金は請求されていません。`}
            </p>
          </div>
        )}
        {trialState.kind === "pending" && (
          <div className="space-y-3">
            <p className="text-balance font-bold text-xl">
              {tl`反映まで少しお待ちください`}
            </p>
            <p className="text-left text-sm leading-relaxed">
              {tl`お申込みは受け付けました。お試しの反映に少し時間がかかっています。数分たってからプランのページをご確認ください。反映されないときは、お問い合わせからご連絡ください。`}
            </p>
          </div>
        )}
        {trialState.kind !== "loading" && (
          <div className="flex flex-col items-center gap-2">
            {isRejected ? (
              <Button asChild className="h-11 w-full rounded-xl">
                <Link to="/plus#plans" replace>
                  {tl`プランのページに戻る`}
                </Link>
              </Button>
            ) : (
              <>
                {resumeButton ?? (
                  <Button asChild className="h-11 w-full rounded-xl">
                    <Link to="/generation">{tl`さっそく生成する`}</Link>
                  </Button>
                )}
                <Button
                  asChild
                  variant="ghost"
                  className="h-11 w-full rounded-xl"
                >
                  <Link to="/plus" replace>
                    {tl`プランの管理（解約はこちら）`}
                  </Link>
                </Button>
              </>
            )}
          </div>
        )}
        {trialState.kind === "trialing" && (
          <PlanPerkLaunchers
            fallbackPassType="LITE"
            excludedPerk={resume?.perk ?? null}
          />
        )}
        {trialState.kind === "trialing" && <InviteLinkRow source="success" />}
      </div>
    )
  }

  const passEndDate =
    prepaidState.kind === "done" && prepaidState.periodEnd
      ? isDefaultLocale
        ? toDateText(prepaidState.periodEnd)
        : new Date(prepaidState.periodEnd * 1000).toLocaleDateString(
            intlLocale,
            {
              year: "numeric",
              month: "long",
              day: "numeric",
              timeZone: "Asia/Tokyo",
            },
          )
      : ""

  return (
    <>
      <div className="mx-auto w-full max-w-sm space-y-16 px-6 pt-16">
        <div className="space-y-4">
          <div className="flex w-full justify-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-sky-500 text-white shadow-lg shadow-violet-500/25">
              <CheckIcon className="size-8" />
            </span>
          </div>
          <div className="space-y-2">
            <p className="text-balance text-center font-bold text-xl">
              {isPrepaid && prepaidState.kind === "unpaid"
                ? tl`お支払いをお待ちしています`
                : tl`決済に成功しました`}
            </p>
            {isPrepaid ? (
              prepaidState.kind === "loading" ? (
                <p className="flex items-center justify-center gap-2 text-sm">
                  <Loader2 className="size-4 animate-spin" />
                  {tl`プランを反映しています...`}
                </p>
              ) : prepaidState.kind === "unpaid" ? (
                <p className="text-sm">
                  {tl`お支払い番号は決済画面とメールでお知らせしています。期限までにコンビニでお支払いください。お支払いが確認されると、プランが使えるようになります。`}
                </p>
              ) : prepaidState.kind === "done" ? (
                <p>
                  {prepaidState.periodEnd
                    ? tl`ご購入ありがとうございます。${passEndDate} までプランをご利用いただけます（自動更新はありません）。`
                    : tl`ご購入ありがとうございます。プランをご利用いただけます（自動更新はありません）。`}
                </p>
              ) : (
                <p className="text-sm">
                  {tl`お支払いは完了しています。プランの反映に少し時間がかかっています。数分たっても反映されないときは、お問い合わせからご連絡ください。`}
                </p>
              )
            ) : (
              <p>
                {tl`Aipictors+ へのご登録ありがとうございます。プランはもう使えます。`}
              </p>
            )}
          </div>
          {!(isPrepaid && prepaidState.kind === "unpaid") && (
            <PlanPerkLaunchers excludedPerk={resume?.perk ?? null} />
          )}
          <div className="flex flex-col items-center gap-2">
            {resumeButton ?? (
              <Button asChild className="h-11 w-full rounded-xl">
                <Link
                  to="/generation"
                  onClick={() =>
                    trackGrowthEvent("success_click", "generation")
                  }
                >
                  {tl`さっそく生成する`}
                </Link>
              </Button>
            )}
            <Button asChild variant="ghost" className="h-11 w-full rounded-xl">
              <Link to="/plus" replace>
                {tl`プランのページに戻る`}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}

/**
 * 決済の前に止められた操作へ戻るボタンの文言
 */
const RESUME_LABELS: Record<GenerationPerk, MessageDescriptor> = {
  i2i: msg`画像から生成を続ける`,
  count4: msg`4枚まとめて生成する`,
  size: msg`大きいサイズで生成する`,
  repeat: msg`続けて生成する`,
  model: msg`選んでいたモデルで生成する`,
}

const PERK_ICONS = {
  count4: LayoutGrid,
  i2i: ImageIcon,
  size: Maximize2,
  repeat: Repeat,
  model: LayoutGrid,
} satisfies Record<GenerationPerk, unknown>

const PERK_TEXTS: Record<
  GenerationPerk,
  { title: MessageDescriptor; text: MessageDescriptor }
> = {
  count4: {
    title: msg`4枚まとめて生成`,
    text: msg`同じ1回で4枚まとめて作れます。気に入った1枚を選ぶだけ。`,
  },
  i2i: {
    title: msg`画像から生成`,
    text: msg`手持ちの画像をもとに生成できます。`,
  },
  size: {
    title: msg`大きいサイズで生成`,
    text: msg`2048×2048 より大きいサイズで作れます。`,
  },
  repeat: {
    title: msg`続けて生成（予約生成）`,
    text: msg`同じ設定で何回も。生成中に次の生成も始められます。`,
  },
  model: {
    title: msg`選んでいたモデルで生成する`,
    text: msg`選んでいたモデルのまま生成できます。`,
  },
}

/**
 * 入った直後に、プランで使えるようになった機能を 1 タップで試せるようにする（押すとその機能を選んだ状態の生成画面へ）
 * 決済のあとは「ありがとうございます」だけで、何が変わったかを伝えていなかった。
 * 1 か月で解約する人の多くは、入った直後にほとんど生成していない
 */
function PlanPerkLaunchers(props: {
  /** プランの反映（Stripe からの通知）が届く前に出す機能（お試しはライト） */
  fallbackPassType?: string
  /** 上の「続ける」ボタンと同じ機能は並べない */
  excludedPerk: GenerationPerk | null
}) {
  const { t, i18n } = useLingui()
  const authContext = useContext(AuthContext)

  // 反映は数秒かかることがあるので、届くまで少しのあいだ取り直す
  const { data, startPolling, stopPolling } = useQuery(viewerPlusStatusQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
    fetchPolicy: "network-only",
  })
  const passType =
    data?.viewer?.currentPass?.type ?? props.fallbackPassType ?? "LITE"
  const isReflected = Boolean(data?.viewer?.currentPass)

  useEffect(() => {
    if (isReflected) {
      stopPolling()
      return
    }
    startPolling(3000)
    const timer = setTimeout(stopPolling, 15000)
    return () => {
      clearTimeout(timer)
      stopPolling()
    }
  }, [isReflected])

  const perks = toPlanPerks(passType).filter(
    (perk) => perk !== props.excludedPerk,
  )

  useEffect(() => {
    trackGrowthEventOnce("success_view", "first_steps")
    trackGrowthEventOnce("success_perk_view", passType)
  }, [passType])

  return (
    <div className="space-y-2 text-left">
      <p className="font-bold text-sm">{t`プランで使えるようになったこと`}</p>
      <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
        {perks.map((perk) => {
          const Icon = PERK_ICONS[perk]
          return (
            <li key={perk}>
              <Link
                to={toGenerationPerkPath(perk, "success")}
                onClick={() =>
                  trackGrowthEvent("success_perk_click", `${perk}:${passType}`)
                }
                className="flex min-h-14 items-center gap-3 px-4 py-3 text-sm transition-colors hover:bg-muted"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-600/10 text-violet-600 dark:text-violet-300">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">
                    {i18n._(PERK_TEXTS[perk].title)}
                  </span>
                  <span className="block text-muted-foreground text-xs">
                    {i18n._(PERK_TEXTS[perk].text)}
                  </span>
                </span>
                <span className="shrink-0 font-bold text-violet-600 text-xs dark:text-violet-300">
                  {t`試す`}
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          )
        })}
      </ul>
      <p className="text-muted-foreground text-xs">
        {t`コインは毎日0時に届きます`}{" "}
        {t`その日のうちに使わなかった分は翌日に持ち越せません。毎日少しずつ作るのがお得です。`}
      </p>
    </div>
  )
}
