import { msg } from "@lingui/core/macro"
import type { MessageDescriptor } from "@lingui/core"
import { useLingui } from "@lingui/react/macro"
import { CopyIcon, ImageIcon, ImagesIcon, RotateCcwIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Label } from "~/components/ui/label"
import { Slider } from "~/components/ui/slider"
import { cn } from "~/lib/utils"
import { CalendarLayoutIcon } from "~/routes/($lang).my.calendar/components/calendar-layout-icon"
import type { CalendarWork } from "~/routes/($lang).my.calendar/components/calendar-work-fragment"
import { CalendarWorkPickerDialog } from "~/routes/($lang).my.calendar/components/calendar-work-picker-dialog"
import { useCalendarFrameOptions } from "~/routes/($lang).my.calendar/hooks/use-calendar-frame-options"
import {
  type CalendarImageFit,
  DEFAULT_IMAGE_ADJUST,
  getImagePlacement,
  MAX_IMAGE_ZOOM,
  MIN_IMAGE_ZOOM,
  movePosition,
  resolveImageAdjust,
} from "~/routes/($lang).my.calendar/utils/calendar-image-placement"
import {
  CALENDAR_LAYOUT_IDS,
  type CalendarLayoutId,
  getLayoutRects,
} from "~/routes/($lang).my.calendar/utils/calendar-layouts"
import {
  type CalendarCell,
  type CalendarPageState,
  changeLayout,
  EMPTY_CELL,
  getVisibleCells,
  MAX_CALENDAR_GAP,
  setCellWorks,
  updateCell,
} from "~/routes/($lang).my.calendar/utils/calendar-page-state"
import {
  CALENDAR_PAGE,
  renderCalendarFrame,
} from "~/routes/($lang).my.calendar/utils/draw-calendar-page"

type Props = Readonly<{
  month: number
  page: CalendarPageState
  showQrCode: boolean
  showOfficialLogo: boolean
  /** 分け方を増やしたときに空いたコマへ入れる作品 */
  candidates: CalendarWork[]
  onChange(page: CalendarPageState): void
  /** 分け方・余白・すきまを全部の月に使う */
  onApplyToAll(): void
  onClose(): void
}>

const EDITOR_SCALE = 0.5

const LAYOUT_LABELS: Record<CalendarLayoutId, MessageDescriptor> = {
  SINGLE: msg`1 枚`,
  COLUMNS_2: msg`左右に 2 枚`,
  COLUMNS_3: msg`左右に 3 枚`,
  ROWS_2: msg`上下に 2 枚`,
  LEFT_1_RIGHT_2: msg`左 1 枚・右 2 枚`,
  LEFT_2_RIGHT_1: msg`左 2 枚・右 1 枚`,
  LEFT_1_RIGHT_3: msg`左 1 枚・右 3 枚`,
  TOP_1_BOTTOM_2: msg`上 1 枚・下 2 枚`,
  TOP_2_BOTTOM_1: msg`上 2 枚・下 1 枚`,
  TOP_1_BOTTOM_3: msg`上 1 枚・下 3 枚`,
  GRID_4: msg`4 枚`,
  GRID_6: msg`6 枚`,
}

const FITS: { value: CalendarImageFit; label: MessageDescriptor }[] = [
  { value: "AUTO", label: msg`おまかせ` },
  { value: "COVER", label: msg`枠いっぱいに切り抜く` },
  { value: "CONTAIN", label: msg`絵の全体を入れる` },
]

type Drag = {
  pointerId: number
  index: number
  startX: number
  startY: number
  positionX: number
  positionY: number
}

/**
 * 1 か月分の絵の編集（分け方・絵の位置と大きさ・余白）。変えた内容はすぐプレビューにも出る
 */
