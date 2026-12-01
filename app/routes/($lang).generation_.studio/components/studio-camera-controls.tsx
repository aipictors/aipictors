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
  XIcon,
} from "lucide-react"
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
}

/** カメラの角度を、ビューポートの隅から 1 タップで変える（左右 15°・上下 10°・ズーム 15%） */
export const studioCameraNudges = {
  azimuth: 15,
  elevation: 10,
  zoom: 1.15,
} as const

const clampElevation = (value: number) => Math.max(-80, Math.min(89, value))
const clampDistance = (value: number) => Math.max(0.5, Math.min(30, value))

const quickPresets: { id: string; camera: Partial<StudioCamera> }[] = [
  { id: "front", camera: { azimuth: 0, elevation: 5, roll: 0 } },
  { id: "side", camera: { azimuth: 90, elevation: 5, roll: 0 } },
  { id: "top", camera: { azimuth: 0, elevation: 80, roll: 0 } },
  { id: "low", camera: { azimuth: 15, elevation: -25, roll: 0 } },
  { id: "high", camera: { azimuth: 25, elevation: 40, roll: 0 } },
]

/**
 * 3D の画面の隅に常に出すカメラの操作（回す・上下・ズーム・もとに戻す・ワンタップの向き）。
 * パネルを探さなくても角度を変えられる
 */
export function StudioCameraControls(props: Props) {
  const { t } = useLingui()
  const [isHintClosed, setIsHintClosed] = useLocalStorage(
    "generation-studio-camera-hint",
    false,
  )
  const { camera } = props
  const button =
    "flex items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75 active:bg-black/85"
  const size = props.isCompact ? "size-10" : "size-9"
  const presetLabels: Record<string, string> = {
    front: t`正面`,
    side: t`横`,
    top: t`上`,
    low: t`あおり`,
    high: t`俯瞰`,
  }

  return (
    <div
      className={cn(
        "pointer-events-none absolute left-2 z-10 flex flex-col items-start gap-1.5",
        props.isCompact ? "bottom-16" : "bottom-2",
      )}
      data-testid="studio-camera-controls"
    >
      {!isHintClosed && (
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
      <div className="pointer-events-auto flex flex-wrap gap-1">
        {quickPresets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => props.onChange(preset.camera)}
            className="h-7 rounded-full bg-black/55 px-2.5 text-[11px] text-white backdrop-blur hover:bg-black/75"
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
            onClick={() =>
              props.onChange({
                azimuth: camera.azimuth + studioCameraNudges.azimuth,
              })
            }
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
            onClick={() =>
              props.onChange({
                azimuth: camera.azimuth - studioCameraNudges.azimuth,
              })
            }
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
