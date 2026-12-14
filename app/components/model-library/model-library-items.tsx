import {
  CheckIcon,
  ExternalLinkIcon,
  ImageOffIcon,
  MinusCircleIcon,
  MoreHorizontalIcon,
  PencilIcon,
  StarIcon,
  TimerIcon,
  Trash2Icon,
  UploadIcon,
  WandSparklesIcon,
} from "lucide-react"
import { CoinIcon } from "~/components/coin-icon"
import { KindIcon } from "~/components/model-library/model-library-kind-help"
import type { ModelLibraryItem } from "~/components/model-library/model-library-types"
import { formatLibraryDate } from "~/components/model-library/model-library-utils"
import { Button } from "~/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { Skeleton } from "~/components/ui/skeleton"
import {
  UserModelRatingBadge,
  UserModelVersionBadge,
  UserModelPrivateBadge,
  UserModelStatusBadge,
} from "~/components/user-models/user-model-badges"
import { useR18Allowed } from "~/hooks/use-r18-allowed"
import { Link } from "~/lib/app/locale-router"
import { isSensitiveUserModelRating } from "~/lib/user-models/constants"
import { formatBytes, formatCount } from "~/lib/user-models/generation"
import { cn } from "~/lib/utils"
import { Trans, useLingui } from "@lingui/react/macro"
import { getGenerationModelSeconds } from "~/routes/($lang).generation._index/utils/generation-model-seconds"
import { getGenerationModelCoinMultiplier } from "~/routes/($lang).generation._index/utils/generation-submit-coin"

export type ModelLibraryItemActions = {
  /**
   * 生成に使う（LoRA は選択中なら外す）。生成に使えないときは undefined
   */
  onUse?(item: ModelLibraryItem): void
  onEdit(item: ModelLibraryItem): void
  onDelete(item: ModelLibraryItem): void
  onToggleFavorite?(item: ModelLibraryItem): void
  /**
   * 星（お気に入り）を出せるか。ログインしていないときなどは出さない
   */
  canToggleFavorite?(item: ModelLibraryItem): boolean
  /**
   * 一覧で選んだ（フォーカスした）モデル。PC では右のパネルに詳細を出す
   */
  onPreview?(item: ModelLibraryItem): void
  /**
   * 右のパネルに詳細を出しているモデルの key
   */
  previewKey?: string | null
  isSelected(item: ModelLibraryItem): boolean
  /**
   * 公開ページを別タブで開く（ダイアログ内）
   */
  openInNewTab: boolean
  /**
   * 今のモデルで効くか（効かない LoRA に印を付ける）
   */
  isUsableWithCurrentModel?(item: ModelLibraryItem): boolean | null
}

/**
 * 今のモデルで効かない LoRA の印
 */
function UnusableMark(props: { className?: string }) {
  const { t } = useLingui()
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md bg-amber-500 px-1.5 py-0.5 font-medium text-[10px] text-white leading-none",
        props.className
      )}
      title={t`種類の違うモデルを選んでいるため、このLoRAは効きません`}
    >
      {t`今のモデルでは効きません`}
    </span>
  )
}

export const libraryItemHref = (item: ModelLibraryItem): string | null => {
  if (item.userModel) return `/models/u/${item.userModel.id}`
  if (item.officialCheckpoint) return `/models/${item.officialCheckpoint.id}`
  if (item.officialLora) {
    return `/models/lora/${encodeURIComponent(item.officialLora.name)}`
  }
  return null
}

/**
 * チェックポイントの 1 枚のコインとおおよその生成時間（時間のかかるモデルほどコインが多い目安）。
 * LoRA・Gemini・FLUX など目安を出さないものは null
 */
export const toLibraryItemGenerationCost = (
  item: ModelLibraryItem
): { coins: number; seconds: number } | null => {
  if (item.kind !== "CHECKPOINT") return null
  const modelName = item.officialCheckpoint?.name ?? null
  const userCheckpointBaseModel = item.userModel ? item.baseModel : null
  const seconds = getGenerationModelSeconds({
    modelName,
    modelType: item.officialCheckpoint
      ? item.officialCheckpoint.type
      : item.baseModel === "SD1.5"
      ? "SD1"
      : "SDXL",
    userCheckpointBaseModel,
  })
  if (seconds === null) return null
  const coins =
    10 *
    getGenerationModelCoinMultiplier({ modelName, userCheckpointBaseModel })
  return { coins, seconds }
}

