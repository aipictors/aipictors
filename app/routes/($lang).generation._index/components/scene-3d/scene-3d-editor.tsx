import {
  FlipHorizontal2Icon,
  ImagePlusIcon,
  Loader2Icon,
  PlusIcon,
  ScanIcon,
  Trash2Icon,
  UserRoundPlusIcon,
} from "lucide-react"
import { useContext, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Slider } from "~/components/ui/slider"
import { Switch } from "~/components/ui/switch"
import { AuthContext } from "~/contexts/auth-context"
import { useTranslation } from "~/hooks/use-translation"
import { cn } from "~/lib/utils"
import { configChipClass } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import {
  readBackgroundFromImage,
  Scene3dBackgroundPanel,
} from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-background-panel"
import {
  readCharacterFromImage,
  Scene3dCharacterPanel,
} from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-character-panel"
import type {
  SceneCamera,
  SceneEngine,
  SceneViewMode,
} from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-engine.client"
import {
  composeSceneImage,
  type DropPoint,
  useImageDrop,
} from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-image-reader"
import {
  mirrorPose,
  type PoseJoint,
  poseJointLabels,
  poseJoints,
  posePresets,
  type ScenePerson,
  scenePersonColors,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  type SceneCharacterRegion,
  toCharacterPrompt,
  toCharacterRegions,
} from "~/routes/($lang).generation._index/utils/scene-3d-character"
import { findCameraAngleTags } from "~/routes/($lang).generation._index/utils/scene-3d-prompt"
import {
  createInitialScene3dState,
  createScenePerson,
  defaultCompositeStrength,
  maxScenePeople,
  type Scene3dOutput,
  type Scene3dState,
} from "~/routes/($lang).generation._index/utils/scene-3d-state"
import { FILE_DROP_ZONE_ATTRIBUTE } from "~/utils/file-drop-zone"

