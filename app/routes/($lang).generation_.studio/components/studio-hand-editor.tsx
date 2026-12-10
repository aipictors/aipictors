import { useLingui } from "@lingui/react/macro"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useRef, useState } from "react"
import { useLocalStorage } from "usehooks-ts"
import { Slider } from "~/components/ui/slider"
import { cn } from "~/lib/utils"
import { StudioHandLibrary } from "~/routes/($lang).generation_.studio/components/studio-hand-library"
import {
  applyHandPreset,
  findFingerJointAngle,
  findHandGrip,
  normalizeHands,
  type StudioFingerName,
  type StudioHandPose,
  type StudioHands,
  setFingerJointAngle,
  setHandGrip,
  studioFingerLabels,
  studioFingerNames,
  studioHandPresets,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"
import type { StudioPersonLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"

type Props = {
  layer: StudioPersonLayer
  onChange: (patch: Partial<StudioPersonLayer>, mergeKey?: string) => void
}

type JointIndex = 0 | 1 | 2

/** 指の関節の絵（横から見た図）の長さ */
const segmentLengths: Record<StudioFingerName, [number, number, number]> = {
  thumb: [20, 18, 15],
  index: [24, 16, 12],
  middle: [26, 18, 12],
  ring: [24, 17, 12],
  little: [18, 12, 10],
}

/** 関節の角度（度）から、指の線の点（付け根 → 指先）を出す。曲がるほど手のひらの側（右）へ */
const fingerPoints = (
  finger: StudioFingerName,
  angles: [number, number, number],
) => {
  const points = [{ x: 0, y: 0 }]
  let heading = 0
  let x = 0
  let y = 0
  for (let i = 0; i < 3; i++) {
    heading += angles[i]
    const rad = (heading * Math.PI) / 180
    x += Math.sin(rad) * segmentLengths[finger][i]
    y -= Math.cos(rad) * segmentLengths[finger][i]
    points.push({ x, y })
  }
  return points
}

/**
 * 手の編集。「簡易」は握る⇔開く 1 本・指の開き 1 本・プリセット、
 * 「詳細」は 5 本の指の 3 つの関節を、線の点をドラッグするかスライダーで曲げる
 */
export function StudioHandEditor(props: Props) {
  const { t } = useLingui()
  const hands = normalizeHands(props.layer.hands)
  const [mode, setMode] = useLocalStorage<"simple" | "detail">(
    "generation-studio-hand-mode",
    "simple",
  )
  const [side, setSide] = useState<"left" | "right">("right")
  const [selected, setSelected] = useState<{
    finger: StudioFingerName
    joint: JointIndex
  } | null>(null)
  const drag = useRef<{
    finger: StudioFingerName
    joint: JointIndex
    startX: number
    startAngle: number
  } | null>(null)
  const hold = useRef<number | null>(null)

  const hand = side === "left" ? hands.left : hands.right
  const id = props.layer.id
  const setHand = (next: StudioHandPose, mergeKey: string) => {
    const patch: StudioHands = {
      ...hands,
      ...(side === "left" ? { left: next } : { right: next }),
    }
    props.onChange({ hands: patch }, mergeKey)
  }

  const spreadHold = (step: number) => ({
    onPointerDown: () => {
      const run = () => {
        const current = normalizeHands(props.layer.hands)
        const base = side === "left" ? current.left : current.right
        const next = {
          ...base,
          preset: "custom" as const,
          spread: Math.max(0, Math.min(1, base.spread + step)),
        }
        props.onChange(
          {
            hands: {
              ...current,
              ...(side === "left" ? { left: next } : { right: next }),
            },
          },
          `hand:${id}:${side}:spread`,
        )
      }
      run()
      if (hold.current !== null) window.clearInterval(hold.current)
      hold.current = window.setInterval(run, 90)
    },
    onPointerUp: () => {
      if (hold.current !== null) window.clearInterval(hold.current)
      hold.current = null
    },
    onPointerLeave: () => {
      if (hold.current !== null) window.clearInterval(hold.current)
      hold.current = null
    },
  })

  const sideTabs = (
    <div className="grid grid-cols-2 gap-1" role="tablist">
      {(["right", "left"] as const).map((item) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={side === item}
          onClick={() => setSide(item)}
          className={cn(
            "h-8 rounded-md border text-xs",
            side === item
              ? "border-fuchsia-500 bg-fuchsia-500/10 font-semibold text-fuchsia-600"
              : "bg-background hover:bg-muted",
          )}
        >
          {item === "right" ? t`右手` : t`左手`}
        </button>
      ))}
    </div>
  )

  const modeTabs = (
    <div className="grid grid-cols-2 gap-1" role="tablist">
      {(["simple", "detail"] as const).map((item) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={mode === item}
          onClick={() => setMode(item)}
          className={cn(
            "h-8 rounded-md border text-xs",
            mode === item
              ? "border-primary bg-primary/10 font-semibold"
              : "bg-background hover:bg-muted",
          )}
          data-testid={`studio-hand-mode-${item}`}
        >
          {item === "simple" ? t`簡易` : t`詳細`}
        </button>
      ))}
    </div>
  )

  const presets = (
    <div className="grid grid-cols-4 gap-1">
      {studioHandPresets.map((preset) => (
        <button
          key={preset.id}
          type="button"
          onClick={() =>
            setHand(applyHandPreset(hand, preset.id), `hand-preset:${id}:${side}`)
          }
          className={cn(
            "h-8 rounded-md border bg-background px-0.5 text-[10px] hover:bg-muted",
            hand.preset === preset.id && "border-primary bg-primary/10",
          )}
        >
          {t(preset.label)}
        </button>
      ))}
    </div>
  )

  const spreadControl = (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span>{t`指の開き`}</span>
        <span className="text-muted-foreground tabular-nums">
          {Math.round(hand.spread * 100)}%
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label={t`指を閉じる`}
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fuchsia-500/15 text-fuchsia-700 active:bg-fuchsia-500/30"
          {...spreadHold(-0.05)}
        >
          <ChevronLeftIcon className="size-5" />
        </button>
        <Slider
          aria-label={t`指の開き`}
          min={0}
          max={1}
          step={0.01}
          value={[hand.spread]}
          onValueChange={(value) =>
            setHand(
              { ...hand, preset: "custom", spread: value[0] },
              `hand:${id}:${side}:spread`,
            )
          }
        />
        <button
          type="button"
          aria-label={t`指を開く`}
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fuchsia-500/15 text-fuchsia-700 active:bg-fuchsia-500/30"
          {...spreadHold(0.05)}
        >
          <ChevronRightIcon className="size-5" />
        </button>
      </div>
    </div>
  )

  const setJoint = (
    finger: StudioFingerName,
    joint: JointIndex,
    angle: number,
  ) =>
    setHand(
      setFingerJointAngle(hand, finger, joint, angle),
      `hand-joint:${id}:${side}:${finger}:${joint}`,
    )

  const jointNames = [t`付け根`, t`中`, t`先`]

  return (
    <div className="space-y-3" data-testid="studio-hand-editor">
      {sideTabs}
      {modeTabs}
      {presets}
      <StudioHandLibrary layer={props.layer} side={side} onChange={props.onChange} />
      {mode === "simple" ? (
        <div className="space-y-3">
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>{t`握る ⇔ 開く`}</span>
              <span className="text-muted-foreground tabular-nums">
                {Math.round(findHandGrip(hand) * 100)}%
              </span>
            </div>
            <Slider
              aria-label={t`握り具合`}
              min={0}
              max={1}
              step={0.01}
              value={[findHandGrip(hand)]}
              onValueChange={(value) =>
                setHand(setHandGrip(hand, value[0]), `hand-grip:${id}:${side}`)
              }
              data-testid="studio-hand-grip"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>{t`開く`}</span>
              <span>{t`握る`}</span>
            </div>
          </div>
          {spreadControl}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-5 gap-1">
            {studioFingerNames.map((finger) => {
              const angles: [number, number, number] = [
                findFingerJointAngle(hand, finger, 0),
                findFingerJointAngle(hand, finger, 1),
                findFingerJointAngle(hand, finger, 2),
              ]
              const points = fingerPoints(finger, angles)
              return (
                <div key={finger} className="flex flex-col items-center">
                  <svg
                    viewBox="-20 -80 70 90"
                    className="h-28 w-full touch-none select-none"
                    role="group"
                    aria-label={t(studioFingerLabels[finger])}
                  >
                    <rect
                      x={-18}
                      y={-2}
                      width={64}
                      height={10}
                      rx={4}
                      fill="#e2e8f0"
                    />
                    <polyline
                      points={points.map((p) => `${p.x},${p.y}`).join(" ")}
                      fill="none"
                      stroke="#a21caf"
                      strokeWidth={4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {points.slice(0, 3).map((point, joint) => {
                      const isSelected =
                        selected?.finger === finger && selected.joint === joint
                      return (
                        <circle
                          key={joint}
                          cx={point.x}
                          cy={point.y}
                          r={isSelected ? 7 : 6}
                          fill={isSelected ? "#d946ef" : "#fff"}
                          stroke="#a21caf"
                          strokeWidth={2}
                          className="cursor-ew-resize"
                          data-testid={`studio-finger-${finger}-${joint}`}
                          onPointerDown={(event) => {
                            event.currentTarget.setPointerCapture(
                              event.pointerId,
                            )
                            setSelected({ finger, joint: joint as JointIndex })
                            drag.current = {
                              finger,
                              joint: joint as JointIndex,
                              startX: event.clientX,
                              startAngle: angles[joint],
                            }
                          }}
                          onPointerMove={(event) => {
                            const current = drag.current
                            if (current === null) return
                            setJoint(
                              current.finger,
                              current.joint,
                              current.startAngle +
                                (event.clientX - current.startX) * 1.2,
                            )
                          }}
                          onPointerUp={() => {
                            drag.current = null
                          }}
                          onPointerCancel={() => {
                            drag.current = null
                          }}
                        />
                      )
                    })}
                  </svg>
                  <span className="text-[10px]">
                    {t(studioFingerLabels[finger])}
                  </span>
                </div>
              )
            })}
          </div>
          {selected !== null && (
            <div className="space-y-1 rounded-lg bg-muted/50 p-2">
              <div className="flex justify-between text-xs">
                <span>
                  {t(studioFingerLabels[selected.finger])}: {jointNames[selected.joint]}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {Math.round(
                    findFingerJointAngle(hand, selected.finger, selected.joint),
                  )}
                  °
                </span>
              </div>
              <Slider
                aria-label={t`関節の曲げ`}
                min={0}
                max={120}
                step={1}
                value={[
                  findFingerJointAngle(hand, selected.finger, selected.joint),
                ]}
                onValueChange={(value) =>
                  setJoint(selected.finger, selected.joint, value[0])
                }
                data-testid="studio-finger-joint-slider"
              />
            </div>
          )}
          <p className="text-[11px] text-muted-foreground leading-snug">
            {t`指の線の丸い点を左右にドラッグすると、その関節が曲がります`}
          </p>
          {spreadControl}
        </div>
      )}
    </div>
  )
}
