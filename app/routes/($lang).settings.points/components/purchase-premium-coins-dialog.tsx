import { useLingui } from "@lingui/react/macro"
import { Check, Minus, Plus } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { PremiumCoinIcon } from "~/components/premium-coin-icon"
import { useLocalPrice } from "~/hooks/use-approx-price-text"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import { Link } from "~/lib/app/locale-router"
import {
  BONUS_RATE,
  BONUS_THRESHOLD,
  COIN_CAMPAIGN,
  COIN_SALE,
  calcBonusCoins,
  calcCampaignBonusCoins,
  calcCustomPriceYen,
  calcOfferBonusCoins,
  calcSalePriceYen,
  FIRST_PURCHASE_BONUS_MAX,
  getCoinSaleRate,
  isCoinCampaignActive,
  isCoinSaleActive,
  MEMBER_BONUS_RATE,
  MIN_CUSTOM_COINS,
  PREMIUM_COIN_PACKAGES,
  type PremiumCoinOffer,
} from "~/lib/premium-coins"
import { createPremiumCoinCheckoutUrl } from "~/lib/start-premium-coin-checkout"
import { cn } from "~/lib/utils"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"
import { trackGrowthEvent } from "~/utils/track-growth-event"

type PackageKey = keyof typeof PREMIUM_COIN_PACKAGES

const PACKAGE_OPTIONS: {
  id: PackageKey
  coins: number
  bonusCoins: number
  priceYen: number
}[] = [
  {
    id: "PREMIUM_COINS_100",
    coins: 100,
    bonusCoins: 0,
    priceYen: 80,
  },
  {
    id: "PREMIUM_COINS_1000",
    coins: 1000,
    bonusCoins: 100,
    priceYen: 800,
  },
  {
    id: "PREMIUM_COINS_10000",
    coins: 10000,
    bonusCoins: 1000,
    priceYen: 8000,
  },
]

const ADJUSTMENT_STEP = 100

const clampCoinAmount = (value: number) => {
  if (!Number.isFinite(value)) return MIN_CUSTOM_COINS
  return Math.max(MIN_CUSTOM_COINS, Math.floor(value))
}

const getMatchedPackage = (coinAmount: number) => {
  return (
    Object.values(PREMIUM_COIN_PACKAGES).find(
      (pkg) => pkg.coins === coinAmount,
    ) ?? null
  )
}

