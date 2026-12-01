import { useLingui } from "@lingui/react/macro"
import {
  BoxIcon,
  EraserIcon,
  Grid3x3Icon,
  ImagePlusIcon,
  LayersIcon,
  type LucideIcon,
  MagnetIcon,
  MountainIcon,
  PencilIcon,
  RatioIcon,
  Settings2Icon,
  UserRoundIcon,
} from "lucide-react"
import { useRef } from "react"
import { Slider } from "~/components/ui/slider"
import { Switch } from "~/components/ui/switch"
import { cn } from "~/lib/utils"
import { configChipClass } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import { GenerationConfigOutput } from "~/routes/($lang).generation._index/components/config-view/generation-config-output"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import {
  studioPenColors,
  studioPenWidths,
} from "~/routes/($lang).generation_.studio/components/studio-toolbar"

export type StudioSection =
  | "scene"
  | "character"
  | "object"
  | "draw"
  | "layers"
  | "size"
  | "settings"

export const useStudioSectionItems = () => {
  const { t } = useLingui()
  const items: { id: StudioSection; label: string; icon: LucideIcon }[] = [
    { id: "scene", label: t`シーン`, icon: MountainIcon },
    { id: "character", label: t`キャラ`, icon: UserRoundIcon },
    { id: "object", label: t`オブジェクト`, icon: BoxIcon },
    { id: "draw", label: t`描く`, icon: PencilIcon },
    { id: "layers", label: t`レイヤー`, icon: LayersIcon },
    { id: "size", label: t`画像サイズ`, icon: RatioIcon },
    { id: "settings", label: t`設定`, icon: Settings2Icon },
  ]
  return items
}

/**
 * 左の縦のアイコンメニュー（アイコンの下に文字）
 */
