import { useLingui } from "@lingui/react/macro"
import { useState } from "react"
import { Slider } from "~/components/ui/slider"
import { cn } from "~/lib/utils"
import {
  findLightDirection,
  toLightingPrompt,
  findLightTone,
  lightDirections,
  lightSampleTones,
  type SceneLight,
  type SceneLightDirection,
  type SceneLightKind,
  type SceneLightSampleTone,
  type SceneLightVector,
  sampleToneColor,
  sceneLightColorPresets,
  sceneLightKinds,
  toDirectionPosition,
  toLightSampleUrl,
  toSampleTone,
} from "~/routes/($lang).generation._index/utils/scene-light"

/**
 * 光源の設定（種類・色・強さ・向き・高さ）と、光の見本の窓（スタジオ・「3Dで構図」で共通）
 */

type Props = {
  light: SceneLight
  /** カメラの水平の角度（度）。向き（左・右・逆光）の基準 */
  cameraAzimuth: number
  /** 光を当てる中心（人物のあたり） */
  subject: SceneLightVector
  onChange: (next: SceneLight, mergeKey?: string) => void
}

export const useLightDirectionLabels = () => {
  const { t } = useLingui()
  return {
    front: t`正面`,
    left: t`左`,
    right: t`右`,
    back: t`逆光`,
    top: t`上`,
    bottom: t`下`,
  } satisfies Record<SceneLightDirection, string>
}

export const useLightToneLabels = () => {
  const { t } = useLingui()
  return {
    white: t`普通の白`,
    sunset: t`夕日`,
    moon: t`月光`,
    pink: t`ネオンピンク`,
    blue: t`ネオン青`,
    candle: t`ろうそく`,
    red: t`赤`,
    green: t`緑`,
    purple: t`紫`,
  }
}

function Sample(props: {
  direction: SceneLightDirection
  tone: SceneLightSampleTone
  label: string
  isSelected: boolean
  onClick: () => void
}) {
  const [isFailed, setIsFailed] = useState(false)
  return (
    <button
      type="button"
      onClick={props.onClick}
      aria-pressed={props.isSelected}
      className={cn(
        "relative aspect-square overflow-hidden rounded-md border bg-muted text-[10px]",
        props.isSelected ? "ring-2 ring-primary" : "hover:ring-1",
      )}
    >
      {!isFailed && (
        <img
          src={toLightSampleUrl(props.direction, props.tone)}
          alt={props.label}
          loading="lazy"
          decoding="async"
          onError={() => setIsFailed(true)}
          className="size-full object-cover"
        />
      )}
      <span className="absolute inset-x-0 bottom-0 bg-black/55 py-0.5 text-center text-white">
        {props.label}
      </span>
    </button>
  )
}