/**
 * 1 枚のコインと生成時間の目安。スマホの細いカードでも切れないよう、1 行を使って折り返せるようにする。
 * 時間は生成そのものの目安で、待ち人数による待ち時間は別（一覧の説明にも書く）
 */
function GenerationCostText(props: {
  item: ModelLibraryItem
  className?: string
}) {
  const { t } = useLingui()
  const cost = toLibraryItemGenerationCost(props.item)
  if (cost === null) return null
  const { coins, seconds } = cost
  return (
    <span
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-0.5 text-muted-foreground text-xs tabular-nums",
        props.className
      )}
      title={t`生成時間は1枚の目安です（待ち人数による待ち時間は含みません）`}
    >
      <span className="inline-flex items-center gap-0.5 font-medium text-sky-600 dark:text-sky-400">
        <CoinIcon className="size-3.5 shrink-0" />
        {t`${coins}コイン`}
      </span>
      <span className="inline-flex items-center gap-0.5">
        <TimerIcon className="size-3.5 shrink-0" />
        {t`生成 約${seconds}秒`}
      </span>
    </span>
  )
}

export const canUseLibraryItem = (item: ModelLibraryItem): boolean => {
  if (item.userModel) return item.userModel.status === "READY"
  return true
}

function ModelKindLabel(props: {
  kind: ModelLibraryItem["kind"]
  className?: string
}) {
  const { t } = useLingui()
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-muted-foreground text-xs",
        props.className
      )}
    >
      <KindIcon
        kind={props.kind}
        className={cn(
          "size-3.5",
          props.kind === "LORA" ? "text-violet-500" : "text-sky-500"
        )}
      />
      {props.kind === "LORA" ? "LoRA" : t`チェックポイント`}
    </span>
  )
}

function Thumbnail(props: { item: ModelLibraryItem; className?: string }) {
  // みんなのモデルの R-18 / R-18G のサムネイルは、R-18 表示のときだけそのまま出す
  const isR18Allowed = useR18Allowed()
  const isBlurred =
    props.item.userModel !== null &&
    isSensitiveUserModelRating(props.item.userModel.rating) &&
    !isR18Allowed
  return (
    <span
      className={cn(
        "relative block shrink-0 overflow-hidden bg-muted",
        props.className
      )}
    >
      {props.item.thumbnailUrl ? (
        <img
          src={props.item.thumbnailUrl}
          alt=""
          loading="lazy"
          draggable={false}
          className={cn(
            "size-full object-cover",
            isBlurred && "scale-110 blur-lg"
          )}
        />
      ) : (
        <span className="flex size-full items-center justify-center text-muted-foreground/60">
          <ImageOffIcon className="size-1/3 max-h-8 max-w-8" />
        </span>
      )}
    </span>
  )
}