export function PurchasePremiumCoinsDialog(props: {
  currentBalance: number
  open?: boolean
  onOpenChange?: (open: boolean) => void
  hideTrigger?: boolean
  triggerClassName?: string
  successPath?: string
  cancelPath?: string
  /** 開いたときに選んでおく枚数（足りない分だけ買うときなど） */
  initialCoinAmount?: number
}) {
  const { t: tl, i18n } = useLingui()
  // 新しい Checkout で払うので、Adaptive Pricing の対象国では現地通貨の目安だけを出す（確定は決済画面と 1 か所）
  const lp = useLocalPrice()
  const campaignName = i18n._(COIN_CAMPAIGN.label)
  const campaignPercent = Math.round(COIN_CAMPAIGN.rate * 100)
  const [internalOpen, setInternalOpen] = useState(false)
  const [coinAmount, setCoinAmount] = useState(() =>
    clampCoinAmount(props.initialCoinAmount ?? MIN_CUSTOM_COINS),
  )
  const [isLoading, setIsLoading] = useState(false)

  const open = props.open ?? internalOpen

  useEffect(() => {
    if (open && props.initialCoinAmount !== undefined) {
      setCoinAmount(clampCoinAmount(props.initialCoinAmount))
    }
  }, [open, props.initialCoinAmount])

  // はじめての購入・プラン加入中の上乗せ（決済のときもサーバーで同じ判定をする）
  const [offer, setOffer] = useState<PremiumCoinOffer | null>(null)

  useEffect(() => {
    if (!open || offer !== null) return
    let isCancelled = false
    ;(async () => {
      try {
        const headers = await getViewerRequestHeaders()
        const response = await fetch("/api/coins/purchase-offer", { headers })
        const json = (await response.json()) as {
          data: PremiumCoinOffer | null
        }
        if (!isCancelled && json.data) {
          setOffer(json.data)
          trackGrowthEvent(
            "coin_dialog_view",
            json.data.isFirstPurchase
              ? "first"
              : json.data.passType
                ? "member"
                : "repeat",
          )
        }
      } catch {
        // 上乗せの表示が出ないだけ（決済のときにサーバーで付く）
      }
    })()
    return () => {
      isCancelled = true
    }
  }, [open])

  const handleOpenChange = (nextOpen: boolean) => {
    if (props.open === undefined) {
      setInternalOpen(nextOpen)
    }
    props.onOpenChange?.(nextOpen)
  }

  const matchedPackage = getMatchedPackage(coinAmount)
  const customCoinsValid =
    Number.isInteger(coinAmount) && coinAmount >= MIN_CUSTOM_COINS

  const derivedCoins = matchedPackage?.coins ?? coinAmount

  const offerBonus = calcOfferBonusCoins(
    matchedPackage?.coins ?? coinAmount,
    offer,
  )

  const isCampaign = isCoinCampaignActive()

  const derivedBonus =
    (matchedPackage?.bonusCoins ?? calcBonusCoins(coinAmount)) +
    calcCampaignBonusCoins(matchedPackage?.coins ?? coinAmount) +
    offerBonus.firstPurchase +
    offerBonus.member

  const derivedTotal = derivedCoins + derivedBonus

  // 期間限定の値引き（プラン加入中は上乗せ。決済のときもサーバーで同じ計算をする）
  const isSale = isCoinSaleActive()
  const passType = offer?.passType ?? null
  const salePercent = Math.round(getCoinSaleRate(passType) * 100)
  const saleName = i18n._(COIN_SALE.label)
  const listPriceYen =
    matchedPackage?.priceYen ?? calcCustomPriceYen(coinAmount)
  const derivedPriceYen = calcSalePriceYen(listPriceYen, passType)
  const derivedPrice = lp.price(derivedPriceYen)
  const per100Price = lp.price(calcCustomPriceYen(100))

  const activePackageId = matchedPackage?.id ?? "PREMIUM_COINS_CUSTOM"

  const handleAmountChange = (value: string) => {
    const numeric = Number.parseInt(value.replaceAll(/[^0-9]/g, ""), 10)
    setCoinAmount(Number.isNaN(numeric) ? 0 : numeric)
  }

  const handleAdjustment = (delta: number) => {
    setCoinAmount((current) => clampCoinAmount(current + delta))
  }

  const handleSelectPackage = (packageId: PackageKey) => {
    setCoinAmount(PREMIUM_COIN_PACKAGES[packageId].coins)
  }

  const handlePurchase = async () => {
    if (!customCoinsValid) {
      toast.error(tl`最低${MIN_CUSTOM_COINS}枚から購入できます`)
      return
    }

    try {
      setIsLoading(true)
      const checkoutUrl = await createPremiumCoinCheckoutUrl({
        coins: matchedPackage?.coins ?? coinAmount,
        successPath: props.successPath,
        cancelPath: props.cancelPath,
      })
      handleOpenChange(false)
      window.location.href = checkoutUrl
    } catch (error) {
      toast.error(
        toLocalizedErrorMessage(i18n, error, tl`エラーが発生しました`),
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!props.hideTrigger && (
        <DialogTrigger asChild>
          <Button variant="default" className={props.triggerClassName}>
            {tl`コインを購入`}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="w-[calc(100vw-1rem)] max-w-lg gap-0 p-0 sm:w-full">
        <DialogHeader className="px-4 pt-4 pr-12 text-left sm:px-6 sm:pt-6">
          <DialogTitle>{tl`プレミアムコインを購入`}</DialogTitle>
          <p className="flex items-center gap-1.5 text-muted-foreground text-sm tabular-nums">
            {tl`いまの保有`}
            <PremiumCoinIcon className="h-4 w-4 shrink-0" />
            {props.currentBalance.toLocaleString()}
          </p>
        </DialogHeader>

        <div className="space-y-4 px-4 py-4 sm:px-6">
          {isSale && (
            <div className="rounded-lg border border-amber-500/50 bg-gradient-to-r from-amber-400/15 to-rose-400/10 px-3 py-2 text-sm">
              <p className="font-bold text-amber-800 dark:text-amber-200">
                {tl`${saleName}：いまだけ${salePercent}%OFF`}
              </p>
              <p className="text-muted-foreground text-xs">
                {passType
                  ? tl`プラン加入中の${Math.round(COIN_SALE.memberExtraRate * 100)}%OFFを含みます。`
                  : tl`プランに入っていると、さらに${Math.round(COIN_SALE.memberExtraRate * 100)}%OFF。`}{" "}
                {tl`1月4日 23:59（日本時間）まで。`}{" "}
                <Link
                  to={COIN_SALE.path}
                  className="underline underline-offset-4"
                >
                  {tl`くわしく`}
                </Link>
              </p>
            </div>
          )}
          {isCampaign && (
            <div className="rounded-lg border border-fuchsia-500/40 bg-gradient-to-r from-fuchsia-500/10 to-amber-400/10 px-3 py-2 text-sm">
              <p className="font-bold text-fuchsia-700 dark:text-fuchsia-300">
                {tl`${campaignName}：いまだけ全コイン${campaignPercent}%増量`}
              </p>
              <p className="text-muted-foreground text-xs">
                {tl`11月20日 23:59 まで。ほかのおまけにも重なります。`}{" "}
                <Link
                  to={COIN_CAMPAIGN.eventPath}
                  className="underline underline-offset-4"
                >
                  {tl`前夜祭を見る`}
                </Link>
              </p>
            </div>
          )}
          {offer && (offer.isFirstPurchase || offer.passType) && (
            <div className="space-y-0.5 rounded-lg border border-emerald-500/40 bg-emerald-500/5 px-3 py-2 text-sm">
              {offer.isFirstPurchase && (
                <p className="font-bold text-emerald-700 dark:text-emerald-300">
                  {tl`はじめての購入は2倍！買った枚数と同じだけおまけ（最大${FIRST_PURCHASE_BONUS_MAX.toLocaleString()}枚）`}
                </p>
              )}
              {offer.passType && (
                <p className="text-emerald-700 text-xs dark:text-emerald-300">
                  {tl`プラン加入中の特典: いつでも${Math.round(MEMBER_BONUS_RATE * 100)}%おまけ`}
                </p>
              )}
            </div>
          )}
          {offer && !offer.passType && !offer.isFirstPurchase && (
            <p className="text-muted-foreground text-xs">
              {tl`プランに入ると、コインの購入がいつでも${Math.round(MEMBER_BONUS_RATE * 100)}%おまけになります。`}{" "}
              <Link to="/plus" className="underline underline-offset-4">
                {tl`プランを見る`}
              </Link>
            </p>
          )}
          <div
            className="grid gap-2 sm:grid-cols-3"
            role="radiogroup"
            aria-label={tl`購入する枚数`}
          >
            {PACKAGE_OPTIONS.map((opt) => {
              const isSelected = matchedPackage?.id === opt.id
              const extra = calcOfferBonusCoins(opt.coins, offer)
              const bonusCoins =
                opt.bonusCoins +
                calcCampaignBonusCoins(opt.coins) +
                extra.firstPurchase +
                extra.member

              return (
                <button
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  key={opt.id}
                  onClick={() => handleSelectPackage(opt.id)}
                  className={cn(
                    "relative flex min-h-14 items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors sm:flex-col sm:items-start sm:justify-start sm:gap-1",
                    isSelected
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "hover:bg-muted",
                  )}
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-bold text-lg tabular-nums">
                      <PremiumCoinIcon className="h-4 w-4 shrink-0" />
                      {(opt.coins + bonusCoins).toLocaleString()}
                    </span>
                    {bonusCoins > 0 && (
                      <span className="block text-emerald-600 text-xs dark:text-emerald-400">
                        {tl`${bonusCoins.toLocaleString()} 枚おまけ`}
                      </span>
                    )}
                  </span>
                  <span className="flex shrink-0 flex-col items-end tabular-nums sm:items-start">
                    {isSale && (
                      <span className="text-muted-foreground text-xs line-through">
                        {lp.price(opt.priceYen)}
                      </span>
                    )}
                    <span
                      className={cn(
                        "font-semibold",
                        isSale && "text-rose-600 dark:text-rose-400",
                      )}
                    >
                      {lp.price(calcSalePriceYen(opt.priceYen, passType))}
                    </span>
                  </span>
                  {isSelected && (
                    <Check className="absolute top-2 right-2 hidden h-4 w-4 text-primary sm:block" />
                  )}
                </button>
              )
            })}
          </div>

          <div className="space-y-2">
            <Label htmlFor="custom-coins">{tl`枚数を指定`}</Label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-11 w-11 shrink-0"
                onClick={() => handleAdjustment(-ADJUSTMENT_STEP)}
                aria-label={tl`100 枚減らす`}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <Input
                id="custom-coins"
                type="text"
                inputMode="numeric"
                value={coinAmount <= 0 ? "" : coinAmount.toString()}
                onChange={(e) => handleAmountChange(e.target.value)}
                className="h-11 text-center font-semibold text-lg tabular-nums"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-11 w-11 shrink-0"
                onClick={() => handleAdjustment(ADJUSTMENT_STEP)}
                aria-label={tl`100 枚増やす`}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-muted-foreground text-xs leading-5">
              {lp.isLocalOnly
                ? tl`${MIN_CUSTOM_COINS} 枚から。100 枚あたり ${per100Price}、${BONUS_THRESHOLD.toLocaleString()} 枚以上で ${(BONUS_RATE * 100).toFixed(0)}% おまけ`
                : tl`${MIN_CUSTOM_COINS} 枚から。100 枚あたり ¥${calcCustomPriceYen(100).toLocaleString()}、${BONUS_THRESHOLD.toLocaleString()} 枚以上で ${(BONUS_RATE * 100).toFixed(0)}% おまけ`}
            </p>
          </div>

          <dl className="space-y-1.5 rounded-lg bg-muted/50 p-3 text-sm tabular-nums">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{tl`受け取る枚数`}</dt>
              <dd className="font-semibold">
                {derivedTotal.toLocaleString()}
                {derivedBonus > 0 && (
                  <span className="ml-1 font-normal text-emerald-600 text-xs dark:text-emerald-400">
                    {tl`（おまけ ${derivedBonus.toLocaleString()}）`}
                  </span>
                )}
              </dd>
            </div>
            {isSale && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{tl`お支払い`}</dt>
                <dd>
                  <span className="mr-1.5 text-muted-foreground text-xs line-through">
                    {lp.price(listPriceYen)}
                  </span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    {derivedPrice}
                  </span>
                  <span className="ml-1 text-rose-600 text-xs dark:text-rose-400">
                    {tl`（${salePercent}%OFF）`}
                  </span>
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{tl`購入後の保有`}</dt>
              <dd>{(props.currentBalance + derivedTotal).toLocaleString()}</dd>
            </div>
          </dl>

          <div className="space-y-1.5 text-muted-foreground text-xs leading-5">
            {lp.isLocalOnly && (
              <p>{tl`お支払い時の通貨・金額は決済画面で確定します。`}</p>
            )}
            <p>
              {tl`購入から3か月で失効します。生成ではフリーコインから先に使います。購入前に、有効期限・返金方針・前払式支払手段に関する表示をご確認ください。`}
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              <Link
                className="underline underline-offset-4"
                to="/premium-coins/policy"
              >
                {tl`プレミアムコイン規約・ポリシー`}
              </Link>
              <Link
                className="underline underline-offset-4"
                to="/specified-commercial-transaction-act"
              >
                {tl`特定商取引法に基づく表記`}
              </Link>
            </div>
          </div>
        </div>

        {/* 長い画面でも購入ボタンを常に見せる */}
        <div className="sticky bottom-0 border-t bg-background px-4 py-3 sm:px-6">
          <Button
            className="h-11 w-full text-base"
            onClick={handlePurchase}
            disabled={isLoading || !customCoinsValid}
          >
            {isLoading
              ? tl`処理中...`
              : customCoinsValid
                ? lp.isLocalOnly
                  ? tl`${derivedPrice} を Stripe で支払う`
                  : tl`¥${derivedPriceYen.toLocaleString()} を Stripe で支払う`
                : tl`${MIN_CUSTOM_COINS} 枚から購入できます`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
