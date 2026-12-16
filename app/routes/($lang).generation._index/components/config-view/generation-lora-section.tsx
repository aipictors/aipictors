import { useLingui } from "@lingui/react/macro"
import {
  CheckIcon,
  ChevronDownIcon,
  ImageOffIcon,
  LayersIcon,
  PlusIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react"
import { useState } from "react"
import { Button } from "~/components/ui/button"
import { Slider } from "~/components/ui/slider"
import { useUserModel } from "~/components/user-models/use-user-models"
import { useR18Allowed } from "~/hooks/use-r18-allowed"
import { isSensitiveUserModelRating } from "~/lib/user-models/constants"
import { parseUserLoraName } from "~/lib/user-models/generation"
import { loraFamilyLabel } from "~/lib/user-models/lora-compat"
import { cn } from "~/lib/utils"
import {
  ConfigSectionHeader,
  ConfigThumbGrid,
  ConfigThumbTile,
  ConfigWideButton,
} from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import {
  preloadModelLibrary,
  useModelLibraryLauncher,
} from "~/routes/($lang).generation._index/components/config-view/generation-model-library-provider"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import {
  type SelectedLoraCompat,
  useLoraCompatibility,
} from "~/routes/($lang).generation._index/hooks/use-lora-compatibility"
import { revealLoraSection } from "~/routes/($lang).generation._index/utils/reveal-lora-section"
import { toResizedImageUrl } from "~/utils/resized-image-url"

type ItemProps = {
  name: string
  thumbnailUrl: string | null
  /**
   * サムネイルをぼかす（みんなのモデルの R-18 / R-18G で、R-18 表示でないとき）
   */
  isThumbnailBlurred?: boolean
  source: string
  compat?: SelectedLoraCompat
  value: number
  onChange(value: number): void
  onDelete(): void
}

function LoraItem(props: ItemProps) {
  const { t } = useLingui()
  const isUnusable = props.compat?.isUsable === false
  return (
    <li
      className={cn(
        "rounded-lg border border-sky-500/50 bg-sky-500/5 p-2 pr-1.5 dark:border-sky-400/40",
        isUnusable && "border-amber-500/60 bg-amber-500/5",
      )}
    >
      <div className="flex items-center gap-3">
        <span className="size-12 shrink-0 overflow-hidden rounded-md bg-muted">
          {props.thumbnailUrl ? (
            <img
              src={toResizedImageUrl(props.thumbnailUrl, 96, {
                generative: true,
              })}
              alt=""
              className={cn(
                "size-full object-cover",
                props.isThumbnailBlurred && "scale-110 blur-md",
              )}
              draggable={false}
            />
          ) : (
            <span className="flex size-full items-center justify-center text-muted-foreground">
              <ImageOffIcon className="size-4" />
            </span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p
            className="truncate font-semibold text-sm leading-5"
            title={props.name}
          >
            {props.name}
          </p>
          <p className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted-foreground leading-4">
            <span>{props.source}</span>
            {props.compat?.label && (
              <span
                className={cn(
                  "rounded bg-muted px-1 font-medium text-foreground/80",
                  isUnusable &&
                    "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                )}
              >
                {t`${props.compat.label}用`}
              </span>
            )}
          </p>
          {isUnusable && (
            <p className="mt-0.5 flex items-center gap-1 font-medium text-[11px] text-amber-700 leading-4 dark:text-amber-300">
              <TriangleAlertIcon className="size-3 shrink-0" />
              {t`今のモデルでは効きません`}
            </p>
          )}
          <div className="mt-1 flex items-center gap-2">
            <Slider
              aria-label={t`ウェイト`}
              value={[props.value]}
              min={-1}
              max={1}
              step={0.05}
              onValueChange={(value) => props.onChange(value[0])}
              className="flex-1"
            />
            <input
              type="number"
              value={Number.isNaN(props.value) ? "" : props.value.toFixed(2)}
              min={-1}
              max={1}
              step={0.05}
              onChange={(event) => {
                const value = Number(event.target.value)
                if (!Number.isNaN(value)) {
                  props.onChange(Math.min(1, Math.max(-1, value)))
                }
              }}
              className="h-7 w-16 rounded-md border bg-background px-2 text-right font-medium text-xs tabular-nums outline-none focus:border-ring"
              aria-label={t`ウェイト`}
            />
          </div>
        </div>
        <Button
          size="icon"
          variant="ghost"
          className="size-7 shrink-0 rounded-full text-muted-foreground"
          onClick={props.onDelete}
          aria-label={t`${props.name}を外す`}
        >
          <XIcon className="size-3.5" />
        </Button>
      </div>
    </li>
  )
}

/**
 * みんなのモデルの LoRA（名前とサムネイルは API から）
 */
function UserLoraItem(
  props: Omit<ItemProps, "thumbnailUrl" | "source"> & {
    id: string
  },
) {
  const { t } = useLingui()
  const { data } = useUserModel(props.id)
  const isR18Allowed = useR18Allowed()
  return (
    <LoraItem
      {...props}
      name={data?.name ?? props.name}
      thumbnailUrl={data?.thumbnailUrl ?? null}
      isThumbnailBlurred={
        data != null && isSensitiveUserModelRating(data.rating) && !isR18Allowed
      }
      source={t`みんなのモデル`}
    />
  )
}

/**
 * 生成画面の LoRA 欄（選択中の LoRA とウェイト、ライブラリから追加）
 */
export function GenerationLoraSection() {
  const { t, i18n } = useLingui()
  const context = useGenerationContext()
  const library = useModelLibraryLauncher()
  const compat = useLoraCompatibility()

  const selected = context.promptLoraModels.map((text) => {
    const [name, value] = text.split(":")
    const parsed = Number.parseFloat(value)
    return { name, value: Number.isNaN(parsed) ? 1 : parsed }
  })

  const max = context.availableLoraModelsCount
  const isFull = selected.length >= max

  const openLibrary = () => {
    library.open({ kind: "LORA" })
  }

  return (
    <section
      className="-m-1 scroll-mt-32 space-y-2.5 rounded-lg p-1"
      data-generation-lora-section
    >
      <ConfigSectionHeader
        title="LoRA"
        tooltip={t`LoRA には SD1.5 用と SDXL 系（SDXL・Illustrious・NoobAI・Pony）用があり、同じ種類のモデルでだけ効きます。`}
        aside={
          <span
            className={cn(
              "tabular-nums",
              isFull && "font-semibold text-foreground",
            )}
          >
            {selected.length} / {max}
          </span>
        }
      />

      {selected.length === 0 ? (
        <p className="text-muted-foreground text-xs">
          {compat.checkpointFamily === "NONE"
            ? t`今のモデルは LoRA に対応していません`
            : compat.checkpointFamily !== null
              ? t`画風やキャラクターを足せます（今のモデルには ${i18n._(loraFamilyLabel(compat.checkpointFamily))} 用の LoRA が効きます）`
              : t`画風やキャラクターを足せます`}
        </p>
      ) : (
        <ul className="space-y-2">
          {selected.map((lora) => {
            const userId = parseUserLoraName(lora.name)
            const onChange = (value: number) =>
              context.updateLoraModel(lora.name, value)
            const onDelete = () => context.changeLoraModel(lora.name)
            const loraCompat = compat.selected.find(
              (item) => item.name === lora.name,
            )
            if (userId) {
              return (
                <UserLoraItem
                  key={lora.name}
                  id={userId}
                  name={lora.name}
                  compat={loraCompat}
                  value={lora.value}
                  onChange={onChange}
                  onDelete={onDelete}
                />
              )
            }
            const official = context.imageLoraModels.find(
              (model) => model.name === lora.name,
            )
            return (
              <LoraItem
                key={lora.name}
                name={lora.name}
                thumbnailUrl={official?.thumbnailImageURL ?? null}
                source={official?.genre || t`公式`}
                compat={loraCompat}
                value={lora.value}
                onChange={onChange}
                onDelete={onDelete}
              />
            )
          })}
        </ul>
      )}

      {selected.length > 0 && <LoraCompatPanel compat={compat} />}

      <ConfigWideButton
        onClick={openLibrary}
        onMouseEnter={preloadModelLibrary}
        onFocus={preloadModelLibrary}
      >
        <PlusIcon />
        {t`LoRAを追加`}
      </ConfigWideButton>
    </section>
  )
}

/**
 * 選択中の LoRA に合うモデル。効かない LoRA があるときは目立たせて、すぐ切り替えられるようにする
 */
function LoraCompatPanel(props: {
  compat: ReturnType<typeof useLoraCompatibility>
}) {
  const { t: tl, i18n } = useLingui()
  const context = useGenerationContext()
  const library = useModelLibraryLauncher()
  const [isExpanded, setIsExpanded] = useState(false)

  const { compat } = props
  const hasUnusable = compat.unusable.length > 0
  const models = compat.recommendedModels.slice(0, hasUnusable ? 6 : 8)

  const grid = models.length > 0 && (
    <ConfigThumbGrid>
      {models.map((model) => (
        <ConfigThumbTile
          key={model.id}
          imageUrl={model.thumbnailImageURL ?? null}
          label={model.displayName ?? model.name}
          title={model.displayName ?? model.name}
          isSelected={context.config.modelId === model.id}
          onClick={() =>
            library.selectOfficialModel(
              model.id,
              model.type,
              model.prompts.join(","),
            )
          }
        />
      ))}
    </ConfigThumbGrid>
  )

  if (hasUnusable) {
    const names = compat.unusable
      .map((lora) => `「${lora.displayName}」`)
      .join("")
    const target = compat.targetFamily
      ? i18n._(loraFamilyLabel(compat.targetFamily))
      : null
    const targetName = target ?? tl`別の種類`
    const { checkpointName } = compat
    return (
      <div className="space-y-2 rounded-lg border border-amber-500/50 bg-amber-500/5 p-2.5">
        <p className="flex items-start gap-1.5 text-xs leading-5">
          <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0 text-amber-500" />
          <span>
            {compat.checkpointFamily === "NONE"
              ? tl`今のモデル（${compat.checkpointName}）は LoRA に対応していないため、${names}は生成に反映されません。`
              : tl`${names}は${targetName}用のため、今のモデル（${checkpointName}）では効きません。`}
          </span>
        </p>
        {grid && (
          <div className="space-y-1.5">
            <p className="font-semibold text-xs">
              {tl`${target ?? ""}のモデルに切り替える`}
            </p>
            {grid}
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            for (const lora of compat.unusable) {
              context.changeLoraModel(lora.name)
            }
          }}
          className="text-muted-foreground text-xs underline-offset-4 hover:text-foreground hover:underline"
        >
          {tl`効かない LoRA を外して、今のモデルで生成する`}
        </button>
      </div>
    )
  }

  if (compat.checkpointFamily === null || models.length === 0) return null

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setIsExpanded((value) => !value)}
        aria-expanded={isExpanded}
        className="flex w-full items-center gap-1.5 text-left text-muted-foreground text-xs hover:text-foreground"
      >
        <CheckIcon className="size-3.5 shrink-0 text-emerald-500" />
        <span className="flex-1">{tl`今のモデルで使えます`}</span>
        <span className="flex items-center gap-0.5">
          {tl`このLoRAに合うモデル`}
          <ChevronDownIcon
            className={cn(
              "size-3.5 transition-transform",
              isExpanded && "rotate-180",
            )}
          />
        </span>
      </button>
      {isExpanded && grid}
    </div>
  )
}

type ChipProps = {
  name: string
  thumbnailUrl: string | null
  isThumbnailBlurred?: boolean
  isUnusable: boolean
  value: number
  onDelete(): void
}

function LoraChip(props: ChipProps) {
  const { t } = useLingui()
  const weight = Number.isNaN(props.value) ? "" : props.value.toFixed(2)
  return (
    <li
      className={cn(
        "flex h-8 min-w-0 max-w-full items-center rounded-full border border-sky-500/50 bg-sky-500/5 pr-0.5 pl-1 dark:border-sky-400/40",
        props.isUnusable && "border-amber-500/60 bg-amber-500/5",
      )}
    >
      <button
        type="button"
        onClick={revealLoraSection}
        className="flex min-w-0 items-center gap-1.5 text-left"
        title={
          props.isUnusable
            ? t`${props.name}（今のモデルでは効きません）`
            : props.name
        }
      >
        <span className="size-6 shrink-0 overflow-hidden rounded-full bg-muted ring-2 ring-sky-500 dark:ring-sky-400">
          {props.thumbnailUrl ? (
            <img
              src={toResizedImageUrl(props.thumbnailUrl, 48, {
                generative: true,
              })}
              alt=""
              className={cn(
                "size-full object-cover",
                props.isThumbnailBlurred && "scale-110 blur-sm",
              )}
              draggable={false}
            />
          ) : (
            <span className="flex size-full items-center justify-center text-muted-foreground">
              <ImageOffIcon className="size-3" />
            </span>
          )}
        </span>
        {props.isUnusable && (
          <TriangleAlertIcon className="size-3.5 shrink-0 text-amber-500" />
        )}
        <span className="min-w-0 max-w-[9rem] truncate font-medium text-xs">
          {props.name}
        </span>
        <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
          {weight}
        </span>
      </button>
      <button
        type="button"
        onClick={props.onDelete}
        className="ml-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label={t`${props.name}を外す`}
      >
        <XIcon className="size-3.5" />
      </button>
    </li>
  )
}

function UserLoraChip(
  props: Omit<ChipProps, "thumbnailUrl" | "isThumbnailBlurred"> & {
    id: string
  },
) {
  const { data } = useUserModel(props.id)
  const isR18Allowed = useR18Allowed()
  return (
    <LoraChip
      {...props}
      name={data?.name ?? props.name}
      thumbnailUrl={data?.thumbnailUrl ?? null}
      isThumbnailBlurred={
        data != null && isSensitiveUserModelRating(data.rating) && !isR18Allowed
      }
    />
  )
}

/**
 * モデル欄に出す、使用中の LoRA の小さな一覧（押すと LoRA 欄までスクロールする）
 * スマホでは LoRA 欄が下にあって、LoRA を選んでも変わったことが分からないため、モデルのすぐ下にも出す
 */
export function GenerationSelectedLoraChips() {
  const context = useGenerationContext()
  const compat = useLoraCompatibility()

  const selected = context.promptLoraModels.map((text) => {
    const [name, value] = text.split(":")
    const parsed = Number.parseFloat(value)
    return { name, value: Number.isNaN(parsed) ? 1 : parsed }
  })

  if (selected.length === 0) return null

  return (
    <div className="flex items-start gap-2">
      <span className="mt-2 flex shrink-0 items-center gap-0.5 font-semibold text-[11px] text-sky-600 leading-4 dark:text-sky-400">
        <LayersIcon className="size-3" />
        LoRA
      </span>
      <ul className="flex min-w-0 flex-1 flex-wrap gap-1.5">
        {selected.map((lora) => {
          const userId = parseUserLoraName(lora.name)
          const isUnusable =
            compat.selected.find((item) => item.name === lora.name)
              ?.isUsable === false
          const onDelete = () => context.changeLoraModel(lora.name)
          if (userId) {
            return (
              <UserLoraChip
                key={lora.name}
                id={userId}
                name={lora.name}
                isUnusable={isUnusable}
                value={lora.value}
                onDelete={onDelete}
              />
            )
          }
          const official = context.imageLoraModels.find(
            (model) => model.name === lora.name,
          )
          return (
            <LoraChip
              key={lora.name}
              name={lora.name}
              thumbnailUrl={official?.thumbnailImageURL ?? null}
              isUnusable={isUnusable}
              value={lora.value}
              onDelete={onDelete}
            />
          )
        })}
      </ul>
    </div>
  )
}