type Props = {
  /** 前回の続き */
  initialState: Scene3dState | null
  width: number
  height: number
  /** ControlNet を使えるモデルか（使えないときはアングルの言葉だけ） */
  isControlNetAvailable: boolean
  /** プロンプトを BREAK で区切れるモデルか（SD 系。人形ごとのキャラを区切る） */
  isBreakSupported: boolean
  /** 背景の絵との合成（画像から生成）を使えるか（ライト以上） */
  isCompositeAvailable: boolean
  onCancel: () => void
  onApply: (result: {
    state: Scene3dState
    output: Scene3dOutput
    imageDataUrl: string | null
    weight: number
    angleTags: string[] | null
    /** 人形のキャラ・背景をプロンプトに足す部分（どちらも無ければ空） */
    characterPrompt: string
    /** 人形ごとのキャラを描く範囲（生成サーバーがその範囲だけにその人のタグを効かせる） */
    characterRegions: SceneCharacterRegion[]
    /** 背景の絵に人形を重ねた絵と描き直す強さ（「画像から生成」に入れる。合成しないときは null） */
    composite: { imageDataUrl: string; strength: number } | null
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
  const authContext = useContext(AuthContext)

  const containerRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<SceneEngine | null>(null)

  const [state, setState] = useState<Scene3dState>(
    () => props.initialState ?? createInitialScene3dState(),
  )
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [viewMode, setViewMode] = useState<SceneViewMode>("model")
  const [tab, setTab] = useState<"camera" | "person" | "pose" | "background">(
    "person",
  )
  const [isReadingBackground, setIsReadingBackground] = useState(false)
  /** 画像を読み取っている人形（3D の画面の人形に落としたとき） */
  const [readingPersonId, setReadingPersonId] = useState<string | null>(null)
  /** 画像を引っ張っている間、落とす先の人形（null なら背景） */
  const [dropTargetId, setDropTargetId] = useState<string | null>(null)
  const [isApplying, setIsApplying] = useState(false)
  const [joint, setJoint] = useState<PoseJoint | null>(null)
  const [angleTags, setAngleTags] = useState<string[]>([])
  const [headPositions, setHeadPositions] = useState<
    { id: string; x: number; y: number }[]
  >([])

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
            // ポーズを付けている途中は、人形をタップしてもポーズのタブのまま
            if (id !== null) {
              setTab((prev) => (prev === "pose" ? prev : "person"))
            }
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
          onSelectJoint: (_personId, selected) => {
            setJoint(selected)
          },
          onRotateJoint: (personId, selected, delta) => {
            const clampAngle = (value: number) =>
              Math.max(-180, Math.min(180, Math.round(value)))
            setState((prev) => ({
              ...prev,
              people: prev.people.map((person) => {
                if (person.id !== personId) return person
                const current = person.pose[selected]
                return {
                  ...person,
                  pose: {
                    ...person.pose,
                    [selected]: {
                      ...current,
                      pitch: clampAngle(current.pitch + delta.pitch),
                      roll: clampAngle(current.roll + delta.roll),
                    },
                  },
                }
              }),
            }))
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
    setHeadPositions(engine.findHeadPositions())
  }, [state.people, state.selectedId, state.camera, isLoading])

  useEffect(() => {
    engineRef.current?.setViewMode(viewMode)
  }, [viewMode, isLoading])

  const backdropUrl = state.background?.imageUrl ?? null
  const isComposite =
    props.isCompositeAvailable &&
    backdropUrl !== null &&
    state.isCompositeBackground === true
  useEffect(() => {
    engineRef.current?.setBackdrop(backdropUrl !== null, isComposite)
  }, [backdropUrl, isComposite, isLoading])

  const findDropTarget = (point: DropPoint) =>
    engineRef.current?.findPersonAt(point.clientX, point.clientY) ?? null

  /** 3D の画面の人形に落とした画像を、その人形のキャラにする */
  const readCharacterForPerson = (personId: string, file: Blob) => {
    setState((prev) => ({ ...prev, selectedId: personId }))
    setTab("person")
    setReadingPersonId(personId)
    readCharacterFromImage(file)
      .then((character) => {
        if (character === null) throw new Error("empty")
        setState((prev) => ({
          ...prev,
          people: prev.people.map((person) =>
            person.id === personId ? { ...person, character } : person,
          ),
        }))
      })
      .catch(() => {
        toast(
          t(
            "画像からキャラの特徴を読めませんでした。言葉で入力してください",
            "Could not read the image. Please describe the character in words",
          ),
        )
      })
      .finally(() => setReadingPersonId(null))
  }

  /** 3D の画面に落とした画像を背景にする */
  const readBackground = (file: Blob) => {
    setTab("background")
    setIsReadingBackground(true)
    readBackgroundFromImage(file)
      .then((background) => {
        if (background === null) throw new Error("empty")
        setState((prev) => ({ ...prev, background }))
      })
      .catch(() => {
        toast(
          t(
            "画像から背景の特徴を読めませんでした。言葉で入力してください",
            "Could not read the background. Please describe it in words",
          ),
        )
      })
      .finally(() => setIsReadingBackground(false))
  }

  // 3D の画面に画像をドロップすると、人形の上ならその人形のキャラ、それ以外なら背景にする
  const { isDragging: isDraggingOnView, dropProps: viewDropProps } =
    useImageDrop(
      (file, point) => {
        setDropTargetId(null)
        if (authContext.isNotLoggedIn) return
        if (file === null) {
          toast(
            t(
              "この画像は読み込めませんでした。画像を保存してからドロップしてください",
              "Could not load this image. Save it first, then drop the file",
            ),
          )
          return
        }
        const personId = findDropTarget(point)
        if (personId !== null) {
          readCharacterForPerson(personId, file)
          return
        }
        readBackground(file)
      },
      { onDragMove: (point) => setDropTargetId(findDropTarget(point)) },
    )

  // ポーズのタブでは、3D の画面で手足をドラッグして曲げる（人形は動かさない）
  useEffect(() => {
    engineRef.current?.setJointMode(tab === "pose", joint)
  }, [tab, joint, isLoading])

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

  const apply = async () => {
    const engine = engineRef.current
    if (engine === null || isApplying) return
    const imageDataUrl =
      output === "pose"
        ? engine.renderPoseImage(props.width, props.height)
        : output === "depth"
          ? engine.renderDepthImage(props.width, props.height)
          : null
    const order = engine.findScreenOrder()
    const orderedCharacters = order.map(
      (id) =>
        state.people.find((person) => person.id === id)?.character ?? null,
    )
    const characterPrompt = toCharacterPrompt({
      characters: orderedCharacters,
      background: state.background?.tags ?? null,
      isBreakSupported: props.isBreakSupported,
    })
    const boxes = engine.findScreenBoxes()
    const characterRegions = toCharacterRegions({
      characters: orderedCharacters,
      boxes: order.map((id) => boxes.get(id) ?? null),
      isBreakSupported: props.isBreakSupported,
    })
    // 合成: 背景の絵に人形を重ねた絵を「画像から生成」の元にする（人物は骨格・奥行きで描かせる）
    let composite: { imageDataUrl: string; strength: number } | null = null
    if (isComposite && backdropUrl !== null) {
      setIsApplying(true)
      try {
        composite = {
          imageDataUrl: await composeSceneImage({
            backgroundUrl: backdropUrl,
            figureDataUrl: engine.renderFigureImage(props.width, props.height),
            width: props.width,
            height: props.height,
          }),
          strength: state.compositeStrength ?? defaultCompositeStrength,
        }
      } catch {
        toast(
          t(
            "背景の絵を読み込めませんでした。画像を保存してから、ファイルで選んでください",
            "Could not load the background picture. Save it and choose the file instead",
          ),
        )
        return
      } finally {
        setIsApplying(false)
      }
    }
    props.onApply({
      state,
      output,
      imageDataUrl,
      weight: state.weight,
      angleTags: state.isAddAngleTags || output === "angle" ? angleTags : null,
      characterPrompt,
      characterRegions,
      composite,
    })
  }

  const outputOptions: {
    value: Scene3dOutput
    label: string
    description: string
  }[] = [
    {
      value: "pose",
      label: t("骨格", "Skeleton"),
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

  const personPicker = (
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
            className: "min-h-9 gap-1.5 px-2 text-xs",
          })}
        >
          {person.character?.imageUrl ? (
            <img
              src={person.character.imageUrl}
              alt=""
              className="size-6 rounded-full border-2 object-cover"
              style={{
                borderColor:
                  scenePersonColors[index % scenePersonColors.length],
              }}
            />
          ) : (
            <span
              className="size-3 rounded-full"
              style={{
                backgroundColor:
                  scenePersonColors[index % scenePersonColors.length],
              }}
            />
          )}
          {t(`人${index + 1}`, `#${index + 1}`)}
        </button>
      ))}
      {tab === "person" && (
        <>
          <Button
            size="sm"
            variant="outline"
            className="h-9 border-dashed px-2 text-xs"
            onClick={addPerson}
            disabled={state.people.length >= maxScenePeople}
          >
            <PlusIcon className="size-3.5" />
            {t("人形を追加", "Add figure")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto h-9 px-2 text-muted-foreground"
            onClick={removePerson}
            disabled={state.people.length <= 1}
            aria-label={t("選んだ人形を消す", "Remove figure")}
          >
            <Trash2Icon className="size-4" />
          </Button>
        </>
      )}
    </div>
  )

  const hint =
    tab === "background"
      ? t(
          "画像を 3D の画面の何もない所に落とすと背景、人形の上に落とすとその人のキャラになります",
          "Drop an image on empty space for the background, or on a figure for its character",
        )
      : tab === "pose"
        ? t(
            "手足をタップして選び、ドラッグで曲げます。何もない所のドラッグで回す・ピンチで寄る",
            "Tap a limb to select it and drag to bend. Drag empty space to orbit, pinch to zoom",
          )
        : t(
            "人形はドラッグで動かす・頭の上の丸でキャラを決める（画像を人形に落としても可）。何もない所のドラッグで回す・ピンチで寄る",
            "Drag a figure to move it, tap the circle above its head (or drop an image on it) for its character. Drag empty space to orbit, pinch to zoom",
          )

  return (
    <div
      // 3D で構図の中では、画像のドロップで投稿画面へ移らない（背景・キャラの欄以外に落としたときは何もしない）
      {...{ [FILE_DROP_ZONE_ATTRIBUTE]: "" }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => event.preventDefault()}
      className="flex min-h-0 flex-1 flex-col gap-2 md:flex-row md:gap-3"
    >
      {/* 3D の画面（生成のサイズと同じ縦横比）。スマホでは画面の上 4 割ほどに収め、下の操作と決定ボタンが隠れないようにする */}
      <div className="flex min-w-0 shrink-0 flex-col gap-1.5 md:flex-1">
        <div className="flex gap-1">
          {(
            [
              ["model", t("3D", "3D")],
              ["pose", t("骨格", "Skeleton")],
              ["depth", t("奥行き", "Depth")],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={configChipClass({
                isSelected: viewMode === mode,
                className: "min-h-8 px-2.5 text-xs",
              })}
            >
              {label}
            </button>
          ))}
          <span className="ml-auto self-center text-[11px] text-muted-foreground">
            {t("出力の見え方", "Output preview")}
          </span>
        </div>
        <div
          {...viewDropProps}
          className="flex items-center justify-center rounded-lg bg-muted/40 [--scene-h:min(36dvh,560px)] md:[--scene-h:min(52vh,560px)]"
        >
          <div
            ref={containerRef}
            className="relative isolate w-full overflow-hidden rounded-lg"
            style={{
              aspectRatio: `${props.width} / ${props.height}`,
              maxHeight: "var(--scene-h)",
              maxWidth: `calc(var(--scene-h) * ${props.width / props.height})`,
            }}
          >
            {/* 背景の画像（3D の画面の後ろ。出力の骨格・奥行きの画像には入らない） */}
            {backdropUrl !== null && viewMode === "model" && (
              <img
                src={backdropUrl}
                alt=""
                className="-z-10 pointer-events-none absolute inset-0 size-full object-cover"
                style={{
                  opacity: isComposite ? 1 : (state.backgroundOpacity ?? 0.6),
                }}
              />
            )}
            {/* 画像を引っ張っている間は、落とす先（人形のキャラ / 背景）を出す */}
            {(isDraggingOnView || isReadingBackground) && (
              <div
                className={cn(
                  "pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-center gap-1.5 py-1.5 text-sm",
                  isReadingBackground
                    ? "inset-y-0 bg-background/70 text-primary"
                    : "bg-black/60 text-white",
                )}
              >
                {isReadingBackground ? (
                  <>
                    <Loader2Icon className="size-4 animate-spin" />
                    {t("背景を読み取り中", "Reading background")}
                  </>
                ) : dropTargetId !== null ? (
                  <>
                    <UserRoundPlusIcon className="size-4" />
                    {t(
                      `人${state.people.findIndex((person) => person.id === dropTargetId) + 1} のキャラにする`,
                      `Set as #${state.people.findIndex((person) => person.id === dropTargetId) + 1}'s character`,
                    )}
                  </>
                ) : (
                  <>
                    <ImagePlusIcon className="size-4" />
                    {t(
                      "背景にする（人形の上に落とすとその人のキャラ）",
                      "Set as background (drop on a figure for its character)",
                    )}
                  </>
                )}
              </div>
            )}
            {isDraggingOnView && dropTargetId === null && (
              <div className="pointer-events-none absolute inset-2 z-[5] rounded-md border-2 border-white/80 border-dashed" />
            )}
            {(isLoading || loadError) && (
              <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-sm">
                {loadError ? (
                  t("3D を読み込めませんでした", "Could not load 3D")
                ) : (
                  <Loader2Icon className="size-5 animate-spin" />
                )}
              </div>
            )}
            {/* 人形の頭の上に、キャラの画像（まだ無ければ「＋」）を出す。タップでその人形のキャラを決める・画像を落としてもよい */}
            {viewMode === "model" &&
              state.people.map((person, index) => {
                const position = headPositions.find(
                  (item) => item.id === person.id,
                )
                if (position === undefined) return null
                const color =
                  scenePersonColors[index % scenePersonColors.length]
                const imageUrl = person.character?.imageUrl ?? null
                const isDropTarget =
                  isDraggingOnView && dropTargetId === person.id
                const isReading = readingPersonId === person.id
                // ポーズを付けている間は、キャラの無い人形の「＋」は出さない（手足を触る邪魔になる）
                if (imageUrl === null && tab === "pose" && !isDropTarget) {
                  return null
                }
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => {
                      setState((prev) => ({ ...prev, selectedId: person.id }))
                      setTab("person")
                    }}
                    aria-label={t(
                      `人${index + 1} のキャラを決める`,
                      `Set #${index + 1}'s character`,
                    )}
                    className={cn(
                      "-translate-x-1/2 -translate-y-full absolute z-[6] flex size-9 items-center justify-center overflow-hidden rounded-full border-2 shadow transition-transform md:size-11",
                      imageUrl === null &&
                        "border-dashed bg-black/45 text-white hover:bg-black/60",
                      isDropTarget && "scale-125 ring-4 ring-white/80",
                      isDraggingOnView && "pointer-events-none",
                    )}
                    style={{
                      left: `${position.x * 100}%`,
                      top: `${position.y * 100}%`,
                      borderColor: color,
                    }}
                  >
                    {imageUrl !== null ? (
                      <img
                        src={imageUrl}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      <UserRoundPlusIcon className="size-4 md:size-5" />
                    )}
                    {isReading && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-white">
                        <Loader2Icon className="size-4 animate-spin" />
                      </span>
                    )}
                  </button>
                )
              })}
            {isComposite && viewMode === "model" && !isDraggingOnView && (
              <span className="pointer-events-none absolute bottom-2 left-2 z-[6] rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">
                {t(
                  "合成：人形を人物に描き直します",
                  "Composite: figures become people",
                )}
              </span>
            )}
            {tab === "pose" && joint !== null && (
              <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">
                {t(poseJointLabels[joint][0], poseJointLabels[joint][1])}
              </span>
            )}
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground">{hint}</p>
        {angleTags.length > 0 && (
          <p className="hidden truncate text-[11px] text-muted-foreground md:block">
            {t("アングル：", "Angle: ")}
            <span className="font-mono text-foreground">
              {angleTags.join(", ")}
            </span>
          </p>
        )}
      </div>

      {/* 操作。スマホでは残りの高さでスクロールし、決定ボタンはいつも下に見えている */}
      <div className="flex min-h-0 w-full flex-1 flex-col gap-2 md:w-64 md:flex-none md:shrink-0 md:gap-3">
        <div className="grid shrink-0 grid-cols-4 gap-1">
          {(
            [
              ["person", t("人形", "Figures")],
              ["pose", t("ポーズ", "Pose")],
              ["camera", t("カメラ", "Camera")],
              ["background", t("背景", "Background")],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={configChipClass({
                isSelected: tab === value,
                className: "min-h-9 text-xs",
              })}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain pr-1 md:max-h-[52vh] md:flex-none">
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
                      className: "min-h-9 px-1 text-[11px]",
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
                      className: "min-h-9 px-1 text-[11px]",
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

          {tab === "background" && (
            <Scene3dBackgroundPanel
              background={state.background ?? null}
              onChange={(background) =>
                setState((prev) => ({ ...prev, background }))
              }
              opacity={state.backgroundOpacity ?? 0.6}
              onChangeOpacity={(backgroundOpacity) =>
                setState((prev) => ({ ...prev, backgroundOpacity }))
              }
              isComposite={state.isCompositeBackground === true}
              onChangeComposite={(isCompositeBackground) =>
                setState((prev) => ({ ...prev, isCompositeBackground }))
              }
              compositeStrength={
                state.compositeStrength ?? defaultCompositeStrength
              }
              onChangeCompositeStrength={(compositeStrength) =>
                setState((prev) => ({ ...prev, compositeStrength }))
              }
              isCompositeAvailable={props.isCompositeAvailable}
            />
          )}

          {tab === "person" && (
            <>
              {personPicker}
              {selectedPerson !== null && (
                <>
                  <Scene3dCharacterPanel
                    key={selectedPerson.id}
                    character={selectedPerson.character ?? null}
                    color={
                      scenePersonColors[
                        state.people.indexOf(selectedPerson) %
                          scenePersonColors.length
                      ]
                    }
                    onChange={(character) => updatePerson({ character })}
                  />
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
                </>
              )}
            </>
          )}

          {tab === "pose" && (
            <>
              {state.people.length > 1 && personPicker}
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
                          className: "min-h-9 px-1 text-[11px]",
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
                  <div className="flex flex-col gap-2 rounded-md border px-2 py-2">
                    <p className="text-xs">{t("曲げる所", "Part to bend")}</p>
                    <div className="grid grid-cols-3 gap-1">
                      {poseJoints.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setJoint(item)}
                          className={configChipClass({
                            isSelected: joint === item,
                            className: "min-h-9 px-0.5 text-[10px]",
                          })}
                        >
                          {t(
                            poseJointLabels[item][0],
                            poseJointLabels[item][1],
                          )}
                        </button>
                      ))}
                    </div>
                    {joint === null && (
                      <p className="text-[11px] text-muted-foreground">
                        {t(
                          "3D の画面で手足をタップするか、上から選んでください。",
                          "Tap a limb in the 3D view or pick one above.",
                        )}
                      </p>
                    )}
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
                </>
              )}
            </>
          )}

          {/* 生成への使い方の細かい設定（スマホでは決定ボタンの上を狭くしないようにここへ） */}
          {output !== "angle" && (
            <div className="flex flex-col gap-2 border-t pt-2">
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
            </div>
          )}
        </div>

        {/* 生成への使い方と決定（いつも見えている） */}
        <div className="flex shrink-0 flex-col gap-2 border-t pt-2 pb-[env(safe-area-inset-bottom)]">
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
                    className: "min-h-9 px-1 text-xs",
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
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="h-11 flex-1"
              onClick={props.onCancel}
            >
              {t("キャンセル", "Cancel")}
            </Button>
            <Button
              className={cn("h-11 flex-1")}
              onClick={() => void apply()}
              disabled={isLoading || loadError || isApplying}
            >
              {isApplying && <Loader2Icon className="size-4 animate-spin" />}
              {isComposite
                ? t("合成して決定", "Composite & apply")
                : t("決定", "Apply")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
