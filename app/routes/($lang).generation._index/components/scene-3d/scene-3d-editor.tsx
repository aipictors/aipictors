import {
  ChevronDownIcon,
  FlipHorizontal2Icon,
  Loader2Icon,
  PlusIcon,
  ScanIcon,
  Trash2Icon,
} from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "~/components/ui/button"
import { Slider } from "~/components/ui/slider"
import { Switch } from "~/components/ui/switch"
import { useTranslation } from "~/hooks/use-translation"
import { cn } from "~/lib/utils"
import { configChipClass } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import type {
  SceneCamera,
  SceneEngine,
  SceneViewMode,
} from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-engine.client"
import {
  mirrorPose,
  type PoseJoint,
  poseJointLabels,
  poseJoints,
  posePresets,
  type ScenePerson,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import { findCameraAngleTags } from "~/routes/($lang).generation._index/utils/scene-3d-prompt"
import {
  createInitialScene3dState,
  createScenePerson,
  maxScenePeople,
  type Scene3dOutput,
  type Scene3dState,
} from "~/routes/($lang).generation._index/utils/scene-3d-state"

type Props = {
  /** 前回の続き */
  initialState: Scene3dState | null
  width: number
  height: number
  /** ControlNet を使えるモデルか（使えないときはアングルの言葉だけ） */
  isControlNetAvailable: boolean
  onCancel: () => void
  onApply: (result: {
    state: Scene3dState
    output: Scene3dOutput
    imageDataUrl: string | null
    weight: number
    angleTags: string[] | null
  }) => void
}

const cameraPresets: {
  id: string
  label: string
  labelEn: string
  camera: Partial<SceneCamera>
}[] = [
  {
    id: "front",
    label: "正面",
    labelEn: "Front",
    camera: { azimuth: 0, elevation: 5, roll: 0 },
  },
  {
    id: "diagonal",
    label: "斜め",
    labelEn: "3/4",
    camera: { azimuth: 35, elevation: 10, roll: 0 },
  },
  {
    id: "side",
    label: "横",
    labelEn: "Side",
    camera: { azimuth: 90, elevation: 5, roll: 0 },
  },
  {
    id: "back",
    label: "後ろ",
    labelEn: "Back",
    camera: { azimuth: 180, elevation: 8, roll: 0 },
  },
  {
    id: "above",
    label: "見下ろし",
    labelEn: "High",
    camera: { elevation: 45 },
  },
  { id: "below", label: "あおり", labelEn: "Low", camera: { elevation: -30 } },
  {
    id: "top",
    label: "真上",
    labelEn: "Top",
    camera: { elevation: 88, roll: 0 },
  },
  { id: "dutch", label: "傾ける", labelEn: "Dutch", camera: { roll: 15 } },
]

const shotPresets: {
  id: string
  label: string
  labelEn: string
  distance: number
  targetY: number
}[] = [
  {
    id: "face",
    label: "顔アップ",
    labelEn: "Face",
    distance: 0.9,
    targetY: 1.45,
  },
  {
    id: "upper",
    label: "上半身",
    labelEn: "Upper body",
    distance: 1.8,
    targetY: 1.2,
  },
  {
    id: "full",
    label: "全身",
    labelEn: "Full body",
    distance: 4.2,
    targetY: 0.85,
  },
  { id: "wide", label: "引き", labelEn: "Wide", distance: 8, targetY: 0.85 },
]

/**
 * 人形が全部入る注視点と距離
 */
const findFittingCamera = (
  people: ScenePerson[],
): Pick<SceneCamera, "target" | "distance"> | Record<string, never> => {
  if (people.length === 0) return {}
  const xs = people.map((person) => person.x)
  const zs = people.map((person) => person.z)
  const spread = Math.max(
    Math.max(...xs) - Math.min(...xs),
    Math.max(...zs) - Math.min(...zs),
  )
  const tallest = Math.max(...people.map((person) => person.height))
  return {
    target: {
      x: (Math.max(...xs) + Math.min(...xs)) / 2,
      y: tallest * 0.53,
      z: (Math.max(...zs) + Math.min(...zs)) / 2,
    },
    distance: Math.max(2.5, (tallest + spread) * 2),
  }
}

function LabeledSlider(props: {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit?: string
  onChange: (value: number) => void
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-muted-foreground text-xs">
        <span>{props.label}</span>
        <span className="tabular-nums">
          {Math.round(props.value * 100) / 100}
          {props.unit}
        </span>
      </div>
      <Slider
        aria-label={props.label}
        min={props.min}
        max={props.max}
        step={props.step}
        value={[props.value]}
        onValueChange={(value) => props.onChange(value[0])}
      />
    </div>
  )
}

/**
 * 3D で構図を作る画面（人形を置き、カメラでアングルを決める）。three.js ごと、開いたときに読み込む
 */
export default function Scene3dEditor(props: Props) {
  const t = useTranslation()

  const containerRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<SceneEngine | null>(null)

  const [state, setState] = useState<Scene3dState>(
    () => props.initialState ?? createInitialScene3dState(),
  )
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [viewMode, setViewMode] = useState<SceneViewMode>("model")
  const [tab, setTab] = useState<"camera" | "person">("person")
  const [joint, setJoint] = useState<PoseJoint | null>(null)
  const [angleTags, setAngleTags] = useState<string[]>([])

  const output: Scene3dOutput = props.isControlNetAvailable
    ? state.output
    : "angle"

  const selectedPerson =
    state.people.find((person) => person.id === state.selectedId) ?? null

  // 操作は engine のコールバックから呼ばれるので、最新の state を参照する
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    let isCancelled = false
    const container = containerRef.current
    if (container === null) return
    import(
      "~/routes/($lang).generation._index/components/scene-3d/scene-3d-engine.client"
    )
      .then(({ createSceneEngine }) => {
        if (isCancelled) return
        const engine = createSceneEngine(container, {
          onSelectPerson: (id) => {
            setState((prev) => ({ ...prev, selectedId: id }))
            if (id !== null) setTab("person")
          },
          onMovePerson: (id, x, z) => {
            setState((prev) => ({
              ...prev,
              people: prev.people.map((person) =>
                person.id === id ? { ...person, x, z } : person,
              ),
            }))
          },
          onChangeCamera: (camera) => {
            setState((prev) => ({ ...prev, camera }))
          },
        })
        engineRef.current = engine
        const current = stateRef.current
        engine.setAspect(props.width / props.height)
        engine.setCamera(current.camera)
        engine.setPeople(current.people, current.selectedId)
        setIsLoading(false)
      })
      .catch(() => {
        if (!isCancelled) setLoadError(true)
      })
    return () => {
      isCancelled = true
      engineRef.current?.dispose()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    engineRef.current?.setAspect(props.width / props.height)
  }, [props.width, props.height])

  useEffect(() => {
    const engine = engineRef.current
    if (engine === null) return
    engine.setPeople(state.people, state.selectedId)
    engine.setCamera(state.camera)
    const angle = engine.findCameraAngle(state.selectedId)
    setAngleTags(angle ? findCameraAngleTags(angle) : [])
  }, [state.people, state.selectedId, state.camera, isLoading])

  useEffect(() => {
    engineRef.current?.setViewMode(viewMode)
  }, [viewMode, isLoading])

  const updateCamera = (changes: Partial<SceneCamera>) => {
    setState((prev) => ({ ...prev, camera: { ...prev.camera, ...changes } }))
  }

  const updatePerson = (changes: Partial<ScenePerson>) => {
    setState((prev) => ({
      ...prev,
      people: prev.people.map((person) =>
        person.id === prev.selectedId ? { ...person, ...changes } : person,
      ),
    }))
  }

  const addPerson = () => {
    setState((prev) => {
      if (prev.people.length >= maxScenePeople) return prev
      const person = createScenePerson(prev.people)
      const people = [...prev.people, person]
      return {
        ...prev,
        people,
        selectedId: person.id,
        camera: { ...prev.camera, ...findFittingCamera(people) },
      }
    })
  }

  const removePerson = () => {
    setState((prev) => {
      if (prev.people.length <= 1) return prev
      const people = prev.people.filter(
        (person) => person.id !== prev.selectedId,
      )
      return { ...prev, people, selectedId: people[0]?.id ?? null }
    })
  }

  /** 人形が画面に収まるように注視点を真ん中へ */
  const fitCamera = () => {
    updateCamera(findFittingCamera(state.people))
  }

  const apply = () => {
    const engine = engineRef.current
    if (engine === null) return
    const imageDataUrl =
      output === "pose"
        ? engine.renderPoseImage(props.width, props.height)
        : output === "depth"
          ? engine.renderDepthImage(props.width, props.height)
          : null
    props.onApply({
      state,
      output,
      imageDataUrl,
      weight: state.weight,
      angleTags: state.isAddAngleTags || output === "angle" ? angleTags : null,
    })
  }

  const outputOptions: {
    value: Scene3dOutput
    label: string
    description: string
  }[] = [
    {
      value: "pose",
      label: t("ポーズ", "Pose"),
      description: t(
        "人形の骨格（棒人間）で、ポーズと配置を固定します。",
        "Locks pose and placement with a stick figure.",
      ),
    },
    {
      value: "depth",
      label: t("奥行き", "Depth"),
      description: t(
        "人形の立体感で、体格・前後の位置を固定します（顔の向きはポーズの方が伝わります）。",
        "Locks body shape and depth placement (Pose conveys facing better).",
      ),
    },
    {
      value: "angle",
      label: t("アングルだけ", "Angle only"),
      description: t(
        "画像は使わず、アングルの言葉だけプロンプトに足します。",
        "Adds only camera-angle words to the prompt.",
      ),
    },
  ]

  const jointValue = selectedPerson && joint ? selectedPerson.pose[joint] : null

  const presetId = useMemo(() => {
    if (selectedPerson === null) return null
    const json = JSON.stringify(selectedPerson.pose)
    return (
      posePresets.find((item) => JSON.stringify(item.pose) === json)?.id ?? null
    )
  }, [selectedPerson])

  return (
    <div className="flex min-h-0 flex-col gap-3 md:flex-row">
      {/* 3D の画面（生成のサイズと同じ縦横比） */}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex gap-1">
          {(
            [
              ["model", t("3D", "3D")],
              ["pose", t("ポーズ", "Pose")],
              ["depth", t("奥行き", "Depth")],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={configChipClass({
                isSelected: viewMode === mode,
                className: "min-h-7 px-2.5 text-xs",
              })}
            >
              {label}
            </button>
          ))}
          <span className="ml-auto self-center text-[11px] text-muted-foreground">
            {t("出力の見え方", "Output preview")}
          </span>
        </div>
        <div className="flex items-center justify-center rounded-lg bg-muted/40">
          <div
            ref={containerRef}
            className="relative w-full overflow-hidden rounded-lg"
            style={{
              aspectRatio: `${props.width} / ${props.height}`,
              maxHeight: "min(52vh, 560px)",
              maxWidth: `calc(min(52vh, 560px) * ${props.width / props.height})`,
            }}
          >
            {(isLoading || loadError) && (
              <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-sm">
                {loadError ? (
                  t("3D を読み込めませんでした", "Could not load 3D")
                ) : (
                  <Loader2Icon className="size-5 animate-spin" />
                )}
              </div>
            )}
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground">
          {t(
            "ドラッグで回す・ピンチ / ホイールで寄る・2本指 / 右ドラッグで平行移動・人形はドラッグで動かせます",
            "Drag to orbit, pinch/wheel to zoom, two fingers/right-drag to pan, drag a figure to move it",
          )}
        </p>
        {angleTags.length > 0 && (
          <p className="truncate text-[11px] text-muted-foreground">
            {t("アングル：", "Angle: ")}
            <span className="font-mono text-foreground">
              {angleTags.join(", ")}
            </span>
          </p>
        )}
      </div>

      {/* 操作 */}
      <div className="flex w-full shrink-0 flex-col gap-3 md:w-64">
        <div className="grid grid-cols-2 gap-1">
          {(
            [
              ["person", t("人形", "Figures")],
              ["camera", t("カメラ", "Camera")],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={configChipClass({
                isSelected: tab === value,
                className: "min-h-8 text-xs",
              })}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex max-h-[34vh] flex-col gap-3 overflow-y-auto pr-1 md:max-h-[52vh]">
          {tab === "camera" && (
            <>
              <div className="grid grid-cols-4 gap-1">
                {cameraPresets.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateCamera(item.camera)}
                    className={configChipClass({
                      isSelected: false,
                      className: "min-h-7 px-1 text-[11px]",
                    })}
                  >
                    {t(item.label, item.labelEn)}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1">
                {shotPresets.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      updateCamera({
                        distance: item.distance,
                        target: { ...state.camera.target, y: item.targetY },
                      })
                    }
                    className={configChipClass({
                      isSelected: false,
                      className: "min-h-7 px-1 text-[11px]",
                    })}
                  >
                    {t(item.label, item.labelEn)}
                  </button>
                ))}
              </div>
              <LabeledSlider
                label={t("回り込み", "Orbit")}
                value={state.camera.azimuth}
                min={-180}
                max={180}
                step={1}
                unit="°"
                onChange={(azimuth) => updateCamera({ azimuth })}
              />
              <LabeledSlider
                label={t("高さ（＋で見下ろし）", "Height (+ looks down)")}
                value={state.camera.elevation}
                min={-60}
                max={89}
                step={1}
                unit="°"
                onChange={(elevation) => updateCamera({ elevation })}
              />
              <LabeledSlider
                label={t("距離", "Distance")}
                value={state.camera.distance}
                min={0.4}
                max={20}
                step={0.1}
                unit="m"
                onChange={(distance) => updateCamera({ distance })}
              />
              <LabeledSlider
                label={t("画角（小さいほど望遠）", "Field of view")}
                value={state.camera.fov}
                min={10}
                max={110}
                step={1}
                unit="°"
                onChange={(fov) => updateCamera({ fov })}
              />
              <LabeledSlider
                label={t("傾き", "Tilt")}
                value={state.camera.roll}
                min={-45}
                max={45}
                step={1}
                unit="°"
                onChange={(roll) => updateCamera({ roll })}
              />
              <Button size="sm" variant="outline" onClick={fitCamera}>
                <ScanIcon className="size-3.5" />
                {t("人形に合わせる", "Frame figures")}
              </Button>
            </>
          )}

          {tab === "person" && (
            <>
              <div className="flex flex-wrap items-center gap-1">
                {state.people.map((person, index) => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() =>
                      setState((prev) => ({ ...prev, selectedId: person.id }))
                    }
                    className={configChipClass({
                      isSelected: person.id === state.selectedId,
                      className: "min-h-7 px-2 text-xs",
                    })}
                  >
                    {t(`人${index + 1}`, `#${index + 1}`)}
                  </button>
                ))}
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 px-1.5 text-xs"
                  onClick={addPerson}
                  disabled={state.people.length >= maxScenePeople}
                >
                  <PlusIcon className="size-3.5" />
                  {t("追加", "Add")}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto h-7 px-1.5 text-muted-foreground"
                  onClick={removePerson}
                  disabled={state.people.length <= 1}
                  aria-label={t("選んだ人形を消す", "Remove figure")}
                >
                  <Trash2Icon className="size-3.5" />
                </Button>
              </div>

              {selectedPerson !== null && (
                <>
                  <div className="grid grid-cols-3 gap-1">
                    {posePresets.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => updatePerson({ pose: item.pose })}
                        className={configChipClass({
                          isSelected: presetId === item.id,
                          className: "min-h-7 px-1 text-[11px]",
                        })}
                      >
                        {t(item.label, item.labelEn)}
                      </button>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updatePerson({ pose: mirrorPose(selectedPerson.pose) })
                    }
                  >
                    <FlipHorizontal2Icon className="size-3.5" />
                    {t("ポーズを左右反転", "Mirror pose")}
                  </Button>
                  <LabeledSlider
                    label={t("向き", "Facing")}
                    value={selectedPerson.yaw}
                    min={-180}
                    max={180}
                    step={1}
                    unit="°"
                    onChange={(yaw) => updatePerson({ yaw })}
                  />
                  <LabeledSlider
                    label={t("身長", "Height")}
                    value={selectedPerson.height}
                    min={0.8}
                    max={2.2}
                    step={0.01}
                    unit="m"
                    onChange={(height) => updatePerson({ height })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <LabeledSlider
                      label={t("左右", "X")}
                      value={selectedPerson.x}
                      min={-5}
                      max={5}
                      step={0.05}
                      onChange={(x) => updatePerson({ x })}
                    />
                    <LabeledSlider
                      label={t("前後", "Z")}
                      value={selectedPerson.z}
                      min={-5}
                      max={5}
                      step={0.05}
                      onChange={(z) => updatePerson({ z })}
                    />
                  </div>

                  <details className="group rounded-md border px-2 py-1.5">
                    <summary className="flex cursor-pointer list-none items-center justify-between text-xs">
                      {t("関節を細かく動かす", "Adjust joints")}
                      <ChevronDownIcon className="size-3.5 transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="mt-2 flex flex-col gap-2">
                      <div className="grid grid-cols-3 gap-1">
                        {poseJoints.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setJoint(item)}
                            className={configChipClass({
                              isSelected: joint === item,
                              className: "min-h-7 px-0.5 text-[10px]",
                            })}
                          >
                            {t(
                              poseJointLabels[item][0],
                              poseJointLabels[item][1],
                            )}
                          </button>
                        ))}
                      </div>
                      {joint !== null &&
                        jointValue !== null &&
                        (
                          [
                            ["pitch", t("前・後ろ", "Forward / back")],
                            ["roll", t("横", "Sideways")],
                            ["yaw", t("ひねり", "Twist")],
                          ] as const
                        ).map(([axis, label]) => (
                          <LabeledSlider
                            key={axis}
                            label={label}
                            value={jointValue[axis]}
                            min={-180}
                            max={180}
                            step={1}
                            unit="°"
                            onChange={(value) =>
                              updatePerson({
                                pose: {
                                  ...selectedPerson.pose,
                                  [joint]: { ...jointValue, [axis]: value },
                                },
                              })
                            }
                          />
                        ))}
                    </div>
                  </details>
                </>
              )}
            </>
          )}
        </div>

        {/* 生成への使い方 */}
        <div className="flex flex-col gap-2 border-t pt-2">
          <div className="grid grid-cols-3 gap-1">
            {outputOptions.map((option) => {
              const isDisabled =
                option.value !== "angle" && !props.isControlNetAvailable
              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={isDisabled}
                  onClick={() =>
                    setState((prev) => ({ ...prev, output: option.value }))
                  }
                  className={configChipClass({
                    isSelected: output === option.value,
                    isDisabled,
                    className: "min-h-8 px-1 text-xs",
                  })}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {outputOptions.find((option) => option.value === output)
              ?.description ?? ""}
            {!props.isControlNetAvailable &&
              t(
                "（このモデルは ControlNet を使えないため、アングルだけ使えます）",
                " (This model cannot use ControlNet.)",
              )}
          </p>
          {output !== "angle" && (
            <>
              <LabeledSlider
                label={t("強さ", "Weight")}
                value={state.weight}
                min={0.1}
                max={1.5}
                step={0.05}
                onChange={(weight) => setState((prev) => ({ ...prev, weight }))}
              />
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="scene-3d-angle-tags">
                  {t(
                    "アングルの言葉もプロンプトに足す",
                    "Also add angle words",
                  )}
                </label>
                <Switch
                  id="scene-3d-angle-tags"
                  checked={state.isAddAngleTags}
                  onCheckedChange={(isAddAngleTags) =>
                    setState((prev) => ({ ...prev, isAddAngleTags }))
                  }
                />
              </div>
            </>
          )}
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={props.onCancel}
            >
              {t("キャンセル", "Cancel")}
            </Button>
            <Button
              className={cn("flex-1")}
              onClick={apply}
              disabled={isLoading || loadError}
            >
              {t("決定", "Apply")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
