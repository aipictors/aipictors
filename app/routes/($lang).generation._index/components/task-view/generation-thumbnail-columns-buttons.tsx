import { useLingui } from "@lingui/react/macro"
import * as SliderPrimitive from "@radix-ui/react-slider"
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react"
import { Button } from "~/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import { cn } from "~/lib/utils"
import {
  columnsToThumbnailSize,
  MAX_THUMBNAIL_COLUMNS,
  MIN_THUMBNAIL_COLUMNS,
  stepThumbnailSize,
  thumbnailSizeToColumns,
} from "~/routes/($lang).generation._index/utils/thumbnail-columns"

type Props = {
  thumbnailSize: number
  setThumbnailSize: (value: number) => void
}

const COLUMN_STOPS = Array.from(
  { length: MAX_THUMBNAIL_COLUMNS - MIN_THUMBNAIL_COLUMNS + 1 },
  (_, i) => MIN_THUMBNAIL_COLUMNS + i,
)

/** つまみの幅（px）。PC は小さく、スマホのパネルは指で掴みやすい大きさ */
const THUMB_PX = { sm: 18, lg: 32 } as const

type SliderSize = keyof typeof THUMB_PX

/**
 * 目盛りの数字の位置（つまみの中心と同じ。left: calc(割合 + 補正)）
 * Radix はつまみがはみ出ないよう両端を半分ずつ内側に寄せるので、目盛りも同じだけ寄せる
 */
export const columnStopLeft = (
  columns: number,
  thumbPx: number = THUMB_PX.sm,
) => {
  const ratio =
    (columns - MIN_THUMBNAIL_COLUMNS) /
    (MAX_THUMBNAIL_COLUMNS - MIN_THUMBNAIL_COLUMNS)
  const offset = thumbPx / 2 - ratio * thumbPx
  return `calc(${ratio * 100}% + ${offset}px)`
}

type ColumnsSliderProps = {
  columns: number
  size: SliderSize
  label: string
  valueText: string
  stopTitle: (value: number) => string
  onChange: (value: number) => void
}

/**
 * 列数のバー（つまみに今の列数）＋ 下に 1〜9 の目盛りの数字（押すとその列数）
 */
function ColumnsSlider(props: ColumnsSliderProps) {
  const isLarge = props.size === "lg"
  const thumbPx = THUMB_PX[props.size]
  return (
    <>
      <SliderPrimitive.Root
        className={cn(
          "relative flex w-full touch-none select-none items-center",
          isLarge ? "h-9" : "mt-0.5 h-4",
        )}
        min={MIN_THUMBNAIL_COLUMNS}
        max={MAX_THUMBNAIL_COLUMNS}
        step={1}
        value={[props.columns]}
        onValueChange={(value) => props.onChange(value[0])}
      >
        <SliderPrimitive.Track
          className={cn(
            "relative w-full grow overflow-hidden rounded-full bg-border",
            isLarge ? "h-2" : "h-1",
          )}
        >
          <SliderPrimitive.Range className="absolute h-full bg-gradient-to-r from-fuchsia-500 to-violet-500" />
        </SliderPrimitive.Track>
        {/* 小さいバー（PC）のつまみと目盛りは 24px に満たないが、同じ操作を左右の ◀▶（24px 以上）でもできる（WCAG 2.5.8 の「同等の操作」） */}
        <SliderPrimitive.Thumb
          data-target-equivalent={isLarge ? undefined : "columns-step-buttons"}
          aria-label={props.label}
          aria-valuetext={props.valueText}
          style={{ width: thumbPx, height: thumbPx }}
          className={cn(
            "flex cursor-grab items-center justify-center rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 font-bold text-white shadow ring-offset-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 active:cursor-grabbing",
            isLarge ? "text-sm" : "text-[10px]",
          )}
        >
          {props.columns}
        </SliderPrimitive.Thumb>
      </SliderPrimitive.Root>
      <div className={cn("relative", isLarge ? "mt-1 h-8" : "h-3")}>
        {COLUMN_STOPS.map((value) => (
          <button
            key={value}
            type="button"
            className={cn(
              "absolute top-0 -translate-x-1/2 transition-colors",
              isLarge
                ? "flex size-8 items-center justify-center rounded-full text-sm"
                : "px-0.5 text-[9px] leading-3",
              value === props.columns
                ? isLarge
                  ? "bg-muted font-bold text-foreground"
                  : "font-bold text-foreground"
                : "text-muted-foreground/70 hover:text-foreground",
            )}
            data-target-equivalent={isLarge ? undefined : "columns-step-buttons"}
            style={{ left: columnStopLeft(value, thumbPx) }}
            title={props.stopTitle(value)}
            aria-pressed={value === props.columns}
            onClick={() => props.onChange(value)}
          >
            {value}
          </button>
        ))}
      </div>
    </>
  )
}

