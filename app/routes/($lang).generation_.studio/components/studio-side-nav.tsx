import { useLingui } from "@lingui/react/macro"
import {
  BoxIcon,
  EraserIcon,
  Grid3x3Icon,
  ArrowDownToLineIcon,
  ArrowUpToLineIcon,
  CopyIcon,
  ImagePlusIcon,
  Trash2Icon,
  LayersIcon,
  type LucideIcon,
  MagnetIcon,
  MountainIcon,
  PencilIcon,
  RatioIcon,
  Settings2Icon,
  SlidersHorizontalIcon,
  UserRoundIcon,
  VideoIcon,
  XIcon,
} from "lucide-react"
import { useRef, useState } from "react"
import { StudioPoseIcon } from "~/routes/($lang).generation_.studio/components/studio-pose-icon"
import { Slider } from "~/components/ui/slider"
import { Switch } from "~/components/ui/switch"
import { cn } from "~/lib/utils"
import { normalizeAngle } from "~/routes/($lang).generation_.studio/utils/studio-drawing"
import { useDrawingImageSrc } from "~/routes/($lang).generation_.studio/utils/studio-scene-store"
import type { StudioDrawingImage } from "~/routes/($lang).generation_.studio/utils/studio-state"
import { configChipClass } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import { GenerationConfigOutput } from "~/routes/($lang).generation._index/components/config-view/generation-config-output"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import {
  studioPenColors,
  studioPenWidths,
} from "~/routes/($lang).generation_.studio/components/studio-toolbar"

export type StudioSection =
  | "character"
  | "pose"
  | "object"
  | "scene"
  | "camera"
  | "draw"
  | "layers"
  | "detail"
  | "settings"

export const useStudioSectionItems = () => {
  const { t } = useLingui()
  const items: { id: StudioSection; label: string; icon: LucideIcon }[] = [
    { id: "character", label: t`キャラを追加`, icon: UserRoundIcon },
    { id: "pose", label: t`ポーズ`, icon: StudioPoseIcon as LucideIcon },
    { id: "object", label: t`オブジェクトを追加`, icon: BoxIcon },
    { id: "scene", label: t`シーン・背景`, icon: MountainIcon },
    { id: "camera", label: t`カメラ`, icon: VideoIcon },
    { id: "draw", label: t`描く`, icon: PencilIcon },
    { id: "layers", label: t`レイヤー`, icon: LayersIcon },
    {
      id: "detail",
      label: t`選んだものの設定（ポーズ・手・表情）`,
      icon: SlidersHorizontalIcon,
    },
    {
      id: "settings",
      label: t`設定（サイズ・守り方・おまかせ）`,
      icon: Settings2Icon,
    },
  ]
  return items
}

/**
 * 左端に浮かぶ縦長の丸いツールバー（アイコンだけ。PC はツールチップ、スマホは長押しでラベル）。
 * 押したツールのパネルだけが 1 つ開く
 */