function ItemMenu(props: {
  item: ModelLibraryItem
  actions: ModelLibraryItemActions
  className?: string
}) {
  const { t } = useLingui()
  const { item, actions } = props
  const href = libraryItemHref(item)
  const isSelected = actions.isSelected(item)
  const canUse = actions.onUse !== undefined && canUseLibraryItem(item)
  const linkProps = actions.openInNewTab
    ? { target: "_blank", rel: "noreferrer" }
    : {}

  const itemName = item.name

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          className={cn("size-8 shrink-0 rounded-full", props.className)}
          aria-label={t`${itemName}の操作`}
          onClick={(event) => event.stopPropagation()}
        >
          <MoreHorizontalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="z-[100] w-48"
        onClick={(event) => event.stopPropagation()}
      >
        {canUse && (
          <DropdownMenuItem onSelect={() => actions.onUse?.(item)}>
            {isSelected && item.kind === "LORA" ? (
              <MinusCircleIcon className="mr-2 size-4" />
            ) : (
              <WandSparklesIcon className="mr-2 size-4" />
            )}
            {isSelected && item.kind === "LORA"
              ? t`LoRA から外す`
              : t`生成に使う`}
          </DropdownMenuItem>
        )}
        {item.isOwn &&
          item.userModel?.status === "UPLOADING" &&
          !item.userModel.importStatus && (
            <DropdownMenuItem asChild>
              <Link to="/models/upload" {...linkProps}>
                <UploadIcon className="mr-2 size-4" />
                {t`アップロードを再開`}
              </Link>
            </DropdownMenuItem>
          )}
        {item.isOwn && (
          <DropdownMenuItem onSelect={() => actions.onEdit(item)}>
            <PencilIcon className="mr-2 size-4" />
            {t`編集`}
          </DropdownMenuItem>
        )}
        {actions.onToggleFavorite &&
          actions.canToggleFavorite?.(item) !== false && (
            <DropdownMenuItem onSelect={() => actions.onToggleFavorite?.(item)}>
              <StarIcon
                className={cn(
                  "mr-2 size-4",
                  item.isFavorite && "fill-amber-400 text-amber-400"
                )}
              />
              {item.isFavorite ? t`お気に入りから外す` : t`お気に入りに追加`}
            </DropdownMenuItem>
          )}
        {href && (
          <DropdownMenuItem asChild>
            <Link to={href} {...linkProps}>
              <ExternalLinkIcon className="mr-2 size-4" />
              {t`公開ページを開く`}
            </Link>
          </DropdownMenuItem>
        )}
        {/* 登録を終えたモデルは削除できない（アップロード中のものだけ中止できる） */}
        {item.isOwn && item.userModel?.status === "UPLOADING" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => actions.onDelete(item)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2Icon className="mr-2 size-4" />
              {t`削除`}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type ItemProps = {
  item: ModelLibraryItem
  actions: ModelLibraryItemActions
  onActivate(item: ModelLibraryItem): void
}

function SelectedMark(props: { className?: string }) {
  return (
    <span
      className={cn(
        "flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm ring-2 ring-background",
        props.className
      )}
    >
      <CheckIcon className="size-3.5" strokeWidth={3} />
    </span>
  )
}

/**
 * サムネイルの右下の星（お気に入りの追加・解除。押した状態は塗りつぶし）
 */
export function FavoriteStarButton(props: {
  item: ModelLibraryItem
  actions: ModelLibraryItemActions
  className?: string
  variant?: "overlay" | "plain"
}) {
  const { t } = useLingui()
  const { item, actions } = props
  if (
    !actions.onToggleFavorite ||
    actions.canToggleFavorite?.(item) === false
  ) {
    return null
  }
  const itemName = item.name
  const label = item.isFavorite
    ? t`${itemName}をお気に入りから外す`
    : t`${itemName}をお気に入りに追加`
  return (
    <button
      type="button"
      aria-label={label}
      title={item.isFavorite ? t`お気に入りから外す` : t`お気に入りに追加`}
      aria-pressed={item.isFavorite}
      data-testid="model-library-favorite-star"
      onClick={(event) => {
        event.stopPropagation()
        actions.onToggleFavorite?.(item)
      }}
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        props.variant === "plain"
          ? "text-muted-foreground hover:bg-muted"
          : "bg-black/45 text-white backdrop-blur-sm hover:bg-black/65",
        props.className
      )}
    >
      <StarIcon
        className={cn(
          "size-4",
          item.isFavorite && "fill-amber-400 text-amber-400"
        )}
      />
    </button>
  )
}

/**
 * グリッド表示のカード
 */
