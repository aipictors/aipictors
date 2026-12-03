import { useLazyQuery, useMutation } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { Loader2Icon, MegaphoneIcon } from "lucide-react"
import { useContext, useState } from "react"
import { toast } from "sonner"
import { PremiumCoinIcon } from "~/components/premium-coin-icon"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { AuthContext } from "~/contexts/auth-context"
import { useCoinBalance } from "~/hooks/use-coin-balance"
import { useLocale } from "~/hooks/use-locale"
import {
  DEFAULT_LOCALE,
  getLocaleConfig,
  type SupportedLocale,
} from "~/lib/i18n/locales"
import { toWorkPromotionSlotState } from "~/routes/($lang)._main.posts.$post._index/utils/work-promotion-slot"
import { LazyPurchasePremiumCoinsDialog as PurchasePremiumCoinsDialog } from "~/routes/($lang).settings.points/components/lazy-purchase-premium-coins-dialog"
import { getOriginalErrorMessage } from "~/lib/server-error-messages"

type Props = {
  workId: string
  ownerUserId: string
  /** 公開中の作品だけ宣伝できる */
  accessType?: string
  /** R18・R18G の作品は R18 の枠を使う */
  isSensitive?: boolean
}

const toDateTimeText = (unixSeconds: number, locale: SupportedLocale) =>
  new Date(unixSeconds * 1000).toLocaleString(
    getLocaleConfig(locale).intlLocale,
    {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Tokyo",
    },
  )

/**
 * 自分の作品をプレミアムコインで宣伝枠に出すボタン（プランがなくても使える）。
 * 今から 7 日間トップの「おすすめ作品」の先頭に PR の印付きで出る。枠は全年齢と R18 で 1 作品ずつ
 */