export function SceneLightEditor(props: Props) {
  const { t } = useLingui()
  const { light } = props
  const directionLabels = useLightDirectionLabels()
  const toneLabels = useLightToneLabels()
  const kindLabels: Record<SceneLightKind, string> = {
    sun: t`太陽（平行光）`,
    spot: t`スポット`,
    point: t`点光源`,
    ambient: t`環境光`,
  }
  const change = (patch: Partial<SceneLight>, mergeKey?: string) =>
    props.onChange({ ...light, ...patch }, mergeKey)
  const hasPosition = light.kind !== "ambient"
  const direction = findLightDirection(
    light,
    props.cameraAzimuth,
    props.subject,
  )
  const sampleTone = toSampleTone(findLightTone(light.color))
  const horizontal = Math.hypot(
    light.position.x - props.subject.x,
    light.position.z - props.subject.z,
  )
  const setDirection = (next: SceneLightDirection) =>
    change({
      position: toDirectionPosition(
        next,
        light,
        props.cameraAzimuth,
        props.subject,
      ),
    })
  const setSampleTone = (next: SceneLightSampleTone) =>
    change({ color: sampleToneColor(next) })
  const moveBy = (patch: { y?: number; reach?: number }) => {
    const dx = light.position.x - props.subject.x
    const dz = light.position.z - props.subject.z
    const length = Math.hypot(dx, dz) || 1
    const reach = patch.reach ?? length
    change(
      {
        position: {
          x: props.subject.x + (dx / length) * reach,
          y: patch.y ?? light.position.y,
          z: props.subject.z + (dz / length) * reach,
        },
      },
      "light-pos",
    )
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="font-medium text-muted-foreground text-xs">
          {t`種類`}
        </div>
        <div className="grid grid-cols-2 gap-1">
          {sceneLightKinds.map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => change({ kind })}
              className={cn(
                "h-8 rounded-md border px-1 text-[11px]",
                light.kind === kind
                  ? "border-primary bg-primary/10"
                  : "hover:bg-muted",
              )}
            >
              {kindLabels[kind]}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="font-medium text-muted-foreground text-xs">
          {t`色`}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {sceneLightColorPresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              title={preset.id}
              aria-label={preset.id}
              onClick={() => change({ color: preset.color })}
              className={cn(
                "size-7 rounded-full border",
                light.color.toLowerCase() === preset.color
                  ? "ring-2 ring-primary ring-offset-1"
                  : "",
              )}
              style={{ backgroundColor: preset.color }}
            />
          ))}
          <label className="flex h-7 cursor-pointer items-center gap-1 rounded-md border px-1.5 text-[11px]">
            <input
              type="color"
              value={light.color}
              onChange={(event) =>
                change({ color: event.target.value }, "light-color")
              }
              className="size-4 cursor-pointer border-0 bg-transparent p-0"
              aria-label={t`色を選ぶ`}
            />
            {t`好きな色`}
          </label>
        </div>
        <p className="text-[11px] text-muted-foreground">
          {t`色を決めないときは普通の白い光です`}
        </p>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <span>{t`強さ`}</span>
          <span className="text-muted-foreground tabular-nums">
            {Math.round(light.intensity * 100)}%
          </span>
        </div>
        <Slider
          aria-label={t`強さ`}
          min={0}
          max={2}
          step={0.05}
          value={[light.intensity]}
          onValueChange={(value) =>
            change({ intensity: value[0] }, "light-intensity")
          }
        />
      </div>

      {hasPosition && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="font-medium text-muted-foreground text-xs">
              {t`向き（カメラから見て）`}
            </div>
            <div className="grid grid-cols-6 gap-1">
              {lightDirections.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setDirection(item)}
                  className={cn(
                    "h-8 rounded-md border px-0.5 text-[11px]",
                    direction === item
                      ? "border-primary bg-primary/10"
                      : "hover:bg-muted",
                  )}
                >
                  {directionLabels[item]}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {t`3D の画面の丸い印をドラッグして場所を、輪の印で当てる先を動かせます`}
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>{t`高さ`}</span>
              <span className="text-muted-foreground tabular-nums">
                {Math.round(light.position.y * 10) / 10}m
              </span>
            </div>
            <Slider
              aria-label={t`高さ`}
              min={0}
              max={6}
              step={0.1}
              value={[light.position.y]}
              onValueChange={(value) => moveBy({ y: value[0] })}
            />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>{t`距離`}</span>
              <span className="text-muted-foreground tabular-nums">
                {Math.round(horizontal * 10) / 10}m
              </span>
            </div>
            <Slider
              aria-label={t`距離`}
              min={0.5}
              max={8}
              step={0.1}
              value={[Math.min(8, Math.max(0.5, horizontal))]}
              onValueChange={(value) => moveBy({ reach: value[0] })}
            />
          </div>
        </div>
      )}

      {hasPosition && (
        <div className="space-y-2 rounded-lg border p-2">
          <div className="font-medium text-xs">{t`光の見本`}</div>
          <p className="text-[11px] text-muted-foreground">
            {t`同じ人物・同じ構図で、光だけ変えた生成の見本です。押すとその光に合わせます`}
          </p>
          <div className="mx-auto w-3/5 min-w-32 max-w-56">
            <Sample
              direction={direction}
              tone={sampleTone}
              label={`${directionLabels[direction]}・${toneLabels[sampleTone]}`}
              isSelected={false}
              onClick={() => {}}
            />
          </div>
          <div className="space-y-1">
            <div className="text-[11px] text-muted-foreground">
              {t`向きを変える`}
            </div>
            <div className="grid grid-cols-6 gap-1">
              {lightDirections.map((item) => (
                <Sample
                  key={item}
                  direction={item}
                  tone={sampleTone}
                  label={directionLabels[item]}
                  isSelected={direction === item}
                  onClick={() => setDirection(item)}
                />
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-[11px] text-muted-foreground">
              {t`色を変える`}
            </div>
            <div className="grid grid-cols-5 gap-1">
              {lightSampleTones.map((item) => (
                <Sample
                  key={item}
                  direction={direction}
                  tone={item}
                  label={toneLabels[item]}
                  isSelected={sampleTone === item}
                  onClick={() => setSampleTone(item)}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * 生成ボタンの近くに出す「照明: 左から夕日・強め」（光源が無ければ null）
 */
export const useLightingNote = (
  lights: SceneLight[],
  cameraAzimuth: number,
  subject: SceneLightVector,
): string | null => {
  const { t } = useLingui()
  const tones = useLightToneLabels()
  if (lights.length === 0) return null
  const { main, extraCount } = toLightingPrompt(lights, cameraAzimuth, subject)
  if (main === null) return null
  const directions: Record<SceneLightDirection, string> = {
    front: t`正面から`,
    left: t`左から`,
    right: t`右から`,
    back: t`逆光`,
    top: t`上から`,
    bottom: t`下から`,
  }
  const strengths = { weak: t`やわらかい`, normal: "", strong: t`強め` }
  const parts = [
    main.direction === null ? t`環境光` : directions[main.direction],
    `${tones[main.tone]}`,
  ].join("")
  const strength = strengths[main.strength]
  const extra = extraCount > 0 ? ` +${extraCount}` : ""
  return t`照明: ${parts}${strength === "" ? "" : `・${strength}`}${extra}`
}
