import { useLingui } from "@lingui/react/macro"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  HandIcon,
  RotateCcwIcon,
} from "lucide-react"
import { useRef, useState } from "react"
import { Slider } from "~/components/ui/slider"
import {
  normalizeHands,
  type StudioWristRotation,
  studioWristRanges,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"
import {
  type JointRotation,
  poseJointLabels,
  type PoseJoint,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  isHingeJoint,
  mirrorJoint,
  mirrorRotation,
  setJointRotationOn,
  studioJointLimits,
} from "~/routes/($lang).generation_.studio/utils/studio-joint-limits"
import type { StudioPersonLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"

type Props = {
  layer: StudioPersonLayer
  onChange: (
    updater: (layer: StudioPersonLayer) => StudioPersonLayer,
    mergeKey?: string,
  ) => void
  selectedJoint: PoseJoint | null
  onSelectJoint: (joint: PoseJoint) => void
  isSymmetric: boolean
  onChangeSymmetric: (value: boolean) => void
  /** 手の編集（手の形・指）を開く */
  onOpenHands: () => void
}

/** 人型の部位（正面から見た絵。画面の左が人物の右） */
const parts: {
  joint: PoseJoint
  /** SVG の形 */
  shape: "circle" | "rect" | "round"
  x: number
  y: number
  w: number
  h: number
}[] = [
  { joint: "head", shape: "circle", x: 50, y: 4, w: 20, h: 20 },
  { joint: "torso", shape: "round", x: 40, y: 28, w: 40, h: 40 },
  { joint: "body", shape: "round", x: 42, y: 70, w: 36, h: 20 },
  { joint: "rightUpperArm", shape: "round", x: 22, y: 30, w: 14, h: 34 },
  { joint: "rightLowerArm", shape: "round", x: 12, y: 66, w: 13, h: 34 },
  { joint: "leftUpperArm", shape: "round", x: 84, y: 30, w: 14, h: 34 },
  { joint: "leftLowerArm", shape: "round", x: 95, y: 66, w: 13, h: 34 },
  { joint: "rightUpperLeg", shape: "round", x: 40, y: 94, w: 18, h: 48 },
  { joint: "rightLowerLeg", shape: "round", x: 41, y: 146, w: 15, h: 52 },
  { joint: "leftUpperLeg", shape: "round", x: 62, y: 94, w: 18, h: 48 },
  { joint: "leftLowerLeg", shape: "round", x: 64, y: 146, w: 15, h: 52 },
]

const holdInterval = 90

/**
 * 体の部位マップ（人型のボタン）と、選んだ部位の曲げ操作。
 * 3D の画面で手足の丸いハンドルを押しても、ここが同じ部位を選ぶ
 */
export function StudioBodyMap(props: Props) {
  const { t } = useLingui()
  const { layer, selectedJoint } = props
  const { isSymmetric } = props
  const [foot, setFoot] = useState<"left" | "right" | null>(null)
  const timer = useRef<number | null>(null)

  const labels = poseJointLabels
  const setRotation = (
    joint: PoseJoint,
    patch: Partial<JointRotation>,
    mergeKey?: string,
  ) => {
    props.onChange(
      (current) => ({
        ...current,
        pose: setJointRotationOn(
          current.pose,
          joint,
          { ...current.pose[joint], ...patch },
          isSymmetric,
        ),
      }),
      mergeKey ?? `joint:${layer.id}:${joint}`,
    )
  }

  const stopHold = () => {
    if (timer.current !== null) window.clearInterval(timer.current)
    timer.current = null
  }
  /** 大きな曲げ矢印: 押している間、続けて曲げる */
  const bendHold = (joint: PoseJoint, axis: keyof JointRotation, step: number) => ({
    onPointerDown: () => {
      const run = () =>
        props.onChange(
          (current) => ({
            ...current,
            pose: setJointRotationOn(
              current.pose,
              joint,
              {
                ...current.pose[joint],
                [axis]: current.pose[joint][axis] + step,
              },
              isSymmetric,
            ),
          }),
          `bend-arrow:${layer.id}:${joint}`,
        )
      run()
      stopHold()
      timer.current = window.setInterval(run, holdInterval)
    },
    onPointerUp: stopHold,
    onPointerLeave: stopHold,
    onPointerCancel: stopHold,
  })

  const copyToOpposite = () => {
    if (selectedJoint === null) return
    const other = mirrorJoint(selectedJoint)
    if (other === selectedJoint) return
    props.onChange(
      (current) => ({
        ...current,
        pose: setJointRotationOn(
          current.pose,
          other,
          mirrorRotation(selectedJoint, current.pose[selectedJoint]),
          false,
        ),
      }),
      `copy:${layer.id}:${selectedJoint}`,
    )
  }

  const reset = () => {
    if (selectedJoint === null) return
    setRotation(selectedJoint, { pitch: 0, roll: 0, yaw: 0 }, `reset:${layer.id}`)
  }

  const limits = selectedJoint === null ? null : studioJointLimits[selectedJoint]
  const rotation = selectedJoint === null ? null : layer.pose[selectedJoint]
  const isHinge = selectedJoint !== null && isHingeJoint(selectedJoint)
  const isArmLower = selectedJoint?.endsWith("LowerArm") === true

  const axisSlider = (
    axis: keyof JointRotation,
    label: string,
    joint: PoseJoint,
  ) => {
    const range = studioJointLimits[joint][axis]
    const value = layer.pose[joint][axis]
    return (
      <div className="space-y-1" key={axis}>
        <div className="flex justify-between text-xs">
          <span>{label}</span>
          <span className="text-muted-foreground tabular-nums">
            {Math.round(value)}°
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={`${label} -`}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fuchsia-500/15 text-fuchsia-700 active:bg-fuchsia-500/30"
            {...bendHold(joint, axis, -4)}
            data-testid={`studio-bend-${axis}-minus`}
          >
            <ChevronLeftIcon className="size-5" />
          </button>
          <Slider
            aria-label={label}
            min={range.min}
            max={range.max}
            step={1}
            value={[Math.max(range.min, Math.min(range.max, value))]}
            onValueChange={(next) =>
              setRotation(joint, { [axis]: next[0] }, `joint:${layer.id}:${joint}:${axis}`)
            }
          />
          <button
            type="button"
            aria-label={`${label} +`}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fuchsia-500/15 text-fuchsia-700 active:bg-fuchsia-500/30"
            {...bendHold(joint, axis, 4)}
            data-testid={`studio-bend-${axis}-plus`}
          >
            <ChevronRightIcon className="size-5" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3" data-testid="studio-body-map">
      <div className="flex gap-3">
        <svg
          viewBox="0 0 120 208"
          className="h-52 w-28 shrink-0 select-none"
          role="group"
          aria-label={t`体の部位`}
        >
          {parts.map((part) => {
            const isSelected = foot === null && selectedJoint === part.joint
            const common = {
              fill: isSelected ? "#d946ef" : "#cbd5e1",
              stroke: isSelected ? "#a21caf" : "#64748b",
              strokeWidth: 1.2,
              className: "cursor-pointer transition-colors hover:fill-fuchsia-300",
              onClick: () => {
                setFoot(null)
                props.onSelectJoint(part.joint)
              },
            }
            return part.shape === "circle" ? (
              <circle
                key={part.joint}
                cx={part.x + part.w / 2}
                cy={part.y + part.h / 2}
                r={part.w / 2}
                {...common}
              >
                <title>{t(labels[part.joint])}</title>
              </circle>
            ) : (
              <rect
                key={part.joint}
                x={part.x}
                y={part.y}
                width={part.w}
                height={part.h}
                rx={part.shape === "round" ? 7 : 2}
                {...common}
              >
                <title>{t(labels[part.joint])}</title>
              </rect>
            )
          })}
          {/* 足（足首。左右別の部位） */}
          {(
            [
              { side: "right", x: 38, label: t`右の足首` },
              { side: "left", x: 64, label: t`左の足首` },
            ] as const
          ).map((item) => (
            <rect
              key={item.side}
              x={item.x}
              y={193}
              width={18}
              height={10}
              rx={4}
              fill={foot === item.side ? "#d946ef" : "#cbd5e1"}
              stroke={foot === item.side ? "#a21caf" : "#64748b"}
              strokeWidth={1.2}
              className="cursor-pointer hover:fill-fuchsia-300"
              onClick={() => setFoot(item.side)}
              data-testid={`studio-body-map-foot-${item.side}`}
            >
              <title>{item.label}</title>
            </rect>
          ))}
          {/* 手（押すと手の編集へ） */}
          {(
            [
              { x: 18, label: t`右手` },
              { x: 101, label: t`左手` },
            ] as const
          ).map((hand) => (
            <circle
              key={hand.x}
              cx={hand.x}
              cy={108}
              r={7}
              fill="#f5d0fe"
              stroke="#a21caf"
              strokeWidth={1.2}
              className="cursor-pointer hover:fill-fuchsia-300"
              onClick={props.onOpenHands}
              data-testid="studio-body-map-hand"
            >
              <title>{hand.label}</title>
            </circle>
          ))}
        </svg>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="font-medium text-sm">
            {foot !== null
              ? foot === "right"
                ? t`右の足首`
                : t`左の足首`
              : selectedJoint === null
                ? t`部位を選んでください`
                : t(labels[selectedJoint])}
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={isSymmetric}
              onChange={(event) => props.onChangeSymmetric(event.target.checked)}
              data-testid="studio-symmetry"
            />
            {t`対称（左右同時に曲げる）`}
          </label>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={copyToOpposite}
              disabled={selectedJoint === null || mirrorJoint(selectedJoint) === selectedJoint}
              className="flex h-8 items-center gap-1 rounded-md border bg-background px-2 text-[11px] hover:bg-muted disabled:opacity-40"
            >
              <CopyIcon className="size-3.5" />
              {t`反対側へコピー`}
            </button>
            <button
              type="button"
              onClick={reset}
              disabled={selectedJoint === null}
              className="flex h-8 items-center gap-1 rounded-md border bg-background px-2 text-[11px] hover:bg-muted disabled:opacity-40"
            >
              <RotateCcwIcon className="size-3.5" />
              {t`まっすぐ`}
            </button>
            <button
              type="button"
              onClick={props.onOpenHands}
              className="flex h-8 items-center gap-1 rounded-md border bg-background px-2 text-[11px] hover:bg-muted"
              data-testid="studio-open-hands"
            >
              <HandIcon className="size-3.5" />
              {t`手の編集（H）`}
            </button>
          </div>
        </div>
      </div>
      {foot !== null && (
        <div
          className="space-y-2 rounded-lg bg-muted/50 p-2"
          data-testid="studio-ankle-controls"
        >
          {(Object.keys(studioWristRanges) as (keyof StudioWristRotation)[]).map(
            (key) => {
              const hands = normalizeHands(layer.hands)
              const ankle = foot === "left" ? hands.leftAnkle : hands.rightAnkle
              const range = studioWristRanges[key]
              const label =
                key === "pitch" ? t`つま先の上げ下げ` : key === "yaw" ? t`内・外向き` : t`ひねり`
              return (
                <div className="space-y-1" key={key}>
                  <div className="flex justify-between text-xs">
                    <span>{label}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {Math.round(ankle[key])}°
                    </span>
                  </div>
                  <Slider
                    aria-label={label}
                    min={range.min}
                    max={range.max}
                    step={1}
                    value={[ankle[key]]}
                    onValueChange={(value) =>
                      props.onChange(
                        (current) => {
                          const h = normalizeHands(current.hands)
                          const next = {
                            ...(foot === "left" ? h.leftAnkle : h.rightAnkle),
                            [key]: value[0],
                          }
                          return {
                            ...current,
                            hands: {
                              ...h,
                              ...(foot === "left"
                                ? { leftAnkle: next }
                                : { rightAnkle: next }),
                              ...(isSymmetric
                                ? foot === "left"
                                  ? { rightAnkle: { ...next, yaw: -next.yaw, roll: -next.roll } }
                                  : { leftAnkle: { ...next, yaw: -next.yaw, roll: -next.roll } }
                                : {}),
                            },
                          }
                        },
                        `ankle:${layer.id}:${foot}:${key}`,
                      )
                    }
                  />
                </div>
              )
            },
          )}
        </div>
      )}
      <div className="space-y-1 rounded-lg border p-2">
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={layer.poseOptions?.shoulderLink === true}
            onChange={(event) =>
              props.onChange(
                (current) => ({
                  ...current,
                  poseOptions: {
                    ...current.poseOptions,
                    shoulderLink: event.target.checked,
                  },
                }),
                `option:${layer.id}:shoulder`,
              )
            }
            data-testid="studio-option-shoulder"
          />
          {t`肩の連動（腕を上げると肩も少し上がる）`}
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={layer.poseOptions?.groundFeet !== false}
            onChange={(event) =>
              props.onChange(
                (current) => ({
                  ...current,
                  poseOptions: {
                    ...current.poseOptions,
                    groundFeet: event.target.checked,
                  },
                }),
                `option:${layer.id}:ground`,
              )
            }
            data-testid="studio-option-ground"
          />
          {t`足の接地補正（いちばん低い所を床に着ける）`}
        </label>
      </div>
      {foot === null && selectedJoint !== null && limits !== null && rotation !== null && (
        <div
          className="space-y-2 rounded-lg bg-muted/50 p-2"
          data-testid="studio-bend-controls"
        >
          {isHinge ? (
            axisSlider("pitch", isArmLower ? t`ひじの曲げ` : t`ひざの曲げ`, selectedJoint)
          ) : (
            <>
              {axisSlider("pitch", t`前後に曲げる`, selectedJoint)}
              {axisSlider("roll", t`左右に開く`, selectedJoint)}
              {axisSlider("yaw", t`ひねり`, selectedJoint)}
            </>
          )}
          <p className="text-[11px] text-muted-foreground leading-snug">
            {t`3D の画面の丸いハンドルをドラッグしても曲げられます。関節の動く範囲に収まります。`}
          </p>
        </div>
      )}
    </div>
  )
}
