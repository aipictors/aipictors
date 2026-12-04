import { useLingui } from "@lingui/react/macro"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { Button } from "~/components/ui/button"
import { Slider } from "~/components/ui/slider"
import { cn } from "~/lib/utils"
import {
  columnsToThumbnailSize,
  MAX_THUMBNAIL_COLUMNS,
  MIN_THUMBNAIL_COLUMNS,
  QUICK_THUMBNAIL_COLUMNS,
  stepThumbnailSize,
  thumbnailSizeToColumns,
} from "~/routes/($lang).generation._index/utils/thumbnail-columns"

type Props = {
  thumbnailSize: number
  setThumbnailSize: (value: number) => void
}

/**
 * 生成履歴の表示列数の切り替え（PC はスライダー ＋ ◀ 1 2 3 4 ▶、スマホは ◀ 列数 ▶）
 * 1〜4 列はボタンで直接選び、5 列以上は ▶ で 1 列ずつ増やす
 */
export function GenerationThumbnailColumnsButtons(props: Props) {
  const { t } = useLingui()

  const columns = thumbnailSizeToColumns(props.thumbnailSize)

  const isQuick = (QUICK_THUMBNAIL_COLUMNS as readonly number[]).includes(
    columns,
  )

  return (
    // スマホは縮めない（縮めると ▶ が右の設定・更新ボタンの下に隠れる）。PC だけバーが縮む
    <div
      className="flex shrink-0 items-center md:min-w-0 md:shrink"
      title={t`表示列数`}
    >
      {/* サムネイルの大きさのバー（右ほど大きく 1 列に近い）。ボタンと同じ thumbnailSize を動かす。
          スマホは幅が足りず指でも動かしにくいので出さない（列数ボタンだけ） */}
      <Slider
        className="color-pink mr-1 hidden w-24 min-w-10 shrink md:flex"
        aria-label={t`サムネイルサイズ`}
        title={t`サムネイルサイズ`}
        min={1}
        max={9}
        step={1}
        value={[props.thumbnailSize]}
        onValueChange={(value) => props.setThumbnailSize(value[0])}
      />
      <div className="flex shrink-0 items-center">
        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          title={t`列を減らす`}
          aria-label={t`列を減らす`}
          disabled={columns <= MIN_THUMBNAIL_COLUMNS}
          onClick={() =>
            props.setThumbnailSize(stepThumbnailSize(props.thumbnailSize, -1))
          }
        >
          <ChevronLeftIcon className="size-4" />
        </Button>
        {QUICK_THUMBNAIL_COLUMNS.map((value) => (
          <Button
            key={value}
            variant={value === columns ? "secondary" : "ghost"}
            size="icon"
            className={cn(
              "hidden size-7 text-xs sm:inline-flex",
              value === columns && "font-bold",
            )}
            title={t`${value} 列で表示`}
            aria-pressed={value === columns}
            onClick={() =>
              props.setThumbnailSize(columnsToThumbnailSize(value))
            }
          >
            {value}
          </Button>
        ))}
        {/* 5 列以上のとき・スマホでは今の列数を出す */}
        <span
          className={cn(
            "min-w-7 text-center font-bold text-xs",
            isQuick && "sm:hidden",
          )}
          aria-live="polite"
        >
          {columns}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="size-7"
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
    </div>
  )
}
