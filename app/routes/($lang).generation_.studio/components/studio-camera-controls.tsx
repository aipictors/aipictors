import { useLingui } from "@lingui/react/macro"
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  MinusIcon,
  PlusIcon,
  RotateCcwIcon,
  ScanIcon,
  VideoIcon,
  XIcon,
} from "lucide-react"
import { useRef, useState } from "react"
import { useLocalStorage } from "usehooks-ts"
import { cn } from "~/lib/utils"
import {
  createDefaultCamera,
  type StudioCamera,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

type Props = {
  camera: StudioCamera
  onChange: (camera: Partial<StudioCamera>) => void
  onFit: () => void
  isCompact?: boolean
  /** パネルの中に置く（開閉ボタン・ヒントなし、位置は固定しない） */
  asPanel?: boolean
  /** 回る中心（選択中の人物。なければ今の注視点のまま） */
  focus?: { x: number; y: number; z: number } | null
}

const normalize = (value: number) => ((((value + 180) % 360) + 360) % 360) - 180

/** 向きの名前（人物の前・右・後・左のどちら側から見ているか） */
const directionOf = (azimuth: number) => {
  const a = normalize(azimuth)
  if (Math.abs(a) <= 45) return "front"
  if (Math.abs(a) >= 135) return "back"
  return a < 0 ? "right" : "left"
}

/** ボタンを押している間、連続で動かす */
const useHold = (action: () => void) => {
  const actionRef = useRef(action)
  actionRef.current = action
  const timer = useRef<number | null>(null)
  const stop = () => {
    if (timer.current !== null) window.clearInterval(timer.current)
    timer.current = null
  }
  return {
    onPointerDown: () => {
      actionRef.current()
      stop()
      timer.current = window.setInterval(() => actionRef.current(), 90)
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") actionRef.current()
    },
  }
}

/**
 * 水平 360° のダイヤル（真上から見た図。人物が中心で、カメラの位置の点をドラッグして一周できる）
 */
function StudioAzimuthDial(props: {
  azimuth: number
  size: number
  labels: Record<"front" | "right" | "back" | "left", string>
  onChange: (azimuth: number) => void
}) {
  const { size } = props
  const c = size / 2
  const r = c - 10
  const a = (props.azimuth * Math.PI) / 180
  const handle = { x: c + Math.sin(a) * r, y: c + Math.cos(a) * r }
  const dragging = useRef(false)
  const setFromPointer = (event: React.PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const dx = event.clientX - box.left - box.width / 2
    const dy = event.clientY - box.top - box.height / 2
    props.onChange(Math.round((Math.atan2(dx, dy) * 180) / Math.PI))
  }
  const ticks = Array.from({ length: 24 }, (_, i) => i * 15)
  const direction = directionOf(props.azimuth)
  return (
    <svg
      width={size}
      height={size}
      className="pointer-events-auto touch-none select-none rounded-full bg-black/55 backdrop-blur"
      role="slider"
      aria-label={props.labels[direction]}
      aria-valuemin={-180}
      aria-valuemax={180}
      aria-valuenow={Math.round(normalize(props.azimuth))}
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") props.onChange(props.azimuth + 5)
        if (event.key === "ArrowRight") props.onChange(props.azimuth - 5)
      }}
      onPointerDown={(event) => {
        dragging.current = true
        event.currentTarget.setPointerCapture(event.pointerId)
        setFromPointer(event)
      }}
      onPointerMove={(event) => dragging.current && setFromPointer(event)}
      onPointerUp={() => {
        dragging.current = false
      }}
      onPointerCancel={() => {
        dragging.current = false
      }}
      data-testid="studio-azimuth-dial"
    >
      <circle
        cx={c}
        cy={c}
        r={r}
        fill="none"
        stroke="white"
        strokeOpacity={0.5}
      />
      {ticks.map((deg) => {
        const t = (deg * Math.PI) / 180
        const major = deg % 90 === 0
        const r2 = r - (major ? 7 : 4)
        return (
          <line
            key={deg}
            x1={c + Math.sin(t) * r}
            y1={c + Math.cos(t) * r}
            x2={c + Math.sin(t) * r2}
            y2={c + Math.cos(t) * r2}
            stroke="white"
            strokeOpacity={major ? 0.9 : 0.4}
          />
        )
      })}
      {/* 人物（真上から見た印。前＝下） */}
      <circle cx={c} cy={c} r={7} fill="#e879f9" />
      <path
        d={`M${c - 4} ${c + 8} L${c} ${c + 14} L${c + 4} ${c + 8}Z`}
        fill="#e879f9"
      />
      <text x={c} y={c + r - 12} textAnchor="middle" fontSize={9} fill="white">
        {props.labels.front}
      </text>
      <text x={c} y={c - r + 18} textAnchor="middle" fontSize={9} fill="white">
        {props.labels.back}
      </text>
      <text
        x={c - r + 11}
        y={c + 3}
        textAnchor="middle"
        fontSize={9}
        fill="white"
      >
        {props.labels.right}
      </text>
      <text
        x={c + r - 11}
        y={c + 3}
        textAnchor="middle"
        fontSize={9}
        fill="white"
      >
        {props.labels.left}
      </text>
      <line
        x1={c}
        y1={c}
        x2={handle.x}
        y2={handle.y}
        stroke="#e879f9"
        strokeOpacity={0.6}
      />
      <circle
        cx={handle.x}
        cy={handle.y}
        r={7}
        fill="#fff"
        stroke="#d946ef"
        strokeWidth={3}
      />
    </svg>
  )
}