export function StudioSideNav(props: {
  section: StudioSection | null
  onChange: (section: StudioSection | null) => void
  layerCount: number
}) {
  const { t } = useLingui()
  const items = useStudioSectionItems()
  return (
    <nav
      aria-label={t`メニュー`}
      className="flex w-[72px] shrink-0 flex-col items-stretch gap-1 border-r bg-muted/30 p-1.5"
      data-testid="studio-side-nav"
    >
      {items.map((item) => {
        const Icon = item.icon
        const isActive = props.section === item.id
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => props.onChange(isActive ? null : item.id)}
            aria-pressed={isActive}
            className={cn(
              "relative flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[10px] leading-tight transition-colors",
              isActive
                ? "bg-fuchsia-500/15 font-semibold text-fuchsia-600 dark:text-fuchsia-300"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="size-5" />
            {item.label}
            {item.id === "layers" && props.layerCount > 0 && (
              <span className="absolute top-1 right-1.5 rounded-full bg-muted-foreground/20 px-1 text-[9px] tabular-nums">
                {props.layerCount}
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )
}

/**
 * 画像サイズ（縦横比のカードと解像度。生成画面と同じ設定）
 */
export function StudioSizePanel() {
  const { t } = useLingui()
  const context = useGenerationContext()
  return (
    <div className="space-y-4" data-testid="studio-size-panel">
      <p className="text-muted-foreground text-xs">
        {t`生成する絵の縦横比と大きさです。3D の画面の白い枠が、この比率になります（生成画面と同じ設定）`}
      </p>
      <GenerationConfigOutput
        modelType={context.config.modelType}
        part="size"
      />
      <div className="border-t pt-3">
        <GenerationConfigOutput
          modelType={context.config.modelType}
          part="count"
        />
      </div>
    </div>
  )
}

/**
 * 描く（ペン・消しゴム・色・太さ、描画レイヤー・背景の画像）
 */
export function StudioDrawPanel(props: {
  tool: "pen" | "eraser" | null
  onChangeTool: (tool: "pen" | "eraser" | null) => void
  penColor: string
  onChangePenColor: (color: string) => void
  penWidth: number
  onChangePenWidth: (width: number) => void
  onAddDrawing: () => void
  onPickBackground: (file: File) => void
}) {
  const { t } = useLingui()
  const fileInputRef = useRef<HTMLInputElement>(null)
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-xs">
        {t`3D の画面の上に線を描きます。描いた線は「描画」のレイヤーになります`}
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() =>
            props.onChangeTool(props.tool === "pen" ? null : "pen")
          }
          className={configChipClass({
            isSelected: props.tool === "pen",
            className: "flex h-12 flex-col gap-0.5 text-xs",
          })}
        >
          <PencilIcon className="size-4" />
          {t`ペン`}
        </button>
        <button
          type="button"
          onClick={() =>
            props.onChangeTool(props.tool === "eraser" ? null : "eraser")
          }
          className={configChipClass({
            isSelected: props.tool === "eraser",
            className: "flex h-12 flex-col gap-0.5 text-xs",
          })}
        >
          <EraserIcon className="size-4" />
          {t`消しゴム`}
        </button>
      </div>
      <div className="space-y-1.5">
        <div className="text-xs">{t`色`}</div>
        <div className="flex flex-wrap gap-1.5">
          {studioPenColors.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => props.onChangePenColor(color)}
              aria-label={color}
              className={cn(
                "size-7 rounded-full border-2",
                props.penColor === color
                  ? "border-fuchsia-500"
                  : "border-transparent ring-1 ring-border",
              )}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="text-xs">{t`太さ`}</div>
        <div className="grid grid-cols-4 gap-1">
          {studioPenWidths.map((width) => (
            <button
              key={width}
              type="button"
              onClick={() => props.onChangePenWidth(width)}
              className={configChipClass({
                isSelected: props.penWidth === width,
                className: "flex h-9 items-center justify-center",
              })}
              aria-label={String(width)}
            >
              <span
                className="rounded-full bg-current"
                style={{ width: 4 + width * 300, height: 4 + width * 300 }}
              />
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1.5 border-t pt-3">
        <button
          type="button"
          onClick={props.onAddDrawing}
          className="flex h-10 items-center justify-center gap-1.5 rounded-lg border text-xs hover:bg-muted"
        >
          <PencilIcon className="size-4" />
          {t`新しい描画レイヤー`}
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex h-10 items-center justify-center gap-1.5 rounded-lg border text-xs hover:bg-muted"
        >
          <ImagePlusIcon className="size-4" />
          {t`背景の画像`}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) props.onPickBackground(file)
            event.target.value = ""
          }}
        />
      </div>
    </div>
  )
}

/**
 * 設定（ガイドライン・グリッド・スナップ・カメラ）
 */
export function StudioSettingsPanel(props: {
  isGridVisible: boolean
  onToggleGrid: () => void
  isSnap: boolean
  onToggleSnap: () => void
  isGuideVisible: boolean
  onToggleGuide: () => void
  guideOpacity: number
  onChangeGuideOpacity: (value: number) => void
  camera: React.ReactNode
}) {
  const { t } = useLingui()
  const row = "flex items-center justify-between gap-2 text-sm"
  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-lg border p-3">
        <label className={row}>
          <span>{t`人形のガイドライン（中心線・輪切り）`}</span>
          <Switch
            checked={props.isGuideVisible}
            onCheckedChange={props.onToggleGuide}
          />
        </label>
        {props.isGuideVisible && (
          <div className="space-y-1">
            <div className="text-muted-foreground text-xs">{t`ガイドラインの濃さ`}</div>
            <Slider
              aria-label={t`ガイドラインの濃さ`}
              min={0.1}
              max={1}
              step={0.05}
              value={[props.guideOpacity]}
              onValueChange={(value) => props.onChangeGuideOpacity(value[0])}
            />
          </div>
        )}
        <label className={row}>
          <span className="flex items-center gap-1.5">
            <Grid3x3Icon className="size-4" />
            {t`グリッド`}
          </span>
          <Switch
            checked={props.isGridVisible}
            onCheckedChange={props.onToggleGrid}
          />
        </label>
        <label className={row}>
          <span className="flex items-center gap-1.5">
            <MagnetIcon className="size-4" />
            {t`スナップ（グリッドに合わせて動かす）`}
          </span>
          <Switch checked={props.isSnap} onCheckedChange={props.onToggleSnap} />
        </label>
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold text-sm">{t`カメラ`}</h3>
        {props.camera}
      </div>
    </div>
  )
}