export function ModelLibraryGridItem(props: ItemProps) {
  const { item, actions } = props
  const isSelected = actions.isSelected(item)
  const isUnavailable = item.userModel !== null && !canUseLibraryItem(item)

  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border bg-card transition-colors",
        isSelected
          ? "border-primary ring-1 ring-primary"
          : actions.previewKey === item.key
          ? "border-foreground/40 bg-muted/40 ring-1 ring-foreground/20"
          : "hover:border-foreground/20 hover:bg-muted/30"
      )}
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => props.onActivate(item)}
          onFocus={() => actions.onPreview?.(item)}
          className="relative block w-full text-left focus-visible:outline-none"
          aria-pressed={isSelected}
          aria-label={item.name}
        >
          <Thumbnail
            item={item}
            className={cn(
              "aspect-square w-full",
              isUnavailable && "opacity-50"
            )}
          />
          <span className="absolute bottom-2 left-2 flex flex-wrap items-center gap-1">
            {item.baseLabel && (
              <span className="inline-flex items-center rounded-md bg-black/55 px-1.5 py-0.5 font-medium text-[10px] text-white leading-none backdrop-blur-sm">
                {item.baseLabel}
              </span>
            )}
            {item.kind === "LORA" &&
              actions.isUsableWithCurrentModel?.(item) === false && (
                <UnusableMark />
              )}
          </span>
        </button>
        <FavoriteStarButton
          item={item}
          actions={actions}
          className="absolute right-1.5 bottom-1.5"
        />
      </div>
      <div className="pointer-events-none absolute top-2 left-2 flex flex-wrap gap-1">
        {item.isNew && (
          <span className="rounded-md bg-blue-500 px-1.5 py-0.5 font-bold text-[10px] text-white leading-none">
            New
          </span>
        )}
        {item.source === "official" && item.kind === "CHECKPOINT" && (
          <OfficialTag />
        )}
        {item.userModel && (
          <UserModelRatingBadge rating={item.userModel.rating} />
        )}
        {item.userModel && <UserModelVersionBadge model={item.userModel} />}
      </div>
      {isSelected && <SelectedMark className="absolute top-2 right-2" />}
      <div className="flex items-start gap-1 p-2.5 pr-1.5">
        <button
          type="button"
          onClick={() => props.onActivate(item)}
          className="min-w-0 flex-1 text-left"
          tabIndex={-1}
        >
          <p
            className="truncate font-medium text-sm leading-5"
            title={item.name}
          >
            {item.name}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-muted-foreground text-xs">
            <KindIcon
              kind={item.kind}
              className={cn(
                "size-3",
                item.kind === "LORA" ? "text-violet-500" : "text-sky-500"
              )}
            />
            <span>{item.kind === "LORA" ? "LoRA" : "Checkpoint"}</span>
            {item.sizeBytes ? (
              <>
                <span aria-hidden>·</span>
                <span className="truncate tabular-nums">
                  {formatBytes(item.sizeBytes)}
                </span>
              </>
            ) : null}
          </p>
          <GenerationCostText item={item} className="mt-1" />
          {item.isOwn &&
            item.userModel &&
            item.userModel.status !== "READY" && (
              <UserModelStatusBadge
                status={item.userModel.status}
                isImporting={Boolean(item.userModel.importStatus)}
                className="mt-1.5"
              />
            )}
          {item.isOwn && item.userModel?.isPrivate && (
            <UserModelPrivateBadge className="mt-1.5" />
          )}
        </button>
        <ItemMenu item={item} actions={actions} className="-mt-0.5" />
      </div>
    </div>
  )
}

/**
 * リスト表示の行
 */
