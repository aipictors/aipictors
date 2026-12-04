import { useLingui } from "@lingui/react/macro"
import * as SliderPrimitive from "@radix-ui/react-slider"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { Button } from "~/components/ui/button"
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

/** つまみの幅（px）。Radix はつまみがはみ出ないよう両端を半分ずつ内側に寄せるので、目盛りも同じだけ寄せる */
const THUMB_PX = 18

/**
 * 目盛りの数字の位置（つまみの中心と同じ。left: calc(割合 + 補正)）
 */
export const columnStopLeft = (columns: number) => {
  const ratio =
    (columns - MIN_THUMBNAIL_COLUMNS) /
    (MAX_THUMBNAIL_COLUMNS - MIN_THUMBNAIL_COLUMNS)
  const offset = THUMB_PX / 2 - ratio * THUMB_PX
  return `calc(${ratio * 100}% + ${offset}px)`
}

/**
 * 生成履歴の表示列数の切り替え。
 * PC: ◀ ［スライダー（つまみに今の列数）＋ 下に 1〜9 の数字］ ▶ を 1 つの枠にまとめる。
 *   バー・数字・◀▶ はどれも「列数」を動かし、右ほど列が増える（向きをそろえる）。数字は押すとその列数になる
 * スマホ: ◀ 列数 ▶（幅が足りず指でバーを動かしにくいので）
 */
export function GenerationThumbnailColumnsButtons(props: Props) {
  const { t } = useLingui()

  const columns = thumbnailSizeToColumns(props.thumbnailSize)

  // 読み上げ用（目盛りの数字と同じ文言）
  const value = columns
  const columnsLabel = t`${value} 列で表示`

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
        <SliderPrimitive.Root
          className="relative mt-0.5 flex h-4 w-full touch-none select-none items-center"
          min={MIN_THUMBNAIL_COLUMNS}
          max={MAX_THUMBNAIL_COLUMNS}
          step={1}
          value={[columns]}
          onValueChange={(value) => setColumns(value[0])}
        >
          <SliderPrimitive.Track className="relative h-1 w-full grow overflow-hidden rounded-full bg-border">
            <SliderPrimitive.Range className="absolute h-full bg-gradient-to-r from-fuchsia-500 to-violet-500" />
          </SliderPrimitive.Track>
          <SliderPrimitive.Thumb
            aria-label={t`表示列数`}
            aria-valuetext={columnsLabel}
            className="flex size-[18px] cursor-grab items-center justify-center rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 font-bold text-[10px] text-white shadow ring-offset-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 active:cursor-grabbing"
          >
            {columns}
          </SliderPrimitive.Thumb>
        </SliderPrimitive.Root>
        {/* 目盛りの数字（押すとその列数）。つまみの中心と同じ位置に並べる */}
        <div className="relative h-3">
          {COLUMN_STOPS.map((value) => (
            <button
              key={value}
              type="button"
              className={cn(
                "absolute top-0 -translate-x-1/2 px-0.5 text-[9px] leading-3 transition-colors",
                value === columns
                  ? "font-bold text-foreground"
                  : "text-muted-foreground/70 hover:text-foreground",
              )}
              style={{ left: columnStopLeft(value) }}
              title={t`${value} 列で表示`}
              aria-pressed={value === columns}
              onClick={() => setColumns(value)}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      {/* スマホ: 今の列数 */}
      <span
        className="min-w-7 text-center font-bold text-xs md:hidden"
        aria-live="polite"
      >
        {columns}
      </span>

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