export function StudioSideNav(props: {
  section: StudioSection | null
  onChange: (section: StudioSection | null) => void
  layerCount: number
  hasSelection: boolean
  onDeselect?: () => void
  isCompact?: boolean
}) {
  const { t } = useLingui()
  const items = useStudioSectionItems().filter(
    (item) => item.id !== "detail" || props.hasSelection,
  )
  const [peek, setPeek] = useState<StudioSection | null>(null)
  const pressTimer = useRef<number | null>(null)
  const clearPress = () => {
    if (pressTimer.current !== null) window.clearTimeout(pressTimer.current)
    pressTimer.current = null
  }
  return (
    <nav
      aria-label={t`ツール`}
      className={cn(
        "absolute left-2 z-20 flex flex-col items-center gap-0.5 rounded-full bg-neutral-900/70 p-1 shadow-lg ring-1 ring-white/10 backdrop-blur",
        props.isCompact ? "top-14" : "top-1/2 -translate-y-1/2",
      )}
      data-testid="studio-side-nav"
    >
      {items.map((item) => {
        const Icon = item.icon
        const isActive = props.section === item.id
        return (
          <div key={item.id} className="group relative">
            <button
              type="button"
              onClick={() => props.onChange(isActive ? null : item.id)}
              onPointerDown={(event) => {
                if (event.pointerType !== "touch") return
                clearPress()
                pressTimer.current = window.setTimeout(() => {
                  setPeek(item.id)
                  window.setTimeout(() => setPeek(null), 1400)
                }, 450)
              }}
              onPointerUp={clearPress}
              onPointerLeave={clearPress}
              onPointerCancel={clearPress}
              aria-label={item.label}
              aria-pressed={isActive}
              data-testid={`studio-tool-${item.id}`}
              className={cn(
                "relative flex items-center justify-center rounded-full transition-colors",
                props.isCompact ? "size-11" : "size-10",
                isActive
                  ? "bg-violet-500 text-white"
                  : "text-white/80 hover:bg-white/15 hover:text-white",
              )}
            >
              <Icon className="size-5" />
              {item.id === "layers" && props.layerCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-4 rounded-full bg-white/90 px-1 text-center text-[9px] text-neutral-900 tabular-nums leading-4">
                  {props.layerCount}
                </span>
              )}
            </button>
            <span
              className={cn(
                "pointer-events-none absolute top-1/2 left-full ml-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-neutral-900/90 px-2 py-1 text-[11px] text-white shadow",
                peek === item.id ? "block" : "hidden md:group-hover:block",
              )}
              role="tooltip"
            >
              {item.label}
            </span>
          </div>
        )
      })}
      {props.hasSelection && props.onDeselect && (
        <button
          type="button"
          onClick={props.onDeselect}
          title={t`選択を外す`}
          aria-label={t`選択を外す`}
          data-testid="studio-deselect-rail"
          className="mt-1 flex w-12 flex-col items-center gap-0.5 rounded-full bg-white px-1 py-1.5 font-semibold text-[10px] text-neutral-900 leading-none"
        >
          <XIcon className="size-4" />
          {t`選択解除`}
        </button>
      )}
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

function DrawingImageThumb(props: { id: string }) {
  const src = useDrawingImageSrc(props.id)
  if (src === null) return <span className="size-full rounded bg-muted" />
  return <img src={src} alt="" className="size-full rounded object-cover" />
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
  onInsertImage: (file: File) => void
  images: StudioDrawingImage[]
  frameAspect: number
  selectedImage: StudioDrawingImage | null
  onSelectImage: (id: string | null) => void
  onChangeImage: (image: StudioDrawingImage) => void
  onDeleteImage: (id: string) => void
  onDuplicateImage: (id: string) => void
  onReorderImage: (id: string, to: "front" | "back") => void
}) {
  const { t } = useLingui()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)
  const image = props.selectedImage
  const numberField = (
    label: string,
    value: number,
    onChange: (value: number) => void,
    options: { min: number; max: number; step?: number },
  ) => (
    <label className="space-y-0.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <input
        type="number"
        key={`${label}-${value}`}
        defaultValue={value}
        min={options.min}
        max={options.max}
        step={options.step ?? 1}
        className="h-8 w-full rounded-md border bg-background px-2 text-sm"
        onBlur={(event) => {
          const next = Number(event.target.value)
          if (Number.isFinite(next)) {
            onChange(Math.min(options.max, Math.max(options.min, next)))
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur()
        }}
      />
    </label>
  )
  const widthPercent = image ? Math.round(image.width * 1000) / 10 : 0
  const heightPercent = image
    ? Math.round(image.width * image.ratio * props.frameAspect * 1000) / 10
    : 0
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
        <button
          type="button"
          data-testid="studio-insert-photo"
          onClick={() => photoInputRef.current?.click()}
          className="col-span-2 flex h-10 items-center justify-center gap-1.5 rounded-lg border border-fuchsia-500/60 text-xs hover:bg-muted"
        >
          <ImagePlusIcon className="size-4" />
          {t`写真を入れる`}
        </button>
        <input
          ref={photoInputRef}
          data-testid="studio-photo-input"
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) props.onInsertImage(file)
            event.target.value = ""
          }}
        />
      </div>
      <p className="text-[11px] text-muted-foreground">
        {t`写真は画面にドラッグしたり、貼り付け（Ctrl/Cmd+V）でも入れられます。入れた写真は 3D の画面の見本・サムネイルに重なりますが、生成にはまだ送られず、シーンの共有にも含まれません（このブラウザの中だけに保存されます）。他の人が撮った写真・実在の人物の写真は、権利や肖像に気をつけてください`}
      </p>
      {props.images.length > 1 && (
        <div className="flex flex-wrap gap-1">
          {props.images.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => props.onSelectImage(item.id)}
              className={configChipClass({
                isSelected: item.id === image?.id,
                className: "flex size-10 items-center justify-center p-0.5",
              })}
              aria-label={`${t`写真`} ${index + 1}`}
            >
              <DrawingImageThumb id={item.id} />
            </button>
          ))}
        </div>
      )}
      {image && (
        <div
          className="space-y-3 rounded-lg border p-3"
          data-testid="studio-image-panel"
        >
          <div className="text-xs">{t`選んでいる写真`}</div>
          <div className="grid grid-cols-3 gap-1.5">
            {numberField(
              `${t`幅`} %`,
              widthPercent,
              (value) => props.onChangeImage({ ...image, width: value / 100 }),
              { min: 2, max: 400, step: 0.1 },
            )}
            {numberField(
              `${t`高さ`} %`,
              heightPercent,
              (value) =>
                props.onChangeImage({
                  ...image,
                  ratio: value / 100 / (image.width * props.frameAspect),
                }),
              { min: 2, max: 400, step: 0.1 },
            )}
            {numberField(
              `${t`角度`} °`,
              image.rotation,
              (value) =>
                props.onChangeImage({
                  ...image,
                  rotation: normalizeAngle(value),
                }),
              { min: -180, max: 180, step: 1 },
            )}
          </div>
          <div className="space-y-1">
            <div className="text-muted-foreground text-xs">{t`不透明度`}</div>
            <Slider
              aria-label={t`不透明度`}
              min={0.05}
              max={1}
              step={0.05}
              value={[image.opacity]}
              onValueChange={(value) =>
                props.onChangeImage({ ...image, opacity: value[0] })
              }
            />
          </div>
          <div className="grid grid-cols-4 gap-1">
            <button
              type="button"
              aria-label={t`前面へ`}
              title={t`前面へ`}
              onClick={() => props.onReorderImage(image.id, "front")}
              className="flex h-9 items-center justify-center rounded-md border hover:bg-muted"
            >
              <ArrowUpToLineIcon className="size-4" />
            </button>
            <button
              type="button"
              aria-label={t`背面へ`}
              title={t`背面へ`}
              onClick={() => props.onReorderImage(image.id, "back")}
              className="flex h-9 items-center justify-center rounded-md border hover:bg-muted"
            >
              <ArrowDownToLineIcon className="size-4" />
            </button>
            <button
              type="button"
              aria-label={t`複製`}
              title={t`複製`}
              onClick={() => props.onDuplicateImage(image.id)}
              className="flex h-9 items-center justify-center rounded-md border hover:bg-muted"
            >
              <CopyIcon className="size-4" />
            </button>
            <button
              type="button"
              aria-label={t`削除`}
              title={t`削除`}
              data-testid="studio-image-delete"
              onClick={() => props.onDeleteImage(image.id)}
              className="flex h-9 items-center justify-center rounded-md border text-destructive hover:bg-muted"
            >
              <Trash2Icon className="size-4" />
            </button>
          </div>
        </div>
      )}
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
