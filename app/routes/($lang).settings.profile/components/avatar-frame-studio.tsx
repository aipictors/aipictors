import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useMutation } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import {
  Check,
  ChevronRight,
  Crown,
  Dices,
  Loader2Icon,
  Lock,
  Sparkles,
} from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "sonner"
import type { GachaRarity } from "~/components/gacha/gacha-direction"
import { GACHA_PRIZES } from "~/components/gacha/gacha-prizes"
import { PremiumCoinIcon } from "~/components/premium-coin-icon"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog"
import { UserAvatarWithFrame } from "~/components/user/user-avatar-with-frame"
import { useCoinBalance } from "~/hooks/use-coin-balance"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { FrameRarityFilter } from "~/routes/($lang).settings.profile/components/frame-rarity-filter"
import { trackGrowthEvent } from "~/utils/track-growth-event"
import {
  filterUserAvatarFrames,
  isPlanExclusiveUserAvatarFrame,
  isSpecialUserAvatarFrame,
  toUserAvatarFrameAccess,
  toUserAvatarFrameCategory,
  toUserAvatarFramePassLabel,
  USER_AVATAR_FRAME_CATEGORIES,
  type UserAvatarFrameCategory,
  type UserAvatarFrameKindFilter,
  type UserAvatarFramePassType,
  type UserAvatarFramePresentation,
} from "~/utils/user-avatar-frame"

/** ガチャのアイコン枠の slug → レアリティ（ガチャ以外の枠にはレアリティがない） */
const GACHA_ICON_FRAME_RARITY = new Map<string, GachaRarity>(
  GACHA_PRIZES.filter((prize) => prize.kind === "ICON_FRAME").map((prize) => [
    prize.slug,
    prize.rarity,
  ]),
)

type AvatarFrameItem = UserAvatarFramePresentation & {
  id: string
  slug: string
  name: string
  description?: string | null
  requiredPassType: string
  priceCoins?: number | null
  /** プレミアムコインだけで買える（無料コインは使えない） */
  isPremiumCoinsOnly?: boolean | null
}

type Props = {
  frames: AvatarFrameItem[]
  ownedFrameIds: string[]
  /** 今プロフィールに設定している枠 */
  appliedFrameId: string | null
  appliedFrame: AvatarFrameItem | null
  iconUrl?: string | null
  userName: string
  currentPassType: UserAvatarFramePassType
  onApplied: (frameId: string | null) => void
}

/**
 * プロフィールのアイコン枠の欄。今の枠と「枠を選ぶ」ボタンだけを出す
 */
