import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { useLocation, useSearchParams } from "@remix-run/react"
import { useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { useLocalStorage } from "usehooks-ts"
import { CreatorRewardsNotice } from "~/components/creator-rewards-notice"
import { HiddenCoinSupportNotice } from "~/components/hidden-coin-support-notice"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs"
import { AuthContext } from "~/contexts/auth-context"
import { useHideCoinSupport } from "~/hooks/use-hide-coin-support"
import { useContentText } from "~/hooks/use-content-text"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import {
  getViewerRequestHeaders,
  getViewerRequestSessionId,
  hasViewerRequestSession,
} from "~/lib/viewer-request-headers"
import { PREMIUM_COIN_CONFIRM_STORAGE_KEY } from "~/routes/($lang).generation._index/utils/premium-coin-confirm"
import { PremiumCoinGenerationSetting } from "~/routes/($lang).settings/components/premium-coin-generation-setting"
import { PremiumCoinSupportSetting } from "~/routes/($lang).settings/components/premium-coin-support-setting"
import { CoinBalanceCard } from "~/routes/($lang).settings.points/components/coin-balance-card"
import { CoinExpiryTab } from "~/routes/($lang).settings.points/components/coin-expiry-tab"
import {
  CoinHistoryTab,
  LEDGER_PAGE_SIZE,
} from "~/routes/($lang).settings.points/components/coin-history-tab"
import { CoinSupportTab } from "~/routes/($lang).settings.points/components/coin-support-tab"
import type { LedgerItem } from "~/routes/($lang).settings.points/utils/coin-ledger"
import {
  type CachedCoinSummary,
  type ExpiringCoinLot,
  readCoinSummaryCache,
  writeCoinSummaryCache,
} from "~/routes/($lang).settings.points/utils/coin-summary-cache"
import { normalizeUnixTimestampSeconds } from "~/utils/normalize-unix-timestamp-seconds"

const formatCoinAmount = (value: number) => {
  return value.toLocaleString()
}

type SummaryResponse = {
  error: string | null
  data: {
    freeBalance: number
    premiumBalance: number
    totalBalance: number
    exchangeablePremiumBalance: number
    lockedExchangePremiumBalance: number
    granted: boolean
    grantedPlanType: string | null
    grantedFreeCoins: number
    grantedPremiumCoins: number
    ledger: LedgerItem[]
    expiringLots: ExpiringCoinLot[]
  } | null
}

type PremiumConfirmResponse = {
  error: string | null
  data: {
    reflected: boolean
    created: boolean
    totalCoins?: number
    paymentStatus?: string | null
  } | null
}

const normalizeLedger = (rows: unknown): LedgerItem[] => {
  if (!Array.isArray(rows)) return []

  return (rows as LedgerItem[])
    .map((row) => {
      const createdAt = normalizeUnixTimestampSeconds(row.createdAt)
      if (createdAt === null) return null

      return {
        ...row,
        createdAt,
        delta: Number(row.delta),
      }
    })
    .filter((row): row is LedgerItem => row !== null)
}

const normalizeSummaryData = (
  data: SummaryResponse["data"],
): SummaryResponse["data"] => {
  if (!data) return null

  return {
    ...data,
    ledger: normalizeLedger(data.ledger),
    expiringLots: Array.isArray(data.expiringLots)
      ? data.expiringLots
          .map((row) => {
            const expiresAt = normalizeUnixTimestampSeconds(row.expiresAt)
            if (expiresAt === null) return null

            return {
              ...row,
              expiresAt,
            }
          })
          .filter((row): row is ExpiringCoinLot => row !== null)
      : [],
  }
}

const COIN_TABS = ["history", "expiry", "support", "exchange"] as const

type CoinTab = (typeof COIN_TABS)[number]

const toCoinTab = (value: string | null): CoinTab => {
  return COIN_TABS.find((tab) => tab === value) ?? "history"
}

export function PointsSettingsForm() {
  const t = useContentText()
  const { t: tl } = useLingui()
  const isHideCoinSupport = useHideCoinSupport()
  const [isPremiumCoinConfirmEnabled, setIsPremiumCoinConfirmEnabled] =
    useLocalStorage(PREMIUM_COIN_CONFIRM_STORAGE_KEY, true, {
      initializeWithValue: false,
    })
  const authContext = useContext(AuthContext)
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const checkoutState = searchParams.get("checkout")
  const checkoutSessionId = searchParams.get("session_id")

  const [activeTab, setActiveTab] = useState<CoinTab>(() =>
    toCoinTab(searchParams.get("tab")),
  )
  // タブは開いたときに初めて読み込み、開いたものは切り替えても残す
  const [visitedTabs, setVisitedTabs] = useState<ReadonlySet<CoinTab>>(
    () => new Set([activeTab]),
  )
  const [isLoading, setIsLoading] = useState(true)
  const [hasLoadError, setHasLoadError] = useState(false)
  const [balance, setBalance] = useState<CachedCoinSummary | null>(null)
  const [ledger, setLedger] = useState<LedgerItem[] | null>(null)
  const hasStartedLoadingRef = useRef(false)
  const [isPremiumPurchaseDialogOpen, setIsPremiumPurchaseDialogOpen] =
    useState(false)
  const [isConfirmingPremiumPurchase, setIsConfirmingPremiumPurchase] =
    useState(false)
  const handledPremiumCheckoutSessionRef = useRef<string | null>(null)
  const [premiumPurchaseError, setPremiumPurchaseError] = useState<
    string | null
  >(null)
  const [confirmedPremiumCoins, setConfirmedPremiumCoins] = useState<
    number | null
  >(null)

  const withAuthHeader = async () => {
    try {
      return await getViewerRequestHeaders({ includeJsonContentType: true })
    } catch {
      throw new Error(tl`ログインが必要です`)
    }
  }

  const loadSummary = async () => {
    if (!hasViewerRequestSession()) {
      setIsLoading(false)
      return
    }

    try {
      setIsLoading(true)
      setHasLoadError(false)
      const headers = await withAuthHeader()
      const response = await fetch(
        `/api/coins/summary?includeLedger=1&includeExpiringLots=1&includeLedgerLimit=${LEDGER_PAGE_SIZE}`,
        {
          method: "GET",
          headers,
        },
      )

      const json = (await response.json()) as SummaryResponse

      if (!response.ok || json.error) {
        throw new Error(json.error ?? "Failed to load points")
      }

      const data = normalizeSummaryData(json.data)

      if (data) {
        setBalance(data)
        setLedger(data.ledger)

        const viewerId = getViewerRequestSessionId()
        if (viewerId) {
          writeCoinSummaryCache(viewerId, Math.floor(Date.now() / 1000), data)
        }
      }
    } catch (error) {
      setHasLoadError(true)
      if (error instanceof Error) {
        toast(toDisplayErrorMessage(error))
      }
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (hasStartedLoadingRef.current || !hasViewerRequestSession()) {
      return
    }
    hasStartedLoadingRef.current = true

    const viewerId = getViewerRequestSessionId()
    if (viewerId) {
      const cached = readCoinSummaryCache(
        viewerId,
        Math.floor(Date.now() / 1000),
      )
      if (cached) {
        setBalance(cached)
      }
    }

    void loadSummary()
  }, [authContext.isLoading, authContext.isLoggedIn])

  const handleTabChange = (value: string) => {
    const tab = toCoinTab(value)
    setActiveTab(tab)
    setVisitedTabs((current) => new Set([...current, tab]))

    // サーバーへの再読み込みが走らないよう、URL だけ書き換える
    const url = new URL(window.location.href)
    if (tab === "history") {
      url.searchParams.delete("tab")
    } else {
      url.searchParams.set("tab", tab)
    }
    window.history.replaceState(window.history.state, "", url)
  }

  useEffect(() => {
    if (checkoutState === "premium-cancel") {
      if (handledPremiumCheckoutSessionRef.current === "premium-cancel") {
        return
      }
      handledPremiumCheckoutSessionRef.current = "premium-cancel"
      toast.message(tl`プレミアムコインの購入をキャンセルしました`)
      void navigate(location.pathname, { replace: true })
      return
    }

    if (checkoutState !== "premium-success") {
      return
    }

    setIsPremiumPurchaseDialogOpen(true)
    setPremiumPurchaseError(null)

    if (authContext.isLoading) {
      setIsConfirmingPremiumPurchase(true)
      return
    }

    if (!authContext.isLoggedIn) {
      setIsConfirmingPremiumPurchase(false)
      setPremiumPurchaseError(
        tl`ログイン状態の確認中に購入完了処理を開始できませんでした。再読み込み後にもう一度ご確認ください。`,
      )
      return
    }

    if (checkoutSessionId && !checkoutSessionId.startsWith("cs_")) {
      handledPremiumCheckoutSessionRef.current = checkoutSessionId
      setConfirmedPremiumCoins(null)
      setPremiumPurchaseError(
        tl`購入情報が不正です。もう一度購入画面からお試しください。`,
      )
      void navigate(location.pathname, { replace: true })
      return
    }

    if (!checkoutSessionId) {
      handledPremiumCheckoutSessionRef.current = "missing-session"
      setConfirmedPremiumCoins(null)
      setPremiumPurchaseError(
        tl`購入情報の確認に必要なセッションIDが見つかりませんでした`,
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

        const headers = await withAuthHeader()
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
                ? tl`購入内容の反映に失敗しました。履歴を更新しても反映されない場合はお問い合わせください`
                : tl`購入完了を確認できませんでした`),
          )
        }

        if (!json.data?.reflected && paymentStatus === "rate_limited") {
          toast.message(
            tl`決済は完了しています。現在反映処理が混み合っているため、しばらくしてから残高をご確認ください。`,
          )
          setIsPremiumPurchaseDialogOpen(false)
          await navigate(location.pathname, { replace: true })
          return
        }

        // コンビニ払いなど後から支払う方法では、決済画面から戻った時点ではまだ払われていない
        if (!json.data?.reflected && paymentStatus === "unpaid") {
          toast.message(
            tl`コンビニでのお支払いを待っています。お支払い番号は決済画面とメールでお知らせしています。お支払いが確認されると、コインが付きます。`,
          )
          setIsPremiumPurchaseDialogOpen(false)
          await navigate(location.pathname, { replace: true })
          return
        }

        if (!json.data?.reflected && paymentStatus === "pending") {
          toast.message(
            tl`決済確認中です。しばらくしてから残高をご確認ください。`,
          )
          setIsPremiumPurchaseDialogOpen(false)
          await navigate(location.pathname, { replace: true })
          return
        }

        setConfirmedPremiumCoins(json.data?.totalCoins ?? null)
        await loadSummary()
        await navigate(location.pathname, { replace: true })
      } catch (error) {
        setConfirmedPremiumCoins(null)
        setPremiumPurchaseError(
          toDisplayErrorMessage(error, tl`エラーが発生しました`),
        )
      } finally {
        setIsConfirmingPremiumPurchase(false)
      }
    }

    void confirmPremiumPurchase()
  }, [
    authContext.isLoading,
    authContext.isLoggedIn,
    checkoutSessionId,
    checkoutState,
    location.pathname,
    navigate,
    t,
  ])

  return (
    <div className="space-y-4">
      <Dialog
        open={isPremiumPurchaseDialogOpen}
        onOpenChange={setIsPremiumPurchaseDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tl`プレミアムコイン購入完了`}</DialogTitle>
            <DialogDescription>
              {isConfirmingPremiumPurchase
                ? tl`購入内容を反映しています。残高と履歴を更新中です。`
                : premiumPurchaseError
                  ? premiumPurchaseError
                  : confirmedPremiumCoins !== null
                    ? tl`${formatCoinAmount(confirmedPremiumCoins)}枚のプレミアムコインを反映しました。残高と履歴を更新済みです。`
                    : tl`購入完了を確認しました。`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            {premiumPurchaseError ? (
              <Button
                variant="outline"
                onClick={() => window.location.reload()}
              >
                {tl({ message: `再読み込み`, context: "Reload" })}
              </Button>
            ) : null}
            <Button
              onClick={() => setIsPremiumPurchaseDialogOpen(false)}
              disabled={isConfirmingPremiumPurchase}
            >
              {tl`閉じる`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CoinBalanceCard
        summary={balance}
        isLoading={isLoading}
        hasError={hasLoadError}
        onRetry={() => void loadSummary()}
        isPremiumCoinConfirmEnabled={isPremiumCoinConfirmEnabled}
        onPremiumCoinConfirmChange={setIsPremiumCoinConfirmEnabled}
      />

      <PremiumCoinGenerationSetting />

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList
          className={cn(
            "grid h-11 w-full",
            isHideCoinSupport ? "grid-cols-3" : "grid-cols-4",
          )}
        >
          <TabsTrigger value="history" className="h-9 px-1">
            {tl`履歴`}
          </TabsTrigger>
          <TabsTrigger value="expiry" className="h-9 px-1">
            {tl`有効期限`}
          </TabsTrigger>
          {!isHideCoinSupport && (
            <TabsTrigger value="support" className="h-9 px-1">
              {tl`推し`}
            </TabsTrigger>
          )}
          <TabsTrigger value="exchange" className="h-9 px-1">
            {tl({ message: `報酬`, context: "Rewards" })}
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="history"
          forceMount
          className="mt-4 data-[state=inactive]:hidden"
        >
          <CoinHistoryTab
            ledger={ledger}
            isLoading={isLoading}
            onRefresh={() => void loadSummary()}
            normalizeLedger={normalizeLedger}
          />
        </TabsContent>
        <TabsContent
          value="expiry"
          forceMount
          className="mt-4 data-[state=inactive]:hidden"
        >
          {visitedTabs.has("expiry") && <CoinExpiryTab summary={balance} />}
        </TabsContent>
        <TabsContent
          value="support"
          forceMount
          className="mt-4 data-[state=inactive]:hidden"
        >
          {/* 推しを表示しない設定の人には推しのタブを出さない（?tab=support で来たときはお知らせ） */}
          {isHideCoinSupport ? (
            <HiddenCoinSupportNotice />
          ) : (
            visitedTabs.has("support") && <CoinSupportTab />
          )}
        </TabsContent>
        <TabsContent
          value="exchange"
          forceMount
          className="mt-4 data-[state=inactive]:hidden"
        >
          {visitedTabs.has("exchange") && (
            <div className="space-y-4">
              <CreatorRewardsNotice />
              <PremiumCoinSupportSetting />
            </div>
          )}
        </TabsContent>
      </Tabs>

      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t pt-4 text-muted-foreground text-xs">
        <Link className="hover:underline" to="/help?tab=coins">
          {tl`コインのガイド`}
        </Link>
        <Link className="hover:underline" to="/premium-coins/policy">
          {tl`プレミアムコイン規約・ポリシー`}
        </Link>
        <Link
          className="hover:underline"
          to="/specified-commercial-transaction-act"
        >
          {tl`特定商取引法に基づく表記`}
        </Link>
      </div>
    </div>
  )
}