/** カメラの角度を、ビューポートの隅から 1 タップで変える（左右 15°・上下 10°・ズーム 15%） */
export const studioCameraNudges = {
  azimuth: 15,
  elevation: 10,
  zoom: 1.15,
} as const

const clampElevation = (value: number) => Math.max(-60, Math.min(89, value))
const clampDistance = (value: number) => Math.max(0.5, Math.min(30, value))

const quickPresets: { id: string; camera: Partial<StudioCamera> }[] = [
  { id: "front", camera: { azimuth: 0, elevation: 5, roll: 0 } },
  { id: "side", camera: { azimuth: 90, elevation: 5, roll: 0 } },
  { id: "top", camera: { azimuth: 0, elevation: 89, roll: 0 } },
  { id: "low", camera: { azimuth: 15, elevation: -25, roll: 0 } },
  { id: "high", camera: { azimuth: 25, elevation: 40, roll: 0 } },
]

/**
 * 3D の画面の隅に常に出すカメラの操作（回す・上下・ズーム・もとに戻す・ワンタップの向き）。
 * パネルを探さなくても角度を変えられる
 */
export function StudioCameraControls(props: Props) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)
  const [isHintClosed, setIsHintClosed] = useLocalStorage(
    "generation-studio-camera-hint",
    false,
  )
  const { camera } = props
  const button =
    "flex items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75 active:bg-black/85"
  const size = props.isCompact ? "size-11" : "size-9"
  const rotate = (delta: number) =>
    props.onChange({
      azimuth: normalize(camera.azimuth + delta),
      ...(props.focus ? { target: props.focus } : {}),
    })
  const left = useHold(() => rotate(5))
  const right = useHold(() => rotate(-5))
  const dirLabels = {
    front: t`前`,
    right: t`右`,
    back: t`後`,
    left: t`左`,
  }
  const direction = directionOf(camera.azimuth)
  const presetLabels: Record<string, string> = {
    front: t`正面`,
    side: t`横`,
    top: t`上`,
    low: t`あおり`,
    high: t`俯瞰`,
  }

  if (!props.asPanel && props.isCompact && !isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={t`カメラの操作を開く`}
        title={t`カメラの操作を開く`}
        data-testid="studio-camera-toggle"
        className="absolute bottom-36 left-2 z-10 flex size-11 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur active:bg-black/80"
      >
        <VideoIcon className="size-5" />
      </button>
    )
  }

  return (
    <div
      className={cn(
        "flex flex-col items-start gap-2",
        !props.asPanel && "pointer-events-none absolute left-2 z-10 gap-1.5",
        !props.asPanel && (props.isCompact ? "bottom-36" : "bottom-2"),
      )}
      data-testid="studio-camera-controls"
    >
      {!props.asPanel && !isHintClosed && !props.isCompact && (
        <div className="pointer-events-auto flex max-w-64 items-start gap-1.5 rounded-lg bg-black/70 px-2.5 py-1.5 text-[11px] text-white leading-snug">
          <span>
            {props.isCompact
              ? t`1 本指のドラッグで回転、2 本指でズーム。右のボタンでも動かせます`
              : t`ドラッグで回転、ホイールでズーム、右ドラッグで移動。ボタンでも動かせます`}
          </span>
          <button
            type="button"
            onClick={() => setIsHintClosed(true)}
            aria-label={t`閉じる`}
            className="shrink-0 rounded-full p-0.5 hover:bg-white/20"
          >
            <XIcon className="size-3" />
          </button>
        </div>
      )}
      {!props.asPanel && props.isCompact && (
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label={t`カメラの操作をたたむ`}
          className="pointer-events-auto flex size-11 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur"
        >
          <XIcon className="size-5" />
        </button>
      )}
      <div className="pointer-events-auto flex flex-wrap items-center gap-2">
        <StudioAzimuthDial
          azimuth={camera.azimuth}
          size={props.isCompact ? 84 : 96}
          labels={dirLabels}
          onChange={(azimuth) =>
            props.onChange({
              azimuth: normalize(azimuth),
              ...(props.focus ? { target: props.focus } : {}),
            })
          }
        />
        <div className="flex flex-col items-center gap-1 rounded-full bg-black/55 px-1.5 py-2 text-[10px] text-white">
          <span>{t`上`}</span>
          <input
            type="range"
            min={-60}
            max={89}
            step={1}
            value={camera.elevation}
            onChange={(event) =>
              props.onChange({ elevation: Number(event.target.value) })
            }
            aria-label={t`上下の角度`}
            data-testid="studio-elevation-slider"
            className="h-16 w-4 touch-none"
            style={{ writingMode: "vertical-lr", direction: "rtl" }}
          />
          <span>{t`下`}</span>
        </div>
        <span
          className="rounded-md bg-black/60 px-2 py-1 text-[11px] text-white"
          data-testid="studio-direction-label"
        >
          {t`${dirLabels[direction]}から見ています（${Math.round(normalize(camera.azimuth))}°）`}
        </span>
      </div>
      <div className="pointer-events-auto flex flex-wrap gap-1">
        {quickPresets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => props.onChange(preset.camera)}
            className={cn(
              "rounded-full bg-black/55 px-3 text-[11px] text-white backdrop-blur hover:bg-black/75",
              props.isCompact ? "h-11" : "h-7",
            )}
            data-testid={`studio-camera-${preset.id}`}
          >
            {presetLabels[preset.id]}
          </button>
        ))}
      </div>
      <div className="pointer-events-auto flex items-end gap-1.5">
        <div className="grid grid-cols-3 gap-1">
          <span />
          <button
            type="button"
            className={cn(button, size)}
            aria-label={t`上から見る`}
            title={t`上から見る`}
            onClick={() =>
              props.onChange({
                elevation: clampElevation(
                  camera.elevation + studioCameraNudges.elevation,
                ),
              })
            }
          >
            <ChevronUpIcon className="size-5" />
          </button>
          <span />
          <button
            type="button"
            className={cn(button, size)}
            aria-label={t`左に回る`}
            title={t`左に回る`}
            {...left}
          >
            <ChevronLeftIcon className="size-5" />
          </button>
          <button
            type="button"
            className={cn(button, size)}
            aria-label={t`カメラを最初の向きに戻す`}
            title={t`カメラを最初の向きに戻す`}
            onClick={() => {
              const initial = createDefaultCamera()
              props.onChange({
                azimuth: initial.azimuth,
                elevation: initial.elevation,
                roll: 0,
                distance: initial.distance,
                target: initial.target,
              })
            }}
            data-testid="studio-camera-reset"
          >
            <RotateCcwIcon className="size-4" />
          </button>
          <button
            type="button"
            className={cn(button, size)}
            aria-label={t`右に回る`}
            title={t`右に回る`}
            {...right}
          >
            <ChevronRightIcon className="size-5" />
          </button>
          <span />
          <button
            type="button"
            className={cn(button, size)}
            aria-label={t`下から見る`}
            title={t`下から見る`}
            onClick={() =>
              props.onChange({
                elevation: clampElevation(
                  camera.elevation - studioCameraNudges.elevation,
                ),
              })
            }
          >
            <ChevronDownIcon className="size-5" />
          </button>
          <span />
        </div>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            className={cn(button, size)}
            aria-label={t`ズームイン`}
            title={t`ズームイン`}
            onClick={() =>
              props.onChange({
                distance: clampDistance(
                  camera.distance / studioCameraNudges.zoom,
                ),
              })
            }
          >
            <PlusIcon className="size-5" />
          </button>
          <button
            type="button"
            className={cn(button, size)}
            aria-label={t`ズームアウト`}
            title={t`ズームアウト`}
            onClick={() =>
              props.onChange({
                distance: clampDistance(
                  camera.distance * studioCameraNudges.zoom,
                ),
              })
            }
          >
            <MinusIcon className="size-5" />
          </button>
          <button
            type="button"
            className={cn(button, size)}
            aria-label={t`人物が収まるように合わせる`}
            title={t`人物が収まるように合わせる`}
            onClick={props.onFit}
          >
            <ScanIcon className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