export function AvatarFrameStudio(props: Props) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)

  const isHiddenByPlan =
    props.appliedFrame !== null &&
    toUserAvatarFrameAccess(props.appliedFrame, {
      currentPassType: props.currentPassType,
      ownedFrameIds: props.ownedFrameIds,
    }) === "NEEDS_PLAN"

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <div className="flex items-center gap-4">
        <span className="flex size-20 shrink-0 items-center justify-center">
          <UserAvatarWithFrame
            alt=""
            frame={props.appliedFrame}
            isDecorationAnimated
            sizeClassName="size-14"
            src={props.iconUrl}
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-sm">
            {props.appliedFrame?.name ?? t`枠なし`}
          </p>
          {isHiddenByPlan && (
            <p className="text-amber-600 text-xs leading-5 dark:text-amber-400">
              {t`今のプランでは表示されていません`}
            </p>
          )}
          <DialogTrigger asChild>
            <Button className="mt-1.5 h-10" variant="secondary">
              <Sparkles className="mr-2 size-4" />
              {t`枠を選ぶ`}
            </Button>
          </DialogTrigger>
        </div>
      </div>
      <DialogContent className="top-0 flex h-dvh max-h-dvh w-full max-w-none flex-col gap-0 overflow-hidden p-0 sm:top-[50%] sm:h-[88dvh] sm:max-h-[88dvh] sm:w-[calc(100%-2rem)] sm:max-w-5xl sm:rounded-xl">
        {isOpen && <StudioBody {...props} onClose={() => setIsOpen(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function StudioBody(props: Props & { onClose: () => void }) {
  const { t: tl, i18n } = useLingui()
  const coins = useCoinBalance()
  const [previewId, setPreviewId] = useState<string | null>(
    props.appliedFrameId,
  )
  const [kind, setKind] = useState<UserAvatarFrameKindFilter>("ALL")
  const [category, setCategory] = useState<UserAvatarFrameCategory>("all")
  // ガチャの枠だけをレアリティで絞る（null: 絞らない）
  const [rarity, setRarity] = useState<GachaRarity | null>(null)
  const [isDarkPreview, setIsDarkPreview] = useState(false)
  const [isConfirming, setIsConfirming] = useState(false)
  const [localOwnedIds, setLocalOwnedIds] = useState<string[]>([])
  const [spentCoins, setSpentCoins] = useState(0)
  const [spentPremiumCoins, setSpentPremiumCoins] = useState(0)

  const [purchase, { loading: isPurchasing }] = useMutation(
    purchaseUserAvatarFrameMutation,
  )
  const [applySetting, { loading: isApplying }] = useMutation(
    applyAvatarFrameMutation,
  )

  const ownedFrameIds = useMemo(
    () => [...props.ownedFrameIds, ...localOwnedIds],
    [props.ownedFrameIds, localOwnedIds],
  )
  const accessContext = {
    currentPassType: props.currentPassType,
    ownedFrameIds,
  }

  const previewFrame =
    props.frames.find((frame) => frame.id === previewId) ?? null
  const previewAccess =
    previewFrame === null
      ? "AVAILABLE"
      : toUserAvatarFrameAccess(previewFrame, accessContext)

  const kindFiltered = useMemo(
    () =>
      filterUserAvatarFrames(props.frames, {
        kind,
        category: "all",
        currentPassType: props.currentPassType,
        ownedFrameIds,
      }),
    [props.frames, kind, props.currentPassType, ownedFrameIds],
  )
  const gachaRarities = kindFiltered.flatMap((frame) => {
    const value = GACHA_ICON_FRAME_RARITY.get(frame.slug)
    return value ? [value] : []
  })
  const visibleFrames =
    rarity !== null
      ? kindFiltered.filter(
          (frame) => GACHA_ICON_FRAME_RARITY.get(frame.slug) === rarity,
        )
      : category === "all"
        ? kindFiltered
        : kindFiltered.filter(
            (frame) => toUserAvatarFrameCategory(frame.slug) === category,
          )
  // 「すべて」では、スペシャル・プラン限定の枠を先頭にまとめて見出しを付ける
  const isGrouped = category === "all" && rarity === null
  const specialFrames = isGrouped
    ? visibleFrames.filter((frame) => isSpecialUserAvatarFrame(frame.slug))
    : []
  const planFrames = isGrouped
    ? visibleFrames.filter((frame) =>
        isPlanExclusiveUserAvatarFrame(frame.slug),
      )
    : []
  const otherFrames = isGrouped
    ? visibleFrames.filter(
        (frame) =>
          !isPlanExclusiveUserAvatarFrame(frame.slug) &&
          !isSpecialUserAvatarFrame(frame.slug),
      )
    : visibleFrames
  const requiredPlanLabel = toUserAvatarFramePassLabel(
    previewFrame?.requiredPassType as UserAvatarFramePassType,
  )
  const categories = USER_AVATAR_FRAME_CATEGORIES.filter(
    (item) =>
      item.key === "all" ||
      kindFiltered.some(
        (frame) => toUserAvatarFrameCategory(frame.slug) === item.key,
      ),
  )

  const balance =
    coins.balance === null
      ? null
      : Math.max(
          0,
          coins.balance.freeCoinsBalance +
            coins.balance.premiumCoinsBalance -
            spentCoins,
        )
  // スペシャルの枠はプレミアムコインだけで払うので、プレミアムコインの残りだけで比べる
  const isPremiumOnly = previewFrame?.isPremiumCoinsOnly === true
  const premiumBalance =
    coins.balance === null
      ? null
      : Math.max(0, coins.balance.premiumCoinsBalance - spentPremiumCoins)
  const payableBalance = isPremiumOnly ? premiumBalance : balance
  const price = previewFrame?.priceCoins ?? 0
  const isAffordable = payableBalance !== null && payableBalance >= price

  const selectPreview = (frameId: string | null) => {
    setPreviewId(frameId)
    setIsConfirming(false)
  }

  const apply = async (frameId: string | null) => {
    try {
      await applySetting({
        variables: { input: { selectedUserAvatarFrameId: frameId } },
        refetchQueries: ["ProfileAvatarFrameSettings"],
        awaitRefetchQueries: true,
      })
      props.onApplied(frameId)
      toast.success(tl`アイコン枠を変更しました`)
      return true
    } catch {
      toast.error(tl`変更できませんでした`)
      return false
    }
  }

  const buyAndApply = async () => {
    if (previewFrame === null) return
    try {
      await purchase({
        variables: { input: { frameId: previewFrame.id } },
      })
    } catch (error) {
      toast.error(
        toDisplayErrorMessage(error, tl`購入できませんでした`),
      )
      return
    }
    setLocalOwnedIds((current) => [...current, previewFrame.id])
    setSpentCoins((current) => current + price)
    if (isPremiumOnly) setSpentPremiumCoins((current) => current + price)
    setIsConfirming(false)
    toast.success(tl`「${previewFrame.name}」を購入しました`)
    await apply(previewFrame.id)
  }

  const isBusy = isPurchasing || isApplying
  const isApplied = previewId === props.appliedFrameId

  const kinds: { key: UserAvatarFrameKindFilter; label: string }[] = [
    { key: "ALL", label: tl`すべて` },
    { key: "SUBSCRIPTION", label: tl`サブスク` },
    { key: "COIN", label: tl`コイン` },
    { key: "OWNED", label: tl`使える枠` },
  ]

  return (
    <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
      {/* 試着: スマホは上、PC は左に固定 */}
      <section
        className={cn(
          "flex shrink-0 items-center gap-4 border-b p-3 pr-12 transition-colors sm:w-80 sm:flex-col sm:justify-center sm:gap-5 sm:border-r sm:border-b-0 sm:p-6",
          isDarkPreview ? "bg-[#1b1d23] text-white" : "bg-muted/40",
        )}
      >
        <span className="flex size-28 shrink-0 items-center justify-center sm:size-52">
          <UserAvatarWithFrame
            alt=""
            frame={previewFrame}
            isDecorationAnimated
            sizeClassName="size-[72px] sm:size-36"
            src={props.iconUrl}
          />
        </span>
        <div className="min-w-0 flex-1 sm:w-full sm:flex-none sm:text-center">
          <DialogTitle className="truncate text-base">
            {previewFrame?.name ?? tl`枠なし`}
          </DialogTitle>
          <DialogDescription
            className={cn(
              "line-clamp-2 text-xs leading-5",
              isDarkPreview && "text-white/70",
            )}
          >
            {previewFrame?.description ?? tl`アイコンをそのまま表示します`}
          </DialogDescription>
          {isPremiumOnly && (
            <PremiumOnlyLabel className="mt-1.5 sm:justify-center" />
          )}
          {/* コメント欄など、小さく出たときの見え方 */}
          <div className="mt-2 flex items-center gap-2 sm:justify-center">
            <span className="flex size-10 shrink-0 items-center justify-center">
              <UserAvatarWithFrame
                alt=""
                frame={previewFrame}
                isAnimated={false}
                sizeClassName="size-7"
                src={props.iconUrl}
              />
            </span>
            <span className="min-w-0 truncate font-medium text-xs">
              {props.userName}
            </span>
            <button
              type="button"
              aria-pressed={isDarkPreview}
              onClick={() => setIsDarkPreview((value) => !value)}
              className={cn(
                "ml-auto h-8 shrink-0 rounded-full border px-2.5 text-xs sm:ml-1",
                isDarkPreview && "border-white/30",
              )}
            >
              {isDarkPreview ? tl`明るい背景` : tl`暗い背景`}
            </button>
          </div>
        </div>
      </section>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="shrink-0 space-y-2 border-b p-3 sm:pr-12">
          <div
            className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1"
            role="group"
            aria-label={tl`枠の種類`}
          >
            {kinds.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={kind === item.key}
                onClick={() => {
                  setKind(item.key)
                  setCategory("all")
                  setRarity(null)
                }}
                className={cn(
                  "h-9 rounded-md text-sm transition-colors",
                  kind === item.key
                    ? "bg-background font-medium shadow-xs"
                    : "text-muted-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div
            className="-mx-1 flex gap-1 overflow-x-auto px-1 sm:flex-wrap sm:overflow-visible"
            role="group"
            aria-label={tl`枠の分類`}
          >
            {categories.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={category === item.key && rarity === null}
                onClick={() => {
                  setCategory(item.key)
                  setRarity(null)
                }}
                className={cn(
                  "h-8 shrink-0 rounded-full px-3 text-xs transition-colors",
                  category === item.key && rarity === null
                    ? "bg-foreground font-medium text-background"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                {i18n._(item.label)}
              </button>
            ))}
          </div>
          {/* ガチャの枠を持っているときだけ。ガチャ以外の枠にはレアリティがない */}
          {gachaRarities.length > 0 && (
            <FrameRarityFilter
              rarities={gachaRarities}
              value={rarity}
              onChange={(value) => {
                setRarity(value)
                setCategory("all")
              }}
            />
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
          {specialFrames.length > 0 && (
            <section className="mb-4">
              <h3 className="mb-2 flex flex-wrap items-baseline gap-x-2 font-medium text-sm">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="size-3.5 text-amber-500" />
                  {tl`スペシャル`}
                </span>
                <span className="font-normal text-muted-foreground text-xs">
                  {tl`プレミアムコイン限定。いちばん豪華な枠です`}
                </span>
              </h3>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
                {specialFrames.map((frame) => (
                  <FrameTile
                    key={frame.id}
                    badge={<FrameBadge frame={frame} {...accessContext} />}
                    isApplied={props.appliedFrameId === frame.id}
                    isPreview={previewId === frame.id}
                    label={frame.name}
                    onSelect={() => selectPreview(frame.id)}
                  >
                    <UserAvatarWithFrame
                      alt=""
                      frame={frame}
                      isAnimated={false}
                      sizeClassName="size-14"
                      src={props.iconUrl}
                    />
                  </FrameTile>
                ))}
              </div>
              {planFrames.length === 0 && (
                <h3 className="mt-4 font-medium text-sm">{tl`そのほかの枠`}</h3>
              )}
            </section>
          )}
          {planFrames.length > 0 && (
            <section className="mb-4">
              <h3 className="mb-2 flex flex-wrap items-baseline gap-x-2 font-medium text-sm">
                <span className="inline-flex items-center gap-1">
                  <Crown className="size-3.5 text-amber-500" />
                  {tl`プラン限定`}
                </span>
                <span className="font-normal text-muted-foreground text-xs">
                  {tl`プランが上がるほど、豪華な枠を選べます`}
                </span>
              </h3>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
                {planFrames.map((frame) => (
                  <FrameTile
                    key={frame.id}
                    badge={<FrameBadge frame={frame} {...accessContext} />}
                    isApplied={props.appliedFrameId === frame.id}
                    isPreview={previewId === frame.id}
                    label={frame.name}
                    onSelect={() => selectPreview(frame.id)}
                  >
                    <UserAvatarWithFrame
                      alt=""
                      frame={frame}
                      isAnimated={false}
                      sizeClassName="size-14"
                      src={props.iconUrl}
                    />
                  </FrameTile>
                ))}
              </div>
              <h3 className="mt-4 font-medium text-sm">{tl`そのほかの枠`}</h3>
            </section>
          )}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
            {kind !== "COIN" && kind !== "SUBSCRIPTION" && isGrouped && (
              <FrameTile
                isApplied={props.appliedFrameId === null}
                isPreview={previewId === null}
                label={tl`枠なし`}
                onSelect={() => selectPreview(null)}
              >
                <UserAvatarWithFrame
                  alt=""
                  sizeClassName="size-14"
                  src={props.iconUrl}
                />
              </FrameTile>
            )}
            {otherFrames.map((frame) => (
              <FrameTile
                key={frame.id}
                badge={<FrameBadge frame={frame} {...accessContext} />}
                isApplied={props.appliedFrameId === frame.id}
                isPreview={previewId === frame.id}
                label={frame.name}
                onSelect={() => selectPreview(frame.id)}
              >
                <UserAvatarWithFrame
                  alt=""
                  frame={frame}
                  isAnimated={false}
                  sizeClassName="size-14"
                  src={props.iconUrl}
                />
              </FrameTile>
            ))}
          </div>
          {visibleFrames.length === 0 &&
            (kind !== "ALL" || rarity !== null) && (
              <p className="py-12 text-center text-muted-foreground text-sm">
                {kind === "OWNED"
                  ? tl`使える枠はまだありません。気になる枠を押すと試着できます`
                  : tl`該当する枠はありません`}
              </p>
            )}
          {/* ガチャ限定の枠への入口（一覧の最後に 1 行だけ） */}
          {kind === "ALL" && (
            <Link
              to="/gacha"
              onClick={() =>
                trackGrowthEvent("gacha_nav_click", "avatar_frame_studio")
              }
              className="mt-4 flex items-center gap-2 rounded-lg border border-dashed px-3 py-2.5 text-muted-foreground text-xs transition-colors hover:bg-muted"
            >
              <Dices className="size-4 shrink-0 text-violet-500" />
              <span className="min-w-0 flex-1">
                {tl`ガチャでしか手に入らない枠もあります`}
              </span>
              <span className="shrink-0 font-medium text-foreground">
                {tl`スペシャル枠ガチャ`}
              </span>
              <ChevronRight className="size-3.5 shrink-0" />
            </Link>
          )}
        </div>

        {/* 操作はいつも同じ場所に出す */}
        <div className="shrink-0 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {isApplied ? (
            <Button
              className="h-11 w-full"
              onClick={props.onClose}
              variant="secondary"
            >
              <Check className="mr-2 size-4" />
              {tl`使用中です。閉じる`}
            </Button>
          ) : previewAccess === "AVAILABLE" ? (
            <Button
              className="h-11 w-full"
              disabled={isBusy}
              onClick={() => void apply(previewId)}
            >
              {isBusy && <Loader2Icon className="mr-2 size-4 animate-spin" />}
              {previewFrame === null ? tl`枠をはずす` : tl`この枠にする`}
            </Button>
          ) : previewAccess === "NEEDS_PLAN" ? (
            <Button asChild className="h-11 w-full">
              <Link
                to="/plus"
                onClick={() =>
                  trackGrowthEvent("frame_plan_click", requiredPlanLabel)
                }
              >
                <Crown className="mr-2 size-4" />
                {tl`${requiredPlanLabel} プランで使えます。プランを見る`}
              </Link>
            </Button>
          ) : payableBalance !== null && !isAffordable ? (
            <div className="space-y-2">
              <p className="text-center text-muted-foreground text-xs">
                {isPremiumOnly
                  ? tl`プレミアムコインがあと ${(price - payableBalance).toLocaleString()} 枚足りません（保有 ${payableBalance.toLocaleString()}）。無料コインでは買えません`
                  : tl`あと ${(price - payableBalance).toLocaleString()} コイン足りません（保有 ${payableBalance.toLocaleString()}）`}
              </p>
              <Button asChild className="h-11 w-full" variant="secondary">
                <Link to="/settings/points">
                  {isPremiumOnly
                    ? tl`プレミアムコインを買う`
                    : tl`コインを増やす`}
                </Link>
              </Button>
            </div>
          ) : isConfirming ? (
            <div className="space-y-2">
              <p className="text-center text-sm tabular-nums">
                {isPremiumOnly
                  ? tl`プレミアムコイン ${(payableBalance ?? 0).toLocaleString()} → ${((payableBalance ?? 0) - price).toLocaleString()} 枚。無料コインは使いません。ずっと使えます`
                  : tl`${(balance ?? 0).toLocaleString()} → ${((balance ?? 0) - price).toLocaleString()} コイン。ずっと使えます`}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  className="h-11"
                  disabled={isBusy}
                  onClick={() => setIsConfirming(false)}
                  variant="secondary"
                >
                  {tl`やめる`}
                </Button>
                <Button
                  className="h-11"
                  disabled={isBusy}
                  onClick={() => void buyAndApply()}
                >
                  {isBusy && (
                    <Loader2Icon className="mr-2 size-4 animate-spin" />
                  )}
                  {tl`購入する`}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              className="h-11 w-full"
              disabled={payableBalance === null}
              onClick={() => setIsConfirming(true)}
            >
              <PremiumCoinIcon className="mr-2 size-4" />
              {isPremiumOnly
                ? tl`プレミアムコイン ${price.toLocaleString()} 枚で購入`
                : tl`${price.toLocaleString()} コインで購入`}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

function FrameBadge(props: {
  frame: AvatarFrameItem
  currentPassType: UserAvatarFramePassType
  ownedFrameIds: string[]
}) {
  const { t } = useLingui()
  const access = toUserAvatarFrameAccess(props.frame, props)
  const gachaRarity = GACHA_ICON_FRAME_RARITY.get(props.frame.slug)

  if (gachaRarity) {
    return <span className="font-bold text-foreground">{gachaRarity}</span>
  }

  if (typeof props.frame.priceCoins === "number") {
    return access === "AVAILABLE" ? (
      <span className="text-emerald-600 dark:text-emerald-400">
        {t`購入済み`}
      </span>
    ) : (
      <span
        className={cn(
          "inline-flex items-center gap-0.5 tabular-nums",
          props.frame.isPremiumCoinsOnly &&
            "font-medium text-amber-600 dark:text-amber-400",
        )}
      >
        <PremiumCoinIcon className="size-2.5" />
        {props.frame.priceCoins.toLocaleString()}
        {props.frame.isPremiumCoinsOnly && t` 限定`}
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-0.5">
      {access === "AVAILABLE" ? (
        <Crown className="size-2.5" />
      ) : (
        <Lock className="size-2.5" />
      )}
      {toUserAvatarFramePassLabel(
        props.frame.requiredPassType as UserAvatarFramePassType,
      )}
    </span>
  )
}

/** 「プレミアムコイン限定」の印 */
function PremiumOnlyLabel(props: { className?: string }) {
  const { t } = useLingui()
  return (
    <p
      className={cn(
        "flex items-center gap-1 font-medium text-amber-600 text-xs dark:text-amber-400",
        props.className,
      )}
    >
      <PremiumCoinIcon className="size-3.5" />
      {t`プレミアムコイン限定（無料コインは使えません）`}
    </p>
  )
}

function FrameTile(props: {
  label: string
  badge?: React.ReactNode
  isPreview: boolean
  isApplied: boolean
  onSelect: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={props.isPreview}
      onClick={props.onSelect}
      className={cn(
        "relative flex flex-col items-center gap-1 overflow-hidden rounded-xl border px-1 pt-5 pb-2 text-center transition-colors",
        props.isPreview
          ? "border-primary bg-primary/5 ring-2 ring-primary/40"
          : "hover:bg-muted/60",
      )}
    >
      {props.badge && (
        <span className="absolute top-1 left-1 z-10 rounded bg-background/90 px-1 py-0.5 text-[10px] text-muted-foreground leading-3">
          {props.badge}
        </span>
      )}
      {props.isApplied && (
        <span className="absolute top-1 right-1 z-10 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Check className="size-3" />
        </span>
      )}
      {/* 装飾がアイコンの外にはみ出すぶんの余白 */}
      <span className="flex size-[84px] items-center justify-center">
        {props.children}
      </span>
      <span className="line-clamp-2 min-h-8 text-xs leading-4">
        {props.label}
      </span>
    </button>
  )
}

const purchaseUserAvatarFrameMutation = graphql(
  `mutation PurchaseUserAvatarFrame($input: PurchaseUserAvatarFrameInput!) {
    purchaseUserAvatarFrame(input: $input)
  }`,
)

const applyAvatarFrameMutation = graphql(
  `mutation ApplyUserAvatarFrame($input: UpdateUserSettingInput!) {
    updateUserSetting(input: $input) {
      id
      selectedUserAvatarFrame {
        id
      }
    }
  }`,
)
