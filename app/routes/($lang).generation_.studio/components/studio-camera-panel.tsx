import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { ScanIcon } from "lucide-react"
import { Slider } from "~/components/ui/slider"
import { cn } from "~/lib/utils"
import {
  type StudioCamera,
  toFocalLength,
  toFov,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

export const studioCameraPresets: {
  id: string
  label: MessageDescriptor
  camera: Partial<StudioCamera>
}[] = [
  {
    id: "front",
    label: msg`正面`,
    camera: { azimuth: 0, elevation: 5, roll: 0 },
  },
  {
    id: "diagonal",
    label: msg`斜め`,
    camera: { azimuth: 35, elevation: 10, roll: 0 },
  },
  {
    id: "side",
    label: msg({ message: "横", context: "Side" }),
    camera: { azimuth: 90, elevation: 5, roll: 0 },
  },
  {
    id: "back",
    label: msg`後ろ`,
    camera: { azimuth: 180, elevation: 8, roll: 0 },
  },
  { id: "above", label: msg`見下ろし`, camera: { elevation: 45 } },
  { id: "below", label: msg`あおり`, camera: { elevation: -20 } },
]

/** よく使う焦点距離（mm） */
const focalLengths = [24, 35, 50, 85, 135]

type Props = {
  camera: StudioCamera
  onChange: (camera: Partial<StudioCamera>, mergeKey?: string) => void
  onFit: () => void
  className?: string
}

/**
 * カメラ（焦点距離・画角・傾き・プリセット）
 */
export function StudioCameraPanel(props: Props) {
  const { t } = useLingui()
  const focalLength = toFocalLength(props.camera.fov)

  return (
    <section className={cn("space-y-3", props.className)}>
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <span>{t`焦点距離`}</span>
          <span className="text-muted-foreground tabular-nums">
            {focalLength}mm ・ FOV {Math.round(props.camera.fov)}°
          </span>
        </div>
        <Slider
          aria-label={t`焦点距離`}
          min={14}
          max={135}
          step={1}
          value={[focalLength]}
          onValueChange={(value) =>
            props.onChange({ fov: toFov(value[0]) }, "camera-fov")
          }
        />
        <div className="flex gap-1">
          {focalLengths.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => props.onChange({ fov: toFov(value) })}
              className={cn(
                "h-7 flex-1 rounded-md border text-[11px]",
                focalLength === value
                  ? "bg-muted font-semibold"
                  : "bg-background hover:bg-muted",
              )}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <span>{t`傾き`}</span>
          <span className="text-muted-foreground tabular-nums">
            {Math.round(props.camera.roll)}°
          </span>
        </div>
        <Slider
          aria-label={t`傾き`}
          min={-45}
          max={45}
          step={1}
          value={[props.camera.roll]}
          onValueChange={(value) =>
            props.onChange({ roll: value[0] }, "camera-roll")
          }
        />
      </div>
      <div className="grid grid-cols-3 gap-1">
        {studioCameraPresets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => props.onChange(preset.camera)}
            className="h-8 rounded-md border bg-background text-xs hover:bg-muted"
          >
            {t(preset.label)}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={props.onFit}
        className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md border bg-background text-xs hover:bg-muted"
      >
        <ScanIcon className="size-4" />
        {t`人物が収まるように合わせる`}
      </button>
    </section>
  )
}

type CubeProps = {
  camera: StudioCamera
  onChange: (camera: Partial<StudioCamera>) => void
  className?: string
}

/**
 * ViewCube（今の向きを小さな箱で見せ、面を押すとその向きから見る）
 */
export function StudioViewCube(props: CubeProps) {
  const { t } = useLingui()
  const size = 56
  const half = size / 2
  const faces: {
    label: string
    transform: string
    camera: Partial<StudioCamera>
  }[] = [
    {
      label: t`前`,
      transform: `translateZ(${half}px)`,
      camera: { azimuth: 0, elevation: 0 },
    },
    {
      label: t`後`,
      transform: `rotateY(180deg) translateZ(${half}px)`,
      camera: { azimuth: 180, elevation: 0 },
    },
    {
      label: t`右`,
      transform: `rotateY(-90deg) translateZ(${half}px)`,
      camera: { azimuth: -90, elevation: 0 },
    },
    {
      label: t`左`,
      transform: `rotateY(90deg) translateZ(${half}px)`,
      camera: { azimuth: 90, elevation: 0 },
    },
    {
      label: t`上`,
      transform: `rotateX(90deg) translateZ(${half}px)`,
      camera: { elevation: 89 },
    },
    {
      label: t`下`,
      transform: `rotateX(-90deg) translateZ(${half}px)`,
      camera: { elevation: -45 },
    },
  ]

  return (
    <div
      className={cn("select-none", props.className)}
      style={{ width: size, height: size, perspective: 260 }}
      role="group"
      aria-label={t`向きの箱（面を押すとその向きから見ます）`}
    >
      <div
        className="relative size-full"
        style={{
          transformStyle: "preserve-3d",
          // 見下ろすと上の面が見えるように、高さの角度は逆向きに回す
          transform: `rotateX(${-props.camera.elevation}deg) rotateY(${-props.camera.azimuth}deg)`,
        }}
      >
        {faces.map((face) => (
          <button
            key={face.label}
            type="button"
            onClick={() => props.onChange({ ...face.camera, roll: 0 })}
            className="absolute inset-0 flex items-center justify-center border border-white/50 bg-slate-700/80 font-bold text-[11px] text-white hover:bg-fuchsia-500/80"
            style={{ transform: face.transform, backfaceVisibility: "hidden" }}
          >
            {face.label}
          </button>
        ))}
      </div>
    </div>
  )
}
