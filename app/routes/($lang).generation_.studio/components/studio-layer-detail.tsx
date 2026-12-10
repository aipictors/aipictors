import {
  findStudioLibraryEntry,
  isStudioLibraryId,
} from "~/routes/($lang).generation_.studio/utils/studio-object-library"
import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import {
  Camera,
  ChevronDownIcon,
  FlipHorizontal2Icon,
  Hand,
  ImagePlusIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react"
import { useRef } from "react"
import { PhotoMaterialPicker } from "~/routes/($lang).generation._index/components/photo-composite/photo-material-picker"
import { Input } from "~/components/ui/input"
import { Slider } from "~/components/ui/slider"
import { Switch } from "~/components/ui/switch"
import { StudioBoardControls } from "~/routes/($lang).generation_.studio/components/studio-board-controls"
import { Textarea } from "~/components/ui/textarea"
import { cn } from "~/lib/utils"
import { configChipClass } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import { Scene3dCharacterPanel } from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-character-panel"
import { SceneLightEditor } from "~/routes/($lang).generation._index/components/scene-3d/scene-light-editor"
import {
  createStandingPose,
  type JointRotation,
  mirrorPose,
  type PoseJoint,
  poseJointLabels,
  poseJoints,
  posePresets,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  StudioBodyPanel,
  StudioExpressionPanel,
  StudioGuidesPanel,
  StudioHairPanel,
  StudioHandsPanel,
} from "~/routes/($lang).generation_.studio/components/studio-doll-panel"
import {
  findStudioObject,
  studioCharacterModels,
} from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import {
  createDefaultHair,
  createStandardBody,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import {
  type StudioDrawStrength,
  studioDrawStrengths,
} from "~/routes/($lang).generation_.studio/utils/studio-draw-guide"
import type {
  StudioBackgroundLayer,
  StudioBlendMode,
  StudioCamera,
  StudioDrawingLayer,
  StudioInfluence,
  StudioLayer,
  StudioPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"
import { isDollCharacter } from "~/routes/($lang).generation_.studio/utils/studio-state"

type Props = {
  /** 光源の向き（左・右・逆光）の基準になるカメラの水平の角度（度） */
  cameraAzimuth?: number
  /** 光を当てる中心（人物のあたり） */
  lightSubject?: { x: number; y: number; z: number }
  layer: StudioLayer
  /** mergeKey が同じ変更は、元に戻すとき 1 回にまとめる（スライダー） */
  onChange: (
    update: (layer: StudioLayer) => StudioLayer,
    mergeKey?: string,
  ) => void
  isPoseTool: boolean
  onTogglePoseTool: () => void
  selectedJoint: PoseJoint | null
  onSelectJoint: (joint: PoseJoint) => void
  /** 制御点を出している髪の房（デッサン人形） */
  selectedTuftId?: string | null
  onSelectTuft?: (id: string | null) => void
  onPickBackground: (file: File) => void
  onRestoreCamera: (camera: StudioCamera) => void
  /** 描画の影響の強さ（画像から生成の変更度に使う） */
  drawStrength?: StudioDrawStrength
  onChangeDrawStrength?: (value: StudioDrawStrength) => void
  /** 今の設定では、描画を画像から生成（ライト以上）で反映する */
  isDrawImg2img?: boolean
  /** 人物の見た目・ポーズのプリセット（StudioPersonPanel に出す）を出さない */
  isPersonLookHidden?: boolean
  className?: string
}

/** どの種類のレイヤーにもある項目 */
type StudioCommonFields = Pick<
  StudioLayer,
  "name" | "opacity" | "blend" | "isUsedForGeneration" | "prompt" | "influences"
>

const kindLabels: Record<StudioLayer["kind"], MessageDescriptor> = {
  person: msg`3D人物`,
  object: msg`3Dオブジェクト`,
  drawing: msg`描画（2D）`,
  background: msg`背景`,
  light: msg`光源`,
}

const blendLabels: { value: StudioBlendMode; label: MessageDescriptor }[] = [
  { value: "normal", label: msg`通常` },
  { value: "multiply", label: msg`乗算` },
  { value: "screen", label: msg`スクリーン` },
  { value: "overlay", label: msg`オーバーレイ` },
]

function Field(props: {
  label: string
  children: React.ReactNode
  hint?: string
}) {
  return (
    <div className="space-y-1.5">
      <div className="font-medium text-muted-foreground text-xs">
        {props.label}
      </div>
      {props.children}
      {props.hint && (
        <p className="text-[11px] text-muted-foreground">{props.hint}</p>
      )}
    </div>
  )
}

function NumberSlider(props: {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit?: string
  onChange: (value: number) => void
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span>{props.label}</span>
        <span className="text-muted-foreground tabular-nums">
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
 * 選んだレイヤーの詳細（種類・ブレンド・不透明度・生成に使用・割り当てるプロンプト・生成への反映方法、人物のポーズなど）
 */
export function StudioLayerDetail(props: Props) {
  const { t } = useLingui()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const layer = props.layer
  const isLocked = layer.isLocked

  /** どの種類にもある項目を変える */
  const change = (patch: Partial<StudioCommonFields>, mergeKey?: string) =>
    props.onChange((current) => ({ ...current, ...patch }), mergeKey)

  const changePerson = (patch: Partial<StudioPersonLayer>, mergeKey?: string) =>
    props.onChange(
      (current) =>
        current.kind === "person" ? { ...current, ...patch } : current,
      mergeKey,
    )

  const changeDrawing = (patch: Partial<StudioDrawingLayer>) =>
    props.onChange((current) =>
      current.kind === "drawing" ? { ...current, ...patch } : current,
    )

  const changeBackground = (
    patch: Partial<StudioBackgroundLayer>,
    mergeKey?: string,
  ) =>
    props.onChange(
      (current) =>
        current.kind === "background" ? { ...current, ...patch } : current,
      mergeKey,
    )

  const influenceOptions: {
    value: StudioInfluence
    label: string
    isAvailable: boolean
  }[] = [
    {
      value: "region",
      label: t`領域（マスク）`,
      // 人物ごとの範囲だけ今の生成で使える（物・描画の範囲は準備中）
      isAvailable: layer.kind === "person",
    },
    {
      value: "depth",
      label: t`奥行き`,
      isAvailable: layer.kind === "person" || layer.kind === "object",
    },
    { value: "reference", label: t`参照画像`, isAvailable: false },
  ]

  const toggleInfluence = (value: StudioInfluence) => {
    const next = layer.influences.includes(value)
      ? layer.influences.filter((item) => item !== value)
      : [...layer.influences, value]
    change({ influences: next })
  }

  const setJointRotation = (
    joint: PoseJoint,
    axis: keyof JointRotation,
    value: number,
  ) => {
    props.onChange((current) => {
      if (current.kind !== "person") return current
      return {
        ...current,
        pose: {
          ...current.pose,
          [joint]: { ...current.pose[joint], [axis]: value },
        },
      }
    }, `joint:${layer.id}:${joint}:${axis}`)
  }

  const promptPlaceholder =
    layer.kind === "person"
      ? t`この人の見た目（例: silver hair, school uniform）`
      : layer.kind === "background"
        ? t`場所・背景（例: classroom, sunset）`
        : t`プロンプトに足す言葉（例: red sofa）`

  if (layer.kind === "light") {
    return (
      <section className={cn("flex flex-col gap-4", props.className)}>
        <div className="flex items-end gap-2">
          <Field label={t`名前`}>
            <Input
              value={layer.name}
              maxLength={40}
              onChange={(event) =>
                change({ name: event.target.value }, `name:${layer.id}`)
              }
              className="h-9"
            />
          </Field>
          <span className="mb-2 shrink-0 rounded-md bg-muted px-2 py-1 text-xs">
            {t(kindLabels[layer.kind])}
          </span>
        </div>
        <label className="flex items-center justify-between gap-2 text-sm">
          <span>{t`生成に使用（照明のプロンプトを足す）`}</span>
          <Switch
            checked={layer.isUsedForGeneration}
            onCheckedChange={(checked) =>
              change({ isUsedForGeneration: checked })
            }
          />
        </label>
        <SceneLightEditor
          light={layer.light}
          cameraAzimuth={props.cameraAzimuth ?? 0}
          subject={props.lightSubject ?? { x: 0, y: 0.9, z: 0 }}
          onChange={(light, mergeKey) =>
            props.onChange(
              (current) =>
                current.kind === "light" ? { ...current, light } : current,
              mergeKey === undefined ? undefined : `${mergeKey}:${layer.id}`,
            )
          }
        />
      </section>
    )
  }

  return (
    <section className={cn("flex flex-col gap-4", props.className)}>
      <div className="flex items-end gap-2">
        <Field label={t`名前`}>
          <Input
            value={layer.name}
            maxLength={40}
            onChange={(event) =>
              change({ name: event.target.value }, `name:${layer.id}`)
            }
            className="h-9"
          />
        </Field>
        <span className="mb-2 shrink-0 rounded-md bg-muted px-2 py-1 text-xs">
          {t(kindLabels[layer.kind])}
        </span>
      </div>

      {isLocked && (
        <p className="rounded-md bg-amber-500/10 px-2 py-1.5 text-amber-700 text-xs dark:text-amber-300">
          {t`ロック中です。3D の画面では選べず、動かせません`}
        </p>
      )}

      {(layer.kind === "drawing" || layer.kind === "background") && (
        <Field label={t`ブレンド`}>
          <div className="grid grid-cols-4 gap-1">
            {blendLabels.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => change({ blend: item.value })}
                className={configChipClass({
                  isSelected: layer.blend === item.value,
                  className: "h-8 px-1 text-[11px]",
                })}
              >
                {t(item.label)}
              </button>
            ))}
          </div>
        </Field>
      )}

      <NumberSlider
        label={t`不透明度`}
        value={layer.opacity}
        min={0.05}
        max={1}
        step={0.05}
        onChange={(value) => change({ opacity: value }, `opacity:${layer.id}`)}
      />

      <details className="group rounded-lg border">
        <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-muted-foreground text-xs">
          {t`詳しく（生成への反映: 領域・奥行き・参照画像）`}
          <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-3 border-t p-3">
          <label className="flex items-center justify-between gap-2 text-sm">
            <span>{t`生成に使用（領域として渡す）`}</span>
            <Switch
              checked={layer.isUsedForGeneration}
              onCheckedChange={(checked) =>
                change({ isUsedForGeneration: checked })
              }
            />
          </label>
          <Field
            label={
              layer.kind === "person"
                ? t`割り当てるプロンプト`
                : t`生成のとき足す言葉`
            }
            hint={
              layer.kind === "person"
                ? t`2 人以上いるとき、この人の範囲だけに効かせます`
                : t`プロンプトの最後に自動で足します。別の物に見立てるときは書き換えるか、空にしてください`
            }
          >
            <Textarea
              value={layer.prompt}
              placeholder={promptPlaceholder}
              rows={2}
              maxLength={400}
              onChange={(event) =>
                change({ prompt: event.target.value }, `prompt:${layer.id}`)
              }
              className="min-h-14 text-sm"
            />
          </Field>
          {layer.kind !== "background" && (
            <Field label={t`生成への反映方法`}>
              <div className="grid grid-cols-3 gap-1">
                {influenceOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    disabled={!option.isAvailable}
                    onClick={() => toggleInfluence(option.value)}
                    title={option.isAvailable ? undefined : t`準備中`}
                    className={configChipClass({
                      isSelected:
                        option.isAvailable &&
                        layer.influences.includes(option.value),
                      isDisabled: !option.isAvailable,
                      className: "h-9 px-1 text-[11px]",
                    })}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </Field>
          )}
        </div>
      </details>

      {layer.kind === "person" && (
        <div className="space-y-3">
          {!props.isPersonLookHidden && (
            <>
              <Field label={t`人物のモデル`}>
                <div className="grid grid-cols-2 gap-1">
                  {studioCharacterModels.map((model) => (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() =>
                        changePerson({
                          characterId: model.id,
                          // デッサン人形に替えたとき、体型・髪が無ければ標準・ボブにする
                          ...(isDollCharacter(model.id) &&
                          layer.body === undefined
                            ? { body: createStandardBody() }
                            : {}),
                          ...(isDollCharacter(model.id) &&
                          layer.hair === undefined
                            ? {
                                hair: createDefaultHair(),
                              }
                            : {}),
                        })
                      }
                      className={configChipClass({
                        isSelected: layer.characterId === model.id,
                        className: "h-8 px-1 text-xs",
                      })}
                    >
                      {t(model.label)}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label={t`性別（人数のタグに使います）`}>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { value: "girl", label: t`女の子` },
                      { value: "boy", label: t`男の子` },
                      { value: null, label: t`指定なし` },
                    ] as const
                  ).map((item) => (
                    <button
                      key={String(item.value)}
                      type="button"
                      onClick={() => changePerson({ gender: item.value })}
                      className={configChipClass({
                        isSelected: layer.gender === item.value,
                        className: "h-8 px-1 text-xs",
                      })}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label={t`キャラ`}>
                <Scene3dCharacterPanel
                  character={layer.character ?? null}
                  color="#d946ef"
                  onChange={(character) => changePerson({ character })}
                />
              </Field>
              {isDollCharacter(layer.characterId) ? (
                <>
                  <StudioBodyPanel layer={layer} onChange={changePerson} />
                  <StudioHairPanel
                    layer={layer}
                    onChange={changePerson}
                    selectedTuftId={props.selectedTuftId ?? null}
                    onSelectTuft={(id) => props.onSelectTuft?.(id)}
                  />
                </>
              ) : (
                <NumberSlider
                  label={t`身長`}
                  value={layer.height}
                  min={1.0}
                  max={2.0}
                  step={0.01}
                  unit="m"
                  onChange={(value) =>
                    changePerson({ height: value }, `height:${layer.id}`)
                  }
                />
              )}
              <StudioHandsPanel layer={layer} onChange={changePerson} />
              {isDollCharacter(layer.characterId) && (
                <>
                  <StudioExpressionPanel
                    layer={layer}
                    onChange={changePerson}
                  />
                  <StudioGuidesPanel layer={layer} onChange={changePerson} />
                </>
              )}
              <Field label={t`ポーズ`}>
                <div className="grid grid-cols-3 gap-1">
                  {posePresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        changePerson({ pose: structuredClone(preset.pose) })
                      }
                      className="h-9 rounded-md border bg-background px-1 text-xs hover:bg-muted"
                    >
                      {t(preset.label)}
                    </button>
                  ))}
                </div>
                <div className="mt-1 grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      changePerson({ pose: mirrorPose(layer.pose) })
                    }
                    className="flex h-9 items-center justify-center gap-1 rounded-md border bg-background text-xs hover:bg-muted"
                  >
                    <FlipHorizontal2Icon className="size-3.5" />
                    {t`左右反転`}
                  </button>
                  <button
                    type="button"
                    onClick={() => changePerson({ pose: createStandingPose() })}
                    className="flex h-9 items-center justify-center gap-1 rounded-md border bg-background text-xs hover:bg-muted"
                  >
                    <RotateCcwIcon className="size-3.5" />
                    {t`立ちに戻す`}
                  </button>
                </div>
              </Field>
              <button
                type="button"
                onClick={props.onTogglePoseTool}
                className={configChipClass({
                  isSelected: props.isPoseTool,
                  className:
                    "flex h-10 w-full items-center justify-center gap-1.5 text-sm",
                })}
              >
                <Hand className="size-4" />
                {props.isPoseTool
                  ? t`関節を曲げる（オン）: 3D の画面で手足をドラッグ`
                  : t`関節を曲げる`}
              </button>
            </>
          )}
          <Field label={t`関節`}>
            <div className="grid grid-cols-3 gap-1">
              {poseJoints.map((joint) => (
                <button
                  key={joint}
                  type="button"
                  onClick={() => props.onSelectJoint(joint)}
                  className={configChipClass({
                    isSelected: props.selectedJoint === joint,
                    className: "h-8 px-1 text-[11px]",
                  })}
                >
                  {t(poseJointLabels[joint])}
                </button>
              ))}
            </div>
          </Field>
          {props.selectedJoint !== null && (
            <div className="space-y-2 rounded-lg bg-muted/50 p-2">
              <NumberSlider
                label={t`前後`}
                value={layer.pose[props.selectedJoint].pitch}
                min={-180}
                max={180}
                step={1}
                unit="°"
                onChange={(value) =>
                  props.selectedJoint &&
                  setJointRotation(props.selectedJoint, "pitch", value)
                }
              />
              <NumberSlider
                label={t`左右`}
                value={layer.pose[props.selectedJoint].roll}
                min={-180}
                max={180}
                step={1}
                unit="°"
                onChange={(value) =>
                  props.selectedJoint &&
                  setJointRotation(props.selectedJoint, "roll", value)
                }
              />
              <NumberSlider
                label={t`ひねり`}
                value={layer.pose[props.selectedJoint].yaw}
                min={-180}
                max={180}
                step={1}
                unit="°"
                onChange={(value) =>
                  props.selectedJoint &&
                  setJointRotation(props.selectedJoint, "yaw", value)
                }
              />
            </div>
          )}
        </div>
      )}

      {(layer.kind === "person" || layer.kind === "object") && (
        <div className="space-y-2">
          <NumberSlider
            label={t`向き`}
            value={layer.transform.rotation.y}
            min={-180}
            max={180}
            step={1}
            unit="°"
            onChange={(value) =>
              props.onChange(
                (current) =>
                  current.kind === "person" || current.kind === "object"
                    ? {
                        ...current,
                        transform: {
                          ...current.transform,
                          rotation: { ...current.transform.rotation, y: value },
                        },
                      }
                    : current,
                `rotation:${layer.id}`,
              )
            }
          />
          {layer.kind === "object" && (
            <NumberSlider
              label={t`大きさ`}
              value={layer.transform.scale.y}
              min={0.2}
              max={4}
              step={0.05}
              unit="×"
              onChange={(value) =>
                props.onChange(
                  (current) =>
                    current.kind === "object"
                      ? {
                          ...current,
                          transform: {
                            ...current.transform,
                            scale: { x: value, y: value, z: value },
                          },
                        }
                      : current,
                  `scale:${layer.id}`,
                )
              }
            />
          )}
          <NumberSlider
            label={t`高さ（床から）`}
            value={layer.transform.position.y}
            min={0}
            max={3}
            step={0.01}
            unit="m"
            onChange={(value) =>
              props.onChange(
                (current) =>
                  current.kind === "person" || current.kind === "object"
                    ? {
                        ...current,
                        transform: {
                          ...current.transform,
                          position: { ...current.transform.position, y: value },
                        },
                      }
                    : current,
                `height-y:${layer.id}`,
              )
            }
          />
          {layer.kind === "object" && layer.board !== undefined && (
            <StudioBoardControls layer={layer} onChange={props.onChange} />
          )}
          {layer.kind === "object" &&
            findStudioLibraryEntry(layer.objectId)?.credit && (
              <p className="text-[11px] text-muted-foreground">
                {t`出典`}: {findStudioLibraryEntry(layer.objectId)?.credit}
                {" "}(CC BY 3.0)
              </p>
            )}
          {layer.kind === "object" &&
            findStudioObject(layer.objectId) === null &&
            !isStudioLibraryId(layer.objectId) && (
              <p className="text-destructive text-xs">{t`この素材は見つかりませんでした`}</p>
            )}
        </div>
      )}

      {layer.kind === "drawing" && (
        <div className="space-y-3">
          <label className="flex items-center justify-between gap-2 text-sm">
            <span>{t`ラフ（線画）として使う`}</span>
            <Switch
              checked={layer.isRough}
              onCheckedChange={(checked) => changeDrawing({ isRough: checked })}
            />
          </label>
          <p className="text-[11px] text-muted-foreground">
            {t`描画は生成する画像の枠に重ねて描きます。プランにより、写真・線を元にした生成（ライト以上）か、線の形だけの反映になります`}
          </p>
          {props.drawStrength && props.onChangeDrawStrength && (
            <Field
              label={t`描画の影響の強さ`}
              hint={
                props.isDrawImg2img
                  ? undefined
                  : t`ライト以上の「写真・線を元にした生成」で使います`
              }
            >
              <div className="grid grid-cols-3 gap-1">
                {studioDrawStrengths.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => props.onChangeDrawStrength?.(value)}
                    className={cn(
                      "h-8 rounded-md border text-xs",
                      props.drawStrength === value
                        ? "border-violet-500 bg-violet-500/10 font-bold"
                        : "bg-background hover:bg-muted",
                    )}
                  >
                    {value === "weak" && t`弱い`}
                    {value === "normal" && t`普通`}
                    {value === "strong" && t`強い`}
                  </button>
                ))}
              </div>
            </Field>
          )}
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              disabled={layer.camera === null}
              onClick={() =>
                layer.camera && props.onRestoreCamera(layer.camera)
              }
              className="flex h-9 items-center justify-center gap-1 rounded-md border bg-background text-xs hover:bg-muted disabled:opacity-40"
            >
              <Camera className="size-3.5" />
              {t`描いたときのカメラ`}
            </button>
            <button
              type="button"
              disabled={layer.strokes.length === 0}
              onClick={() => changeDrawing({ strokes: [] })}
              className="flex h-9 items-center justify-center gap-1 rounded-md border bg-background text-xs hover:bg-muted disabled:opacity-40"
            >
              <Trash2Icon className="size-3.5" />
              {t`全部消す`}
            </button>
          </div>
        </div>
      )}

      {layer.kind === "background" && (
        <div className="space-y-3">
          <Field label={t`背景の画像`}>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-9 flex-1 items-center justify-center gap-1 rounded-md border bg-background text-xs hover:bg-muted"
              >
                <ImagePlusIcon className="size-3.5" />
                {layer.imageDataUrl ? t`画像を変える` : t`画像を選ぶ`}
              </button>
              {layer.imageDataUrl && (
                <button
                  type="button"
                  onClick={() => changeBackground({ imageDataUrl: null })}
                  className="flex h-9 items-center justify-center gap-1 rounded-md border bg-background px-3 text-xs hover:bg-muted"
                >
                  <Trash2Icon className="size-3.5" />
                  {t`外す`}
                </button>
              )}
            </div>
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
          </Field>
          <Field
            label={t`写真に合成`}
            hint={
              layer.photoComposite
                ? t`生成すると、写真の上の 3D の人物の部分だけがイラストになります（写真はそのまま。ライト以上）。人物の骨格と奥行きだけを使い、写真の奥行きは使いません`
                : t`オンにすると、背景の画像を実写の写真として残し、人物の部分だけをイラストで描きます`
            }
          >
            <div className="flex items-center gap-2">
              <Switch
                checked={layer.photoComposite === true}
                disabled={!layer.imageDataUrl}
                onCheckedChange={(checked) =>
                  changeBackground({ photoComposite: checked })
                }
                aria-label={t`写真に合成`}
              />
              <PhotoMaterialPicker
                onPick={(imageDataUrl) =>
                  changeBackground({ imageDataUrl, photoComposite: true })
                }
              >
                <button
                  type="button"
                  className="flex h-9 flex-1 items-center justify-center gap-1 rounded-md border bg-background text-xs hover:bg-muted"
                >
                  <Camera className="size-3.5" />
                  {t`素材の写真から選ぶ`}
                </button>
              </PhotoMaterialPicker>
            </div>
          </Field>
          <Field
            label={t`背景の色`}
            hint={t`背景の画像は 3D の画面の後ろに出します（写真に合成がオフのときは、場所はプロンプトで伝えます）`}
          >
            <input
              type="color"
              value={layer.color}
              onChange={(event) =>
                changeBackground(
                  { color: event.target.value },
                  `color:${layer.id}`,
                )
              }
              className="h-9 w-full cursor-pointer rounded-md border bg-background"
              aria-label={t`背景の色`}
            />
          </Field>
        </div>
      )}
    </section>
  )
}