/**
 * 生成履歴の表示列数の切り替え。バー・数字・◀▶ はどれも「列数」を動かし、右ほど列が増える
 * PC: ◀ ［バー（つまみに今の列数）＋ 下に 1〜9 の数字］ ▶ を 1 つの枠にまとめる
 * スマホ: ◀ [列数 ▾] ▶。幅が足りないので、真ん中の列数を押すと大きなバーと 1〜9 の数字のパネルが開く
 *   （◀▶ で 1 列ずつ、パネルで好きな列数に一気に。どちらも同じ値を動かす）
 */
export function GenerationThumbnailColumnsButtons(props: Props) {
  const { t } = useLingui()

  const columns = thumbnailSizeToColumns(props.thumbnailSize)

  // 読み上げ用（目盛りの数字と同じ文言）
  const value = columns
  const columnsLabel = t`${value} 列で表示`
  const stopTitle = (value: number) => t`${value} 列で表示`

  const setColumns = (value: number) =>
    props.setThumbnailSize(columnsToThumbnailSize(value))

  return (
    // スマホは縮めない（縮めると ▶ が右の設定・更新ボタンの下に隠れる）。PC だけバーが縮む
    <div
      className="flex h-9 shrink-0 items-center rounded-full border bg-muted/40 px-0.5 md:min-w-0 md:shrink"
      title={t`表示列数`}
      data-testid="thumbnail-columns"
    >
      <Button
        variant="ghost"
        size="icon"
        className="size-7 shrink-0 rounded-full"
        title={t`列を減らす`}
        aria-label={t`列を減らす`}
        disabled={columns <= MIN_THUMBNAIL_COLUMNS}
        onClick={() =>
          props.setThumbnailSize(stepThumbnailSize(props.thumbnailSize, -1))
        }
      >
        <ChevronLeftIcon className="size-4" />
      </Button>

      {/* PC: バーと数字の目盛り */}
      <div
        className="relative hidden h-full w-36 min-w-20 shrink flex-col justify-center px-1 md:flex"
        data-testid="thumbnail-columns-slider"
      >
        <ColumnsSlider
          columns={columns}
          size="sm"
          label={t`表示列数`}
          valueText={columnsLabel}
          stopTitle={stopTitle}
          onChange={setColumns}
        />
      </div>

      {/* スマホ: 今の列数（押すとバーと数字のパネル） */}
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex h-7 min-w-10 items-center justify-center gap-0.5 rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 px-2 font-bold text-white text-xs shadow-sm md:hidden"
            aria-label={t`表示列数`}
            data-testid="thumbnail-columns-mobile-trigger"
          >
            <span aria-live="polite">{columns}</span>
            <ChevronDownIcon className="size-3 opacity-80" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl px-4 pt-3 pb-2"
          data-testid="thumbnail-columns-panel"
        >
          <div className="mb-1 flex items-baseline justify-between">
            <span className="font-bold text-sm">{t`表示列数`}</span>
            <span className="font-bold text-fuchsia-600 text-sm dark:text-fuchsia-400">
              {columnsLabel}
            </span>
          </div>
          <ColumnsSlider
            columns={columns}
            size="lg"
            label={t`表示列数`}
            valueText={columnsLabel}
            stopTitle={stopTitle}
            onChange={setColumns}
          />
        </PopoverContent>
      </Popover>

      <Button
        variant="ghost"
        size="icon"
        className="size-7 shrink-0 rounded-full"
        title={t`列を増やす`}
        aria-label={t`列を増やす`}
        disabled={columns >= MAX_THUMBNAIL_COLUMNS}
        onClick={() =>
          props.setThumbnailSize(stepThumbnailSize(props.thumbnailSize, 1))
        }
      >
        <ChevronRightIcon className="size-4" />
      </Button>
    </div>
  )
}