export function ModelLibraryListItem(props: ItemProps) {
  const { t } = useLingui()
  const { item, actions } = props
  const isSelected = actions.isSelected(item)
  const isUnavailable = item.userModel !== null && !canUseLibraryItem(item)
  const useCount = item.useCount !== null ? formatCount(item.useCount) : null

  return (
    <div
      className={cn(
        "group grid @2xl:grid-cols-[minmax(0,1fr)_7.5rem_6.5rem_5rem_5rem_6rem_4.5rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b px-2 py-1.5 last:border-b-0",
        isSelected
          ? "bg-primary/5"
          : actions.previewKey === item.key
          ? "bg-muted/60"
          : "hover:bg-muted/50"
      )}
    >
      <button
        type="button"
        onClick={() => props.onActivate(item)}
        onFocus={() => actions.onPreview?.(item)}
        className="flex min-w-0 items-center gap-3 rounded-md py-0.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-pressed={isSelected}
      >
        <span className="relative">
          <Thumbnail
            item={item}
            className={cn("size-10 rounded-md", isUnavailable && "opacity-50")}
          />
          {isSelected && (
            <SelectedMark className="-top-1.5 -right-1.5 absolute size-5" />
          )}
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5">
            <span className="truncate font-medium text-sm" title={item.name}>
              {item.name}
            </span>
            {item.isNew && (
              <span className="shrink-0 rounded bg-blue-500 px-1 py-0.5 font-bold text-[10px] text-white leading-none">
                New
              </span>
            )}
            {item.source === "official" && item.kind === "CHECKPOINT" && (
              <OfficialTag />
            )}
            {item.userModel && (
              <UserModelRatingBadge rating={item.userModel.rating} />
            )}
            {item.userModel && <UserModelVersionBadge model={item.userModel} />}
          </span>
          <span className="mt-0.5 flex @2xl:hidden items-center gap-2 text-muted-foreground text-xs">
            <ModelKindLabel kind={item.kind} />
            {item.baseLabel && <span>{item.baseLabel}</span>}
            {item.sizeBytes ? <span>{formatBytes(item.sizeBytes)}</span> : null}
          </span>
          <GenerationCostText item={item} className="mt-1" />
          {item.kind === "LORA" &&
            props.actions.isUsableWithCurrentModel?.(item) === false && (
              <UnusableMark className="mt-1" />
            )}
          {item.isOwn &&
            item.userModel &&
            item.userModel.status !== "READY" && (
              <UserModelStatusBadge
                status={item.userModel.status}
                isImporting={Boolean(item.userModel.importStatus)}
                className="mt-1"
              />
            )}
          {item.isOwn && item.userModel?.isPrivate && (
            <UserModelPrivateBadge className="mt-1" />
          )}
        </span>
      </button>
      <ModelKindLabel kind={item.kind} className="@2xl:inline-flex hidden" />
      <span className="@2xl:block hidden truncate text-muted-foreground text-xs">
        {item.baseLabel ?? "—"}
      </span>
      <span className="@2xl:block hidden text-muted-foreground text-xs tabular-nums">
        {item.sizeBytes ? formatBytes(item.sizeBytes) : "—"}
      </span>
      <span className="@2xl:block hidden text-muted-foreground text-xs tabular-nums">
        {useCount !== null ? t`${useCount} 回` : "—"}
      </span>
      <span className="@2xl:block hidden text-muted-foreground text-xs tabular-nums">
        {formatLibraryDate(item.updatedAt)}
      </span>
      <div className="flex items-center">
        <FavoriteStarButton item={item} actions={actions} variant="plain" />
        <ItemMenu item={item} actions={actions} />
      </div>
    </div>
  )
}

/**
 * リスト表示の見出し行
 */
export function ModelLibraryListHeader() {
  const { t } = useLingui()
  return (
    <div className="sticky top-0 z-10 @2xl:grid hidden grid-cols-[minmax(0,1fr)_7.5rem_6.5rem_5rem_5rem_6rem_4.5rem] gap-3 border-b bg-background/95 px-2 py-2 font-medium text-muted-foreground text-xs backdrop-blur">
      <span className="pl-[3.25rem]">{t`名前`}</span>
      <span>{t`種類`}</span>
      <span>{t`ベース`}</span>
      <span>{t`サイズ`}</span>
      <span>{t`使用回数`}</span>
      <span>{t`更新日`}</span>
      <span />
    </div>
  )
}

const skeletonKeys = Array.from({ length: 12 }, (_, index) => `s-${index}`)

export function ModelLibrarySkeleton(props: { viewMode: "grid" | "list" }) {
  if (props.viewMode === "list") {
    return (
      <div>
        {skeletonKeys.slice(0, 8).map((key) => (
          <div key={key} className="flex items-center gap-3 border-b px-2 py-2">
            <Skeleton className="size-10 rounded-md" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-1/3" />
              <Skeleton className="h-3 w-1/5" />
            </div>
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className="grid @3xl:grid-cols-4 @5xl:grid-cols-5 @7xl:grid-cols-6 @lg:grid-cols-3 grid-cols-2 gap-3">
      {skeletonKeys.map((key) => (
        <div key={key} className="overflow-hidden rounded-xl border">
          <Skeleton className="aspect-square w-full rounded-none" />
          <div className="space-y-1.5 p-2.5">
            <Skeleton className="h-3.5 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}

/**
 * 公式モデルの小さな印（みんなのモデルと同じ一覧に混ざるので）
 */
function OfficialTag() {
  return (
    <span className="shrink-0 rounded bg-background/80 px-1 py-0.5 text-[10px] text-muted-foreground leading-none ring-1 ring-border">
      <Trans>公式</Trans>
    </span>
  )
}
