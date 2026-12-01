import { useLingui } from "@lingui/react/macro"
import {
  EraserIcon,
  Grid3x3Icon,
  Hand,
  type LucideIcon,
  MagnetIcon,
  MousePointer2Icon,
  Move3dIcon,
  PencilIcon,
  Redo2Icon,
  Rotate3dIcon,
  Scale3dIcon,
  Undo2Icon,
} from "lucide-react"
import { cn } from "~/lib/utils"
import { configAccentSelected } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"

/** 3D の画面での操作の道具 */
export type StudioTool =
  | "select"
  | "translate"
  | "rotate"
  | "scale"
  | "pose"
  | "pen"
  | "eraser"

export const studioPenColors = [
  "#111111",
  "#ffffff",
  "#ff4f79",
  "#3b82f6",
  "#22c55e",
  "#facc15",
]

export const studioPenWidths = [0.004, 0.01, 0.02, 0.04]

type Props = {
  tool: StudioTool
  onChangeTool: (tool: StudioTool) => void
  penColor: string
  onChangePenColor: (color: string) => void
  penWidth: number
  onChangePenWidth: (width: number) => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  isGridVisible: boolean
  onToggleGrid: () => void
  isSnap: boolean
  onToggleSnap: () => void
  /** 横に並べる（スマホの上の段） */
  orientation?: "vertical" | "horizontal"
  className?: string
}

/**
 * 左の縦の道具（選択・移動・回転・拡大縮小・関節・ペン・消しゴム、元に戻す・やり直す、グリッド・スナップ）
 */
export function StudioToolbar(props: Props) {
  const { t } = useLingui()

  const isVertical = props.orientation !== "horizontal"

  const tools: {
    id: StudioTool
    label: string
    icon: LucideIcon
    shortcut: string
  }[] = [
    { id: "select", label: t`選択`, icon: MousePointer2Icon, shortcut: "V" },
    { id: "translate", label: t`移動`, icon: Move3dIcon, shortcut: "W" },
    { id: "rotate", label: t`回転`, icon: Rotate3dIcon, shortcut: "E" },
    { id: "scale", label: t`拡大縮小`, icon: Scale3dIcon, shortcut: "R" },
    { id: "pose", label: t`関節を曲げる`, icon: Hand, shortcut: "P" },
    { id: "pen", label: t`ペン`, icon: PencilIcon, shortcut: "B" },
    { id: "eraser", label: t`消しゴム`, icon: EraserIcon, shortcut: "X" },
  ]

  const buttonClass = (isActive: boolean) =>
    cn(
      "flex size-11 shrink-0 items-center justify-center rounded-lg border transition-colors md:size-10",
      isActive
        ? configAccentSelected
        : "border-transparent bg-background/90 text-muted-foreground hover:bg-muted hover:text-foreground",
    )

  const isDrawing = props.tool === "pen" || props.tool === "eraser"

  return (
    <div
      className={cn(
        "flex gap-1 rounded-xl border bg-background/85 p-1 shadow-sm backdrop-blur",
        isVertical ? "flex-col" : "flex-row overflow-x-auto",
        props.className,
      )}
    >
      {tools.map((item) => {
        const Icon = item.icon
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => props.onChangeTool(item.id)}
            className={buttonClass(props.tool === item.id)}
            aria-label={item.label}
            aria-pressed={props.tool === item.id}
            title={`${item.label} (${item.shortcut})`}
          >
            <Icon className="size-5" />
          </button>
        )
      })}
      {isDrawing && (
        <div
          className={cn(
            "flex gap-1",
            isVertical ? "flex-col items-center py-1" : "items-center px-1",
          )}
        >
          {props.tool === "pen" &&
            studioPenColors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => props.onChangePenColor(color)}
                aria-label={color}
                className={cn(
                  "size-6 shrink-0 rounded-full border-2",
                  props.penColor === color
                    ? "border-fuchsia-500"
                    : "border-border",
                )}
                style={{ backgroundColor: color }}
              />
            ))}
          {studioPenWidths.map((width) => (
            <button
              key={width}
              type="button"
              onClick={() => props.onChangePenWidth(width)}
              aria-label={t`太さ ${Math.round(width * 1000)}`}
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-md",
                props.penWidth === width ? "bg-muted" : "",
              )}
            >
              <span
                className="rounded-full bg-foreground"
                style={{ width: 4 + width * 300, height: 4 + width * 300 }}
              />
            </button>
          ))}
        </div>
      )}
      <div
        className={cn(
          "bg-border",
          isVertical ? "my-1 h-px w-full" : "mx-1 h-full w-px",
        )}
      />
      <button
        type="button"
        onClick={props.onUndo}
        disabled={!props.canUndo}
        className={cn(buttonClass(false), "disabled:opacity-40")}
        aria-label={t`元に戻す`}
        title={`${t`元に戻す`} (Ctrl+Z)`}
      >
        <Undo2Icon className="size-5" />
      </button>
      <button
        type="button"
        onClick={props.onRedo}
        disabled={!props.canRedo}
        className={cn(buttonClass(false), "disabled:opacity-40")}
        aria-label={t`やり直す`}
        title={`${t`やり直す`} (Ctrl+Shift+Z)`}
      >
        <Redo2Icon className="size-5" />
      </button>
      <button
        type="button"
        onClick={props.onToggleGrid}
        className={buttonClass(props.isGridVisible)}
        aria-label={t`グリッド`}
        aria-pressed={props.isGridVisible}
        title={t`グリッド`}
      >
        <Grid3x3Icon className="size-5" />
      </button>
      <button
        type="button"
        onClick={props.onToggleSnap}
        className={buttonClass(props.isSnap)}
        aria-label={t`スナップ`}
        aria-pressed={props.isSnap}
        title={t`スナップ`}
      >
        <MagnetIcon className="size-5" />
      </button>
    </div>
  )
}