export function WorkPromotionButton(props: Props) {
  const { t: tl } = useLingui()
  const locale = useLocale()
  const authContext = useContext(AuthContext)
  const [isOpen, setIsOpen] = useState(false)
  const [isCoinPurchaseOpen, setIsCoinPurchaseOpen] = useState(false)
  const [loadStatus, { data, loading, refetch }] = useLazyQuery(
    workPromotionStatusQuery,
    { fetchPolicy: "network-only" },
  )
  const [purchase, { loading: isPurchasing }] = useMutation(
    purchaseWorkPromotionMutation,
  )

  if (authContext.userId !== props.ownerUserId) return null
  if (props.accessType !== undefined && props.accessType !== "PUBLIC") {
    return null
  }

  const slot = props.isSensitive ? "SENSITIVE" : "GENERAL"
  const priceCoins = data?.workPromotionPlan.priceCoins ?? 500
  const days = data?.workPromotionPlan.days ?? 7
  const state = toWorkPromotionSlotState({
    slot,
    workId: props.workId,
    activePromotions: data?.viewerActiveWorkPromotions ?? [],
  })
  const slotLabel = slot === "SENSITIVE" ? tl`R18 の枠` : tl`全年齢の枠`

  const onPurchase = async () => {
    try {
      const result = await purchase({
        variables: { input: { workId: props.workId } },
      })
      const endsAt = result.data?.purchaseWorkPromotion.endsAt
      const endsAtText = endsAt ? toDateTimeText(endsAt, locale) : null
      toast(
        endsAtText !== null
          ? tl`宣伝枠に出しました（${endsAtText} まで）`
          : tl`宣伝枠に出しました（${days}日後 まで）`,
      )
      setIsOpen(false)
    } catch (error) {
      const message = getOriginalErrorMessage(error)
      // コイン不足はサーバーのエラー文で見分ける（エラーのコードがないため）
      if (message.includes("プレミアムコインが足りません")) {
        setIsCoinPurchaseOpen(true)
        return
      }
      // サーバーのエラー文は日本語なので、ほかの言語では固定の文を出す
      toast(
        (locale === DEFAULT_LOCALE && message) || tl`宣伝枠に出せませんでした`,
      )
      void refetch()
    }
  }

  return (
    <>
      <Button
        variant="secondary"
        className="space-x-2"
        aria-label={tl`宣伝する`}
        onClick={() => {
          setIsOpen(true)
          void loadStatus()
        }}
      >
        <MegaphoneIcon width={16} />
        <p>{tl`宣伝する`}</p>
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{tl`この作品を宣伝する`}</DialogTitle>
            <DialogDescription>
              {tl`プレミアムコイン ${priceCoins.toLocaleString()} 枚で、今から${days}日間この作品を宣伝枠に出せます。プランに入っていなくても使えます。`}
            </DialogDescription>
          </DialogHeader>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>
              {tl`トップの「おすすめ作品」の一覧の先頭に、PR の印付きで表示されます`}
            </li>
            <li>
              {tl`作品ページに宣伝の帯と関連リンクへのボタン、一覧のサムネイルに PR のしるしが付きます`}
            </li>
            <li>
              {tl`宣伝できるのは全年齢と R18 でそれぞれ 1 作品ずつです。終わると次の作品を出せます`}
            </li>
          </ul>
          <WorkPromotionBalance />
          <p className="text-muted-foreground text-xs">
            {tl`無料コインは使えません。一度出すと取り消せず、コインは戻りません。`}
          </p>
          {loading ? (
            <div className="flex justify-center py-2">
              <Loader2Icon className="size-5 animate-spin" />
            </div>
          ) : state.kind === "THIS_WORK" ? (
            <p className="rounded-lg bg-muted p-3 text-sm">
              {tl`この作品は宣伝中です（${toDateTimeText(state.endsAt, locale)} まで）`}
            </p>
          ) : state.kind === "OTHER_WORK" ? (
            <p className="rounded-lg bg-muted p-3 text-sm">
              {tl`${slotLabel}は別の作品で使っています（${toDateTimeText(state.endsAt, locale)} まで）。終わってから出せます`}
            </p>
          ) : (
            <Button
              className="h-11 w-full gap-1.5 rounded-full font-bold"
              disabled={isPurchasing}
              onClick={() => void onPurchase()}
            >
              {isPurchasing ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : (
                <>
                  <PremiumCoinIcon className="size-5" />
                  {tl`${priceCoins.toLocaleString()}枚で${days}日間宣伝する`}
                </>
              )}
            </Button>
          )}
        </DialogContent>
      </Dialog>
      {isCoinPurchaseOpen && (
        <WorkPromotionCoinPurchase
          onClose={() => setIsCoinPurchaseOpen(false)}
        />
      )}
    </>
  )
}

/** ダイアログを開いたときだけ残高を読む */
function WorkPromotionBalance() {
  const { t } = useLingui()
  const { balance } = useCoinBalance()
  if (balance === null) return null
  return (
    <p className="flex items-center gap-1 text-sm">
      <PremiumCoinIcon className="size-4" />
      {t`プレミアムコインの残り ${balance.premiumCoinsBalance.toLocaleString()} 枚`}
    </p>
  )
}

/** 足りないときのコイン購入（開くときだけ残高を読む） */
function WorkPromotionCoinPurchase(props: { onClose: () => void }) {
  const { balance } = useCoinBalance()
  return (
    <PurchasePremiumCoinsDialog
      currentBalance={balance?.premiumCoinsBalance ?? 0}
      open
      onOpenChange={(open) => {
        if (!open) props.onClose()
      }}
      hideTrigger
    />
  )
}

const workPromotionStatusQuery = graphql(
  `query WorkPromotionStatus {
    workPromotionPlan {
      priceCoins
      days
    }
    viewerActiveWorkPromotions {
      slot
      workId
      endsAt
      isPurchased
    }
  }`,
)

const purchaseWorkPromotionMutation = graphql(
  `mutation PurchaseWorkPromotion($input: PurchaseWorkPromotionInput!) {
    purchaseWorkPromotion(input: $input) {
      slot
      workId
      endsAt
    }
  }`,
)
