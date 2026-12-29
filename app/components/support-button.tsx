/**
 * 推しボタン — ユーザーを支援する際に使用（プロフィールと、作品ページの作者の欄の「作者を推す」）。
 * 推しはユーザーへの推しだけ（作品への推しは終了）なので、作品は付けずにユーザーへ送る
 * - 指定コイン数に対する消費内訳と獲得ptのプレビュー表示
 * - ポイント不足時にコイン購入決済ができる
 */
import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { CircleHelp, HeartHandshake, Loader2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { CoinAmountStepper } from "~/components/coin-amount-stepper"
import {
  FreeSupportCoinIcon,
  PremiumSupportCoinIcon,
} from "~/components/support-coin-icons"
import { SupportSuccessDialog } from "~/components/support-success-dialog"
import {
  SupportRewardJoinedBadge,
  SupportRewardNote,
  SupportTierChip,
  supportAmountButtonClassName,
  useSupportUserOnlyErrorText,
} from "~/components/support-super-chat"
import { Button } from "~/components/ui/button"
import { Checkbox } from "~/components/ui/checkbox"
import { Textarea } from "~/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { useHideCoinSupport } from "~/hooks/use-hide-coin-support"
import { cn } from "~/lib/utils"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import { LazyPurchasePremiumCoinsDialog as PurchasePremiumCoinsDialog } from "~/routes/($lang).settings.points/components/lazy-purchase-premium-coins-dialog"
import {
  type CoinSummarySupportTarget,
  fetchCoinSummaryShared,
  notifyCoinsChanged,
} from "~/utils/fetch-coin-summary-shared"
import {
  SUPPORT_COIN_OPTIONS,
  type SupportCoinType,
  toInitialSupportCoinAmount,
} from "~/utils/support-coin-options"
import { getSupportTier } from "~/utils/support-tier"
import {
  SUPPORT_MESSAGE_MAX_LENGTH,
  countSupportMessageLength,
  isSupportMessageErrorCode,
  normalizeSupportMessage,
} from "~/utils/support-message"
import { isSupportUserOnlyError } from "~/utils/support-user-only"

type Props = {
  targetUserId: string
  targetUserName?: string
  targetUserIconUrl?: string | null
  /** 分かっている残高。渡さないときはボタンに触れたときに取りに行く（ページを開くたびに取らない） */
  freeCoinBalance?: number
  premiumCoinBalance?: number
  onSuccess?: () => void
  triggerClassName?: string
  /** profile: マイページ用。目立つボタン 1 つにして、説明はダイアログの中に置く */
  variant?: "default" | "profile"
  /** 「クリエイターの報酬につながります」の一言。R18 の作品のページでは false */
  showRewardNote?: boolean
  /** ボタンの文字。作品ページの作者の欄では「作者を推す」（渡さないときは「推す」） */
  triggerLabel?: string
}

type CoinBreakdown = {
  totalCoinsUsed: number
  freeCoinsUsed: number
  premiumCoinsUsed: number
  totalPt: number
}

const calculateCustomCoinBreakdown = (
  freeCoinAmount: number,
  premiumCoinAmount: number,
  freeCoinBalance: number,
  premiumCoinBalance: number,
): CoinBreakdown | null => {
  if (!Number.isInteger(freeCoinAmount) || freeCoinAmount < 0) return null
  if (!Number.isInteger(premiumCoinAmount) || premiumCoinAmount < 0) return null

  const totalCoinsUsed = freeCoinAmount + premiumCoinAmount
  if (totalCoinsUsed <= 0) return null

  if (
    freeCoinAmount > freeCoinBalance ||
    premiumCoinAmount > premiumCoinBalance
  ) {
    return null
  }

  return {
    totalCoinsUsed,
    freeCoinsUsed: freeCoinAmount,
    premiumCoinsUsed: premiumCoinAmount,
    totalPt: freeCoinAmount + premiumCoinAmount * 10,
  }
}

/** 残高の読み直しの待ち時間（1 回目はすぐ） */
const BALANCE_RETRY_DELAYS_MS = [0, 800, 2000]

export function SupportButton(props: Props) {
  // 推しを表示しない設定の人には推すボタンを出さない
  const isHideCoinSupport = useHideCoinSupport()
  if (isHideCoinSupport) return null
  return <SupportButtonContent {...props} />
}

function SupportButtonContent({
  targetUserId,
  targetUserName,
  targetUserIconUrl,
  freeCoinBalance,
  premiumCoinBalance,
  onSuccess,
  triggerClassName,
  variant = "default",
  showRewardNote = true,
  triggerLabel,
}: Props) {
  const { t, i18n } = useLingui()
  const supportUserOnlyErrorText = useSupportUserOnlyErrorText()
  const supportMessageErrorText = (code: string) => {
    if (code === "SUPPORT_MESSAGE_TOO_LONG") {
      return t`メッセージは200文字までです`
    }
    if (code === "SUPPORT_MESSAGE_REJECTED") {
      return t`メッセージに送れない言葉（リンク・宣伝・強い言葉・連絡先など）が含まれています`
    }
    return t`このユーザーにはメッセージを送れません`
  }
  const [isOpen, setIsOpen] = useState(false)
  const [isInfoOpen, setIsInfoOpen] = useState(false)
  const [coinType, setCoinType] = useState<SupportCoinType>("FREE")
  const [coinAmount, setCoinAmount] = useState<string>("10")
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [supportMessage, setSupportMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [showCoinPurchase, setShowCoinPurchase] = useState(false)
  const [isSuccessOpen, setIsSuccessOpen] = useState(false)
  const [successThankYouMessage, setSuccessThankYouMessage] = useState("")
  const [successTotalPt, setSuccessTotalPt] = useState<number | null>(null)
  const [successCoins, setSuccessCoins] = useState({ free: 0, premium: 0 })
  const isSubmittingRef = useRef(false)
  const [currentFreeCoinBalance, setCurrentFreeCoinBalance] = useState(
    freeCoinBalance ?? 0,
  )
  const [currentPremiumCoinBalance, setCurrentPremiumCoinBalance] = useState(
    premiumCoinBalance ?? 0,
  )
  const [isBalanceLoaded, setIsBalanceLoaded] = useState(
    freeCoinBalance !== undefined,
  )
  // 推す相手の受け取りの状態（残高と同じ応答で受け取る。分かるまではプレミアムも選べる・報酬の一言は出さない）
  const [supportTarget, setSupportTarget] =
    useState<CoinSummarySupportTarget | null>(null)
  // 作者が「推しを受け付けない」設定のとき（古い API では supportAccepted が無いので受け付ける扱い）
  const isSupportRejected = supportTarget?.supportAccepted === false
  const isPremiumAccepted = supportTarget?.premiumAccepted !== false
  const canSelectPremium = isPremiumAccepted
  const isFreeReceiveAccepted = supportTarget?.freeReceiveAccepted !== false
  // 報酬の印と一言は、作者が報酬に参加していてプレミアムコインを受け取るときだけ（R18 の作品のページでは出さない）
  const isRewardTarget =
    showRewardNote && supportTarget?.rewardJoined === true && canSelectPremium

  // 推す相手の名前・お礼の文は、ダイアログを開いてから読む（作品ページを開くたびに問い合わせない）
  const { data: targetUserData } = useQuery(targetSupportUserQuery, {
    skip: !isOpen && !isSuccessOpen,
    variables: {
      userId: targetUserId,
      locale: i18n.locale,
    },
  })

  const resolvedTargetUser = targetUserData?.user
  const resolvedTargetUserName = resolvedTargetUser?.name ?? targetUserName
  const resolvedTargetUserIconUrl =
    resolvedTargetUser?.iconUrl ?? targetUserIconUrl
  // 日本語以外の画面では、相手が付けた訳（なければ英語の訳 → 日本語の文）を出す。どれも無ければ既定の文を訳して出す
  const resolvedThankYouMessage =
    resolvedTargetUser?.supportThankYouMessageForLocale ??
    t`応援してくれてありがとう！みんなのためにこれからも頑張るね！`

  useEffect(() => {
    if (freeCoinBalance === undefined) return
    setCurrentFreeCoinBalance(freeCoinBalance)
  }, [freeCoinBalance])

  useEffect(() => {
    if (premiumCoinBalance === undefined) return
    setCurrentPremiumCoinBalance(premiumCoinBalance)
  }, [premiumCoinBalance])

  // 残高を読めなかった（通信が一時的に切れたなど）。押せないままにせず、読み直すボタンを出す
  const [isBalanceLoadFailed, setIsBalanceLoadFailed] = useState(false)

  /** 残高を 1 回読む。読めたら true、一時的な失敗（通信の切断・5xx）なら null、それ以外の失敗は false */
  const loadBalanceOnce = async (): Promise<boolean | null> => {
    try {
      const headers = await getViewerRequestHeaders({
        includeJsonContentType: true,
      })
      // ボタンに触れたときの先読みと押したときの読み直しが重なったら 1 回にまとめる
      const res = await fetchCoinSummaryShared(headers, targetUserId)
      if (res.status >= 500 || res.status === 429) return null

      const json = (await res.json()) as {
        error?: string
        data?: {
          freeBalance?: number
          premiumBalance?: number
          supportTarget?: CoinSummarySupportTarget
        }
      }

      if (!res.ok || json.error || !json.data) {
        return false
      }

      setCurrentFreeCoinBalance(json.data.freeBalance ?? 0)
      setCurrentPremiumCoinBalance(json.data.premiumBalance ?? 0)
      setSupportTarget(json.data.supportTarget ?? null)
      setIsBalanceLoaded(true)
      setIsBalanceLoadFailed(false)
      return true
    } catch {
      return null
    }
  }

  /**
   * 残高を読む。一時的な失敗は少し待って 2 回まで読み直す
   * （通信が一瞬切れただけで残高が「…」のまま推せなくなっていた。Discord #不具合 1585322606603804735）
   */
  const reloadBalance = async () => {
    for (const delay of BALANCE_RETRY_DELAYS_MS) {
      if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay))
      const result = await loadBalanceOnce()
      if (result === true) return
      if (result === false) break
    }
    setIsBalanceLoadFailed(true)
  }

  /** 残高をまだ知らないときは、ボタンに触れた時点（押す少し前）に取りに行く */
  const hasPrefetchedBalanceRef = useRef(isBalanceLoaded)
  const prefetchBalance = () => {
    if (hasPrefetchedBalanceRef.current) return
    hasPrefetchedBalanceRef.current = true
    void reloadBalance()
  }
  const prefetchHandlers = {
    onPointerEnter: prefetchBalance,
    onPointerDown: prefetchBalance,
    onFocus: prefetchBalance,
  }

  const coinBalance =
    coinType === "FREE" ? currentFreeCoinBalance : currentPremiumCoinBalance
  const amount = Number(coinAmount) || 0

  const breakdown = calculateCustomCoinBreakdown(
    coinType === "FREE" ? amount : 0,
    coinType === "PREMIUM" ? amount : 0,
    currentFreeCoinBalance,
    currentPremiumCoinBalance,
  )
  const canSupport = breakdown !== null

  const selectCoinType = (nextType: SupportCoinType) => {
    setCoinType(nextType)
    const balance =
      nextType === "FREE" ? currentFreeCoinBalance : currentPremiumCoinBalance
    const initial = toInitialSupportCoinAmount(nextType, balance)
    setCoinAmount(initial === 0 ? "" : String(initial))
  }

  // 開いたときに、持っているコインで初期値を決める（残高が届いたら合わせ直す）
  const hasTouchedAmountRef = useRef(false)
  // biome-ignore lint/correctness/useExhaustiveDependencies: 開いたときと残高が変わったときだけ
  useEffect(() => {
    if (!isOpen) {
      hasTouchedAmountRef.current = false
      return
    }
    if (hasTouchedAmountRef.current) return
    selectCoinType(
      currentFreeCoinBalance === 0 &&
        currentPremiumCoinBalance > 0 &&
        canSelectPremium
        ? "PREMIUM"
        : "FREE",
    )
    setIsAnonymous(false)
  }, [
    isOpen,
    currentFreeCoinBalance,
    currentPremiumCoinBalance,
    canSelectPremium,
  ])

  // 作者がプレミアムコインでの推しを受け取らないときは、選んでいてもフリーコインに戻す
  useEffect(() => {
    if (!canSelectPremium && coinType === "PREMIUM") selectCoinType("FREE")
  }, [canSelectPremium, coinType])

  const handleSupport = async () => {
    if (!canSupport || !breakdown) return
    if (isSubmittingRef.current) return

    try {
      isSubmittingRef.current = true
      setIsLoading(true)
      const headers = await getViewerRequestHeaders({
        includeJsonContentType: true,
      })
      const requestId = crypto.randomUUID()

      // フリーコインとプレミアムコインに分割して送信（ひとことメッセージは先に通る 1 件にだけ付ける）
      const requests = []
      const trimmedMessage = normalizeSupportMessage(supportMessage)

      if (breakdown.freeCoinsUsed > 0) {
        requests.push(
          fetch("/api/coins/support", {
            method: "POST",
            headers,
            body: JSON.stringify({
              recipientUserId: targetUserId,
              coinType: "FREE",
              amount: breakdown.freeCoinsUsed,
              isAnonymous,
              message: trimmedMessage,
              source: `profile-support:${requestId}:FREE`,
            }),
          }),
        )
      }

      if (breakdown.premiumCoinsUsed > 0) {
        requests.push(
          fetch("/api/coins/support", {
            method: "POST",
            headers,
            body: JSON.stringify({
              recipientUserId: targetUserId,
              coinType: "PREMIUM",
              amount: breakdown.premiumCoinsUsed,
              isAnonymous,
              message: breakdown.freeCoinsUsed > 0 ? null : trimmedMessage,
              source: `profile-support:${requestId}:PREMIUM`,
            }),
          }),
        )
      }

      const responses = await Promise.all(requests)
      const jsonResponses = await Promise.all(
        responses.map(
          (res) =>
            res.json() as Promise<{
              error?: string
              code?: string
              data?: { success: boolean }
            }>,
        ),
      )

      const hasError =
        responses.some((res) => !res.ok) ||
        jsonResponses.some((json) => json.error)

      if (hasError) {
        const errorJson = jsonResponses.find((j) => j.error)
        const errorMsg = errorJson?.error
        if (errorMsg === "Insufficient coins") {
          setShowCoinPurchase(true)
        }
        if (errorJson && isSupportMessageErrorCode(errorJson.code)) {
          toast.error(supportMessageErrorText(errorJson.code))
          return
        }
        toast.error(
          errorJson &&
            isSupportUserOnlyError({
              code: errorJson.code,
              message: errorMsg,
            })
            ? supportUserOnlyErrorText
            : (errorMsg ?? t`推しに失敗しました`),
        )
        return
      }

      setCurrentFreeCoinBalance((current) =>
        Math.max(0, current - breakdown.freeCoinsUsed),
      )
      setCurrentPremiumCoinBalance((current) =>
        Math.max(0, current - breakdown.premiumCoinsUsed),
      )
      notifyCoinsChanged()

      setSuccessThankYouMessage(resolvedThankYouMessage)
      setSuccessTotalPt(breakdown.totalPt)
      setSuccessCoins({
        free: breakdown.freeCoinsUsed,
        premium: breakdown.premiumCoinsUsed,
      })
      setIsSuccessOpen(true)
      setIsOpen(false)
      setIsAnonymous(false)
      setSupportMessage("")
      onSuccess?.()
    } catch (e) {
      if (e instanceof Error) {
        toast.error(toDisplayErrorMessage(e))
      }
    } finally {
      isSubmittingRef.current = false
      setIsLoading(false)
    }
  }

  const supportButtonClassName = triggerClassName
    ? triggerClassName.includes("w-full")
      ? triggerClassName.replace("w-full", "flex-1").trim()
      : triggerClassName
    : "flex-1"

  return (
    <>
      {variant === "profile" ? (
        <Button
          {...prefetchHandlers}
          onClick={() => {
            void reloadBalance()
            setIsOpen(true)
          }}
          className={cn(
            "h-11 flex-1 gap-1.5 whitespace-nowrap rounded-full border-0 bg-gradient-to-r from-pink-500 via-rose-500 to-orange-400 px-6 font-bold text-white shadow-md shadow-rose-500/25 transition hover:opacity-90 hover:shadow-lg hover:shadow-rose-500/30 active:scale-95 md:flex-none",
            triggerClassName,
          )}
        >
          <HeartHandshake className="size-4" />
          {triggerLabel ?? t`推す`}
        </Button>
      ) : (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="shrink-0 rounded-full"
            aria-label={t`推すとは`}
            title={t`推すとは`}
            onClick={() => setIsInfoOpen(true)}
          >
            <CircleHelp className="h-4 w-4" />
          </Button>

          <Button
            {...prefetchHandlers}
            onClick={() => {
              void reloadBalance()
              setIsOpen(true)
            }}
            className={cn(
              supportButtonClassName,
              !triggerClassName && "w-full",
            )}
            variant="default"
          >
            {triggerLabel ?? t`推す`}
          </Button>
        </div>
      )}

      <Dialog open={isInfoOpen} onOpenChange={setIsInfoOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t`推すとは`}</DialogTitle>
            <DialogDescription>
              {t`お気に入りのクリエイターにコインを送って、支援や応援の気持ちを届ける機能です。`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm leading-relaxed">
            <p>
              {t`自分のお気に入りのクリエイターを支援・応援でき、送ったコインに応じて推し pt が加算されます。`}
            </p>
            <p className="text-muted-foreground">
              {t`フリーコインは 1 coin = 1pt、プレミアムコインは 1 coin = 10pt として反映されます。`}
            </p>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent
          className="max-h-[90svh] w-[calc(100vw-1rem)] max-w-md overflow-y-auto"
          onOpenAutoFocus={(event) => {
            // 説明のボタンに枠が出てしまうので、最初はどこにも合わせない
            if (variant === "profile") event.preventDefault()
          }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 pr-6 text-left text-base">
              {resolvedTargetUserIconUrl && (
                <img
                  src={resolvedTargetUserIconUrl}
                  alt=""
                  className="size-10 shrink-0 rounded-full object-cover"
                />
              )}
              <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <span className="break-words">
                  {t`${resolvedTargetUserName || targetUserId} さんを推す`}
                </span>
                {isRewardTarget && <SupportRewardJoinedBadge />}
              </span>
              {variant === "profile" && (
                <button
                  type="button"
                  // 押せる大きさを 28px に（アイコンだけだと 16px）。右の閉じるボタンと離す
                  className="-m-1.5 mr-6 box-content shrink-0 rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={t`推すとは`}
                  title={t`推すとは`}
                  onClick={() => setIsInfoOpen(true)}
                >
                  <CircleHelp className="size-4" />
                </button>
              )}
            </DialogTitle>
          </DialogHeader>

          {isSupportRejected ? (
            <p className="rounded-xl bg-muted p-4 text-muted-foreground text-sm">
              {t`この作者は推しを受け付けていません`}
            </p>
          ) : (
            <div className="space-y-4">
              {/* 使うコイン */}
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    {
                      type: "FREE",
                      icon: <FreeSupportCoinIcon className="size-5" />,
                      label: t`フリーコイン`,
                      balance: currentFreeCoinBalance,
                      rate: t`1枚 = 1pt`,
                    },
                    {
                      type: "PREMIUM",
                      icon: <PremiumSupportCoinIcon className="size-5" />,
                      label: t`プレミアム`,
                      balance: currentPremiumCoinBalance,
                      rate: t`1枚 = 10pt`,
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    aria-pressed={coinType === item.type}
                    disabled={
                      isLoading ||
                      (item.type === "PREMIUM" && !canSelectPremium)
                    }
                    onClick={() => {
                      hasTouchedAmountRef.current = true
                      selectCoinType(item.type)
                    }}
                    className={cn(
                      "rounded-2xl border-2 p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                      coinType === item.type
                        ? "border-rose-500 bg-rose-500/5"
                        : "border-border hover:bg-muted",
                    )}
                  >
                    <span className="flex items-center gap-1.5 font-medium text-xs">
                      {item.icon}
                      {item.label}
                    </span>
                    <span className="mt-1 block font-bold text-lg tabular-nums leading-tight">
                      {isBalanceLoaded ? item.balance.toLocaleString() : "…"}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {item.rate}
                    </span>
                  </button>
                ))}
              </div>
              {!isBalanceLoaded && isBalanceLoadFailed && (
                <div className="flex items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-muted-foreground text-xs">
                  <span>{t`コインの残高を読み込めませんでした`}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setIsBalanceLoadFailed(false)
                      void reloadBalance()
                    }}
                  >
                    {t`再読み込み`}
                  </Button>
                </div>
              )}
              {!isPremiumAccepted && (
                <p className="rounded-xl bg-muted p-3 text-muted-foreground text-xs">
                  {t`この作者はプレミアムコインでの応援を受け付けていません。フリーコインで推せます`}
                </p>
              )}
              {!isFreeReceiveAccepted && coinType === "FREE" && (
                <p className="rounded-xl bg-muted p-3 text-muted-foreground text-xs">
                  {t`この作者はフリーコインを受け取らない設定です。推しの pt は届きます`}
                </p>
              )}

              {/* 枚数 */}
              <div className="space-y-2">
                <div
                  className={cn(
                    "grid gap-2",
                    SUPPORT_COIN_OPTIONS[coinType].length > 5
                      ? "grid-cols-6"
                      : "grid-cols-5",
                  )}
                >
                  {SUPPORT_COIN_OPTIONS[coinType].map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={amount === option}
                      className={cn(
                        "h-11 rounded-xl px-0",
                        supportAmountButtonClassName(
                          getSupportTier({
                            freeCoinAmount: coinType === "FREE" ? option : 0,
                            premiumCoinAmount:
                              coinType === "PREMIUM" ? option : 0,
                          }),
                          amount === option,
                        ),
                      )}
                      disabled={isLoading || option > coinBalance}
                      onClick={() => {
                        hasTouchedAmountRef.current = true
                        setCoinAmount(String(option))
                      }}
                    >
                      {option.toLocaleString()}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <CoinAmountStepper
                    className="min-w-0 flex-1"
                    value={coinAmount}
                    max={coinBalance}
                    disabled={isLoading}
                    onChange={(value) => {
                      hasTouchedAmountRef.current = true
                      setCoinAmount(value)
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="shrink-0 text-xs"
                    disabled={isLoading || coinBalance === 0}
                    onClick={() => {
                      hasTouchedAmountRef.current = true
                      setCoinAmount(String(coinBalance))
                    }}
                  >
                    {t`全部`}
                  </Button>
                </div>
              </div>

              {isBalanceLoaded && coinBalance === 0 && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-muted p-3 text-sm">
                  <span>
                    {coinType === "PREMIUM"
                      ? t`プレミアムコインがありません`
                      : t`フリーコインがありません`}
                  </span>
                  {coinType === "PREMIUM" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="shrink-0"
                      onClick={() => setShowCoinPurchase(true)}
                    >
                      {t`購入する`}
                    </Button>
                  )}
                </div>
              )}

              {breakdown && (
                // 選んだ枚数の段階の色（コメントやランキングでこの色で目立つ）
                <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-2">
                  <span className="text-muted-foreground text-xs">
                    {t`この推しの色`}
                  </span>
                  <SupportTierChip
                    support={{
                      freeCoinAmount: breakdown.freeCoinsUsed,
                      premiumCoinAmount: breakdown.premiumCoinsUsed,
                      totalPt: breakdown.totalPt,
                    }}
                  />
                </div>
              )}

              <label
                htmlFor="support-anonymous"
                className="flex cursor-pointer items-center gap-2 text-sm"
              >
                <Checkbox
                  id="support-anonymous"
                  checked={isAnonymous}
                  onCheckedChange={(checked) =>
                    setIsAnonymous(checked === true)
                  }
                  disabled={isLoading}
                />
                {t`匿名で推す`}
              </label>

              <div className="space-y-1.5">
                <label
                  htmlFor="support-message"
                  className="font-medium text-sm"
                >
                  {t`ひとことメッセージ（任意）`}
                </label>
                <Textarea
                  id="support-message"
                  value={supportMessage}
                  onChange={(event) =>
                    setSupportMessage(
                      Array.from(event.target.value)
                        .slice(0, SUPPORT_MESSAGE_MAX_LENGTH)
                        .join(""),
                    )
                  }
                  rows={2}
                  className="min-h-[64px] resize-none"
                  placeholder={t`クリエイターに一言どうぞ（リンクは送れません）`}
                  disabled={isLoading}
                />
                <p className="text-right text-muted-foreground text-xs">
                  {countSupportMessageLength(supportMessage)}/
                  {SUPPORT_MESSAGE_MAX_LENGTH}
                </p>
              </div>

              {isRewardTarget && <SupportRewardNote />}

              <Button
                onClick={handleSupport}
                disabled={!canSupport || isLoading}
                className="h-12 w-full gap-1.5 rounded-full border-0 bg-gradient-to-r from-pink-500 via-rose-500 to-orange-400 font-bold text-base text-white hover:opacity-90"
              >
                {isLoading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <HeartHandshake className="size-5" />
                )}
                {breakdown
                  ? t`${breakdown.totalPt.toLocaleString()}pt 推す`
                  : t`枚数を選んでください`}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <PurchasePremiumCoinsDialog
        currentBalance={currentPremiumCoinBalance}
        open={showCoinPurchase}
        onOpenChange={(open) => {
          setShowCoinPurchase(open)
          if (!open) {
            void reloadBalance()
          }
        }}
        hideTrigger
      />

      <SupportSuccessDialog
        open={isSuccessOpen}
        onOpenChange={setIsSuccessOpen}
        targetUserIconUrl={resolvedTargetUserIconUrl}
        targetUserName={resolvedTargetUserName}
        thankYouMessage={successThankYouMessage}
        totalPt={successTotalPt ?? undefined}
        freeCoinAmount={successCoins.free}
        premiumCoinAmount={successCoins.premium}
      />
    </>
  )
}

const targetSupportUserQuery = graphql(
  `query TargetSupportUser($userId: ID!, $locale: String!) {
    user(id: $userId) {
      id
      name
      iconUrl
      supportThankYouMessageForLocale(locale: $locale)
    }
  }`,
)