export function CalendarPageEditorDialog(props: Props) {
  const { t, i18n } = useLingui()
  const { page } = props
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [picker, setPicker] = useState<"CELL" | "ALL" | null>(null)

  const frame = useCalendarFrameOptions(
    page,
    props.showQrCode,
    props.showOfficialLogo,
  )
  const cells = getVisibleCells(page)
  const activeIndex = Math.min(selectedIndex, cells.length - 1)
  const activeCell = cells[activeIndex] ?? EMPTY_CELL
  const rects = getLayoutRects(page.layout, CALENDAR_PAGE.frame, page.gap)

  // ダイアログの中身は開いたあとに作られるので、canvas ができたときにも描く
  useEffect(() => {
    if (canvasRef.current !== null) {
      renderCalendarFrame(canvasRef.current, frame, EDITOR_SCALE)
    }
  }, [frame])

  const placementOf = (index: number) => {
    const image = frame.cells[index]?.image ?? null
    const rect = rects[index]
    const cell = cells[index]
    if (image === null || rect === undefined || cell === undefined) return null
    return getImagePlacement(
      rect,
      image.width,
      image.height,
      resolveImageAdjust(cell, cells.length),
    )
  }
  const activePlacement = placementOf(activeIndex)
  const activeRect = rects[activeIndex]

  const patchCell = (index: number, patch: Partial<CalendarCell>) =>
    props.onChange(updateCell(page, index, patch))

  const onPointerDown = (
    event: React.PointerEvent<HTMLButtonElement>,
    index: number,
  ) => {
    setSelectedIndex(index)
    const placement = placementOf(index)
    if (placement === null || dragRef.current !== null) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      index,
      startX: event.clientX,
      startY: event.clientY,
      positionX: placement.positionX,
      positionY: placement.positionY,
    }
  }

  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    const canvas = canvasRef.current
    if (drag === null || canvas === null) return
    if (drag.pointerId !== event.pointerId) return
    const placement = placementOf(drag.index)
    const rect = rects[drag.index]
    if (placement === null || rect === undefined) return
    // 画面の px を版下の px に直す
    const ratio =
      CALENDAR_PAGE.frame.width / canvas.getBoundingClientRect().width
    const deltaX = (event.clientX - drag.startX) * ratio
    const deltaY = (event.clientY - drag.startY) * ratio
    // 押しただけのときの手ぶれでは動かさない
    if (Math.hypot(deltaX, deltaY) < 12) return
    patchCell(drag.index, {
      positionX: movePosition(
        drag.positionX,
        deltaX,
        rect.width,
        placement.width,
      ),
      positionY: movePosition(
        drag.positionY,
        deltaY,
        rect.height,
        placement.height,
      ),
    })
  }

  const onPointerEnd = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
  }

  const canMoveX =
    activePlacement !== null &&
    activeRect !== undefined &&
    Math.abs(activePlacement.width - activeRect.width) >= 1
  const canMoveY =
    activePlacement !== null &&
    activeRect !== undefined &&
    Math.abs(activePlacement.height - activeRect.height) >= 1

  return (
    <>
      <Dialog
        open
        onOpenChange={(isOpen) => {
          if (!isOpen) props.onClose()
        }}
      >
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle>{t`${props.month}月の絵を編集`}</DialogTitle>
          </DialogHeader>
          <div className="min-w-0 md:grid md:grid-cols-[minmax(0,1fr)_20rem] md:gap-6">
            {/* スマホで絵を固定できる範囲を下の設定まで広げるため、スマホではこの箱をなくす */}
            <div className="contents md:block md:min-w-0">
              {/* スマホでは下の設定を動かしている間も絵が見えるように、上に固定する */}
              <div className="-top-6 sticky z-10 mb-3 bg-background md:relative md:top-0">
                <canvas
                  ref={canvasRef}
                  className="block aspect-[4/3] h-auto w-full rounded-sm border"
                />
                {rects.map((rect, index) => (
                  <button
                    key={`${page.layout}-${rect.x}-${rect.y}`}
                    type="button"
                    aria-label={t`${index + 1} 枚目の絵`}
                    aria-pressed={index === activeIndex}
                    className={cn(
                      "absolute touch-none",
                      cells[index]?.work ? "cursor-move" : "cursor-pointer",
                      cells.length > 1 &&
                        index === activeIndex &&
                        "outline outline-3 outline-primary -outline-offset-2",
                    )}
                    style={{
                      left: `${((rect.x - CALENDAR_PAGE.frame.x) / CALENDAR_PAGE.frame.width) * 100}%`,
                      top: `${((rect.y - CALENDAR_PAGE.frame.y) / CALENDAR_PAGE.frame.height) * 100}%`,
                      width: `${(rect.width / CALENDAR_PAGE.frame.width) * 100}%`,
                      height: `${(rect.height / CALENDAR_PAGE.frame.height) * 100}%`,
                    }}
                    onPointerDown={(event) => onPointerDown(event, index)}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerEnd}
                    onPointerCancel={onPointerEnd}
                    onClick={() => {
                      setSelectedIndex(index)
                      if (!cells[index]?.work) setPicker("CELL")
                    }}
                  />
                ))}
              </div>
              <p className="mb-3 text-muted-foreground text-xs">
                {t`絵をドラッグすると位置を動かせます。枠にぴったりの絵は「大きさ」を上げると動かせます。`}
              </p>
              <div className="mb-6 flex flex-wrap gap-2 md:mb-0">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPicker("CELL")}
                >
                  <ImageIcon className="mr-1 size-4" />
                  {cells.length > 1
                    ? t`${activeIndex + 1} 枚目の作品を選ぶ`
                    : t`作品を選ぶ`}
                </Button>
                {cells.length > 1 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPicker("ALL")}
                  >
                    <ImagesIcon className="mr-1 size-4" />
                    {t`まとめて選ぶ`}
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-5">
              <fieldset className="space-y-2">
                <legend className="font-medium text-sm">{t`分け方`}</legend>
                <div className="grid grid-cols-6 gap-1.5 md:grid-cols-4">
                  {CALENDAR_LAYOUT_IDS.map((layout) => (
                    <button
                      key={layout}
                      type="button"
                      aria-label={i18n._(LAYOUT_LABELS[layout])}
                      title={i18n._(LAYOUT_LABELS[layout])}
                      aria-pressed={layout === page.layout}
                      className={cn(
                        "flex items-center justify-center rounded-md border p-1.5 transition-colors",
                        layout === page.layout
                          ? "border-primary bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted",
                      )}
                      onClick={() =>
                        props.onChange(
                          changeLayout(page, layout, props.candidates),
                        )
                      }
                    >
                      <CalendarLayoutIcon layout={layout} />
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset
                className="space-y-3 disabled:opacity-50"
                disabled={activeCell.work === null}
              >
                <legend className="font-medium text-sm">
                  {cells.length > 1
                    ? t`${activeIndex + 1} 枚目の絵`
                    : t`絵の調整`}
                </legend>
                <div className="flex flex-wrap gap-1.5">
                  {FITS.map((fit) => (
                    <OptionButton
                      key={fit.value}
                      isActive={activeCell.fit === fit.value}
                      onClick={() =>
                        patchCell(activeIndex, {
                          ...DEFAULT_IMAGE_ADJUST,
                          fit: fit.value,
                        })
                      }
                    >
                      {i18n._(fit.label)}
                    </OptionButton>
                  ))}
                </div>
                <AdjustSlider
                  label={t`大きさ`}
                  valueText={`${Math.round(activeCell.zoom * 100)}%`}
                  value={activeCell.zoom}
                  min={MIN_IMAGE_ZOOM}
                  max={MAX_IMAGE_ZOOM}
                  step={0.05}
                  disabled={activePlacement === null}
                  onChange={(zoom) => patchCell(activeIndex, { zoom })}
                />
                <AdjustSlider
                  label={t`左右の位置`}
                  value={activePlacement?.positionX ?? 0.5}
                  min={0}
                  max={1}
                  step={0.01}
                  disabled={!canMoveX}
                  onChange={(positionX) =>
                    patchCell(activeIndex, { positionX })
                  }
                />
                <AdjustSlider
                  label={t`上下の位置`}
                  value={activePlacement?.positionY ?? 0.5}
                  min={0}
                  max={1}
                  step={0.01}
                  disabled={!canMoveY}
                  onChange={(positionY) =>
                    patchCell(activeIndex, { positionY })
                  }
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => patchCell(activeIndex, DEFAULT_IMAGE_ADJUST)}
                >
                  <RotateCcwIcon className="mr-1 size-4" />
                  {t`調整を元に戻す`}
                </Button>
              </fieldset>

              <fieldset className="space-y-2">
                <legend className="font-medium text-sm">{t`余白`}</legend>
                <div className="flex flex-wrap items-center gap-1.5">
                  <OptionButton
                    isActive={page.margin === "BLUR"}
                    onClick={() => props.onChange({ ...page, margin: "BLUR" })}
                  >
                    {t`ぼかした絵`}
                  </OptionButton>
                  <OptionButton
                    isActive={page.margin === "COLOR"}
                    onClick={() => props.onChange({ ...page, margin: "COLOR" })}
                  >
                    {t({ message: `色`, context: "Calendar margin" })}
                  </OptionButton>
                  {page.margin === "COLOR" && (
                    <input
                      type="color"
                      aria-label={t`余白の色`}
                      className="h-8 w-12 cursor-pointer rounded border bg-transparent p-0.5"
                      value={page.marginColor}
                      onChange={(event) =>
                        props.onChange({
                          ...page,
                          marginColor: event.target.value,
                        })
                      }
                    />
                  )}
                </div>
              </fieldset>

              {cells.length > 1 && (
                <fieldset className="space-y-3">
                  <legend className="font-medium text-sm">
                    {t`絵の間のすきま`}
                  </legend>
                  <div className="flex items-center gap-3">
                    <Slider
                      aria-label={t`すきまの広さ`}
                      value={[page.gap]}
                      min={0}
                      max={MAX_CALENDAR_GAP}
                      step={4}
                      onValueChange={([gap]) =>
                        gap !== undefined && props.onChange({ ...page, gap })
                      }
                    />
                    <input
                      type="color"
                      aria-label={t`すきまの色`}
                      className="h-8 w-12 shrink-0 cursor-pointer rounded border bg-transparent p-0.5"
                      value={page.gapColor}
                      onChange={(event) =>
                        props.onChange({
                          ...page,
                          gapColor: event.target.value,
                        })
                      }
                    />
                  </div>
                </fieldset>
              )}

              <div className="flex flex-wrap gap-2 border-t pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    props.onApplyToAll()
                    toast(t`分け方と余白を全部の月に反映しました`)
                  }}
                >
                  <CopyIcon className="mr-1 size-4" />
                  {t`分け方と余白を全部の月に使う`}
                </Button>
                <Button size="sm" className="ml-auto" onClick={props.onClose}>
                  {t`完了`}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {picker !== null && (
        <CalendarWorkPickerDialog
          title={t`${props.month}月に入れる作品を選ぶ`}
          maxCount={picker === "ALL" ? cells.length : 1}
          selectedWorks={
            picker === "ALL"
              ? cells.flatMap((cell) => cell.work ?? [])
              : activeCell.work === null
                ? []
                : [activeCell.work]
          }
          onSelect={(works) => {
            props.onChange(
              picker === "ALL"
                ? setCellWorks(page, works)
                : updateCell(page, activeIndex, {
                    ...DEFAULT_IMAGE_ADJUST,
                    work: works[0] ?? null,
                  }),
            )
          }}
          onClose={() => setPicker(null)}
        />
      )}
    </>
  )
}

function OptionButton(props: {
  isActive: boolean
  onClick(): void
  children: React.ReactNode
}) {
  return (
    <Button
      type="button"
      variant={props.isActive ? "default" : "outline"}
      size="sm"
      aria-pressed={props.isActive}
      onClick={props.onClick}
    >
      {props.children}
    </Button>
  )
}

function AdjustSlider(props: {
  label: string
  valueText?: string
  value: number
  min: number
  max: number
  step: number
  disabled: boolean
  onChange(value: number): void
}) {
  return (
    <div className={cn("space-y-2", props.disabled && "opacity-40")}>
      <div className="flex justify-between text-xs">
        <Label className="text-xs">{props.label}</Label>
        <span className="text-muted-foreground">{props.valueText}</span>
      </div>
      <Slider
        aria-label={props.label}
        value={[props.value]}
        min={props.min}
        max={props.max}
        step={props.step}
        disabled={props.disabled}
        onValueChange={([value]) =>
          value !== undefined && props.onChange(value)
        }
      />
    </div>
  )
}
