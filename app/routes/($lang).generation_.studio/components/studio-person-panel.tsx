import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import {
  ChevronDownIcon,
  FlipHorizontal2Icon,
  Hand,
  ImageIcon,
} from "lucide-react"
import { useState } from "react"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible"
import { Input } from "~/components/ui/input"
import { Slider } from "~/components/ui/slider"
import { Textarea } from "~/components/ui/textarea"
import { cn } from "~/lib/utils"
import { configChipClass } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import { Scene3dCharacterPanel } from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-character-panel"
import {
  type JointRotation,
  mirrorPose,
  type PoseJoint,
  poseJointLabels,
  poseJoints,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  StudioBodyPanel,
  StudioHandsPanel,
} from "~/routes/($lang).generation_.studio/components/studio-doll-panel"
import { StudioPoseThumb } from "~/routes/($lang).generation_.studio/components/studio-pose-thumb"
import { studioCharacterModels } from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import {
  hasWordChip,
  type StudioWordChip,
  studioExpressionChips,
  studioLookChips,
  toggleWordChip,
} from "~/routes/($lang).generation_.studio/utils/studio-character-words"
import {
  createStandardBody,
  studioDollHeights,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import {
  applyHandPreset,
  normalizeHands,
  type StudioHandPresetId,
  type StudioHands,
  studioToePresets,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"
import {
  type StudioPosePreset,
  studioPosePresets,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-presets"
import {
  isDollCharacter,
  type StudioLayer,
  type StudioPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

type Props = {
  layer: StudioPersonLayer
  onChange: (
    update: (layer: StudioLayer) => StudioLayer,
    mergeKey?: string,
  ) => void
  isPoseTool: boolean
  onTogglePoseTool: () => void
  selectedJoint: PoseJoint | null
  onSelectJoint: (joint: PoseJoint) => void
}

type Side = "both" | "left" | "right"

const quickHandPresets: StudioHandPresetId[] = [
  "relax",
  "open",
  "fist",
  "peace",
  "point",
  "ok",
  "heart",
]

function Section(props: {
  title: string
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-sm">{props.title}</h3>
        {props.action}
      </div>
      {props.children}
    </section>
  )
}

function More(props: { title: string; children: React.ReactNode }) {
  return (
    <Collapsible className="rounded-lg border">
      <CollapsibleTrigger className="group flex w-full items-center justify-between px-3 py-2 text-muted-foreground text-xs">
        {props.title}
        <ChevronDownIcon className="size-4 transition-transform group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-3 border-t p-3">
        {props.children}
      </CollapsibleContent>
    </Collapsible>
  )
}

/**
 * 人物のプロパティ（上から: ポーズのプリセット → 手・足 → キャラ・表情（ワード） → 体型・身長）
 */
export function StudioPersonPanel(props: Props) {
  const { t } = useLingui()
  const layer = props.layer
  const [side, setSide] = useState<Side>("both")
  const hands = normalizeHands(layer.hands)
  const isDoll = isDollCharacter(layer.characterId)

  const changePerson = (patch: Partial<StudioPersonLayer>, mergeKey?: string) =>
    props.onChange(
      (current) =>
        current.kind === "person" ? { ...current, ...patch } : current,
      mergeKey,
    )

  const applyPose = (preset: StudioPosePreset) => {
    props.onChange((current) => {
      if (current.kind !== "person") return current
      let nextHands = normalizeHands(current.hands)
      if (preset.hands?.left)
        nextHands = {
          ...nextHands,
          left: applyHandPreset(nextHands.left, preset.hands.left),
        }
      if (preset.hands?.right)
        nextHands = {
          ...nextHands,
          right: applyHandPreset(nextHands.right, preset.hands.right),
        }
      const y = current.transform.position.y
      return {
        ...current,
        pose: structuredClone(preset.pose),
        hands: nextHands,
        transform: {
          ...current.transform,
          // ジャンプは浮かせる。ほかのポーズは床に戻す（家具の上に乗せた人はそのまま）
          position: {
            ...current.transform.position,
            y: y <= 0.4 ? (preset.liftY ?? 0) : y,
          },
        },
      }
    })
  }

  const applyHand = (id: StudioHandPresetId) => {
    const patch: Partial<StudioHands> = {}
    if (side !== "right") patch.left = applyHandPreset(hands.left, id)
    if (side !== "left") patch.right = applyHandPreset(hands.right, id)
    changePerson({ hands: { ...hands, ...patch } })
  }

  const applyToe = (preset: (typeof studioToePresets)[number]) => {
    const toes = {
      curl: [...preset.toes.curl] as StudioHands["leftToes"]["curl"],
      spread: preset.toes.spread,
      ball: preset.toes.ball ?? 0,
    }
    const ankle = preset.ankle ?? { pitch: 0, yaw: 0, roll: 0 }
    const patch: Partial<StudioHands> = {}
    if (side !== "right") {
      patch.leftToes = toes
      patch.leftAnkle = ankle
    }
    if (side !== "left") {
      patch.rightToes = { ...toes, curl: [...toes.curl] }
      patch.rightAnkle = ankle
    }
    changePerson({ hands: { ...hands, ...patch } })
  }

  const toggleChip = (chip: StudioWordChip, group: StudioWordChip[]) =>
    changePerson({ prompt: toggleWordChip(layer.prompt, chip, group) })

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

  const sideLabels: Record<Side, string> = {
    both: t`両方`,
    left: t`左`,
    right: t`右`,
  }

  const slider = (props2: {
    label: string
    value: number
    min: number
    max: number
    step: number
    unit: string
    onChange: (value: number) => void
  }) => (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span>{props2.label}</span>
        <span className="text-muted-foreground tabular-nums">
          {Math.round(props2.value * 100) / 100}
          {props2.unit}
        </span>
      </div>
      <Slider
        aria-label={props2.label}
        min={props2.min}
        max={props2.max}
        step={props2.step}
        value={[props2.value]}
        onValueChange={(value) => props2.onChange(value[0])}
      />
    </div>
  )

  return (
    <div className="flex flex-col gap-5">
      <Input
        value={layer.name}
        maxLength={40}
        aria-label={t`名前`}
        onChange={(event) =>
          props.onChange(
            (current) => ({ ...current, name: event.target.value }),
            `name:${layer.id}`,
          )
        }
        className="h-8 text-sm"
      />

      <Section
        title={t`ポーズ`}
        action={
          <button
            type="button"
            onClick={() => changePerson({ pose: mirrorPose(layer.pose) })}
            className="flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] hover:bg-muted"
          >
            <FlipHorizontal2Icon className="size-3.5" />
            {t`左右反転`}
          </button>
        }
      >
        <div className="grid grid-cols-4 gap-1.5" data-testid="studio-pose-presets">
          {studioPosePresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPose(preset)}
              className="group flex flex-col items-center gap-0.5 rounded-lg border bg-background p-1 text-[10px] leading-tight transition-colors hover:border-fuchsia-400 hover:bg-muted active:scale-[0.97]"
            >
              <StudioPoseThumb
                pose={preset.pose}
                className="aspect-square w-full text-fuchsia-500/80 group-hover:text-fuchsia-500"
              />
              <span className="w-full truncate text-center">
                {t(preset.label)}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={props.onTogglePoseTool}
          className={configChipClass({
            isSelected: props.isPoseTool,
            className:
              "flex h-9 w-full items-center justify-center gap-1.5 text-xs",
          })}
        >
          <Hand className="size-4" />
          {props.isPoseTool
            ? t`関節を曲げています（3D の白い点をドラッグ）`
            : t`関節を自分で曲げる`}
        </button>
      </Section>

      <Section
        title={t`手・足`}
        action={
          <div className="flex rounded-md border p-0.5">
            {(["both", "left", "right"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setSide(item)}
                className={cn(
                  "h-6 rounded px-2 text-[11px]",
                  side === item
                    ? "bg-fuchsia-500 text-white"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                {sideLabels[item]}
              </button>
            ))}
          </div>
        }
      >
        <div className="grid grid-cols-4 gap-1">
          {quickHandPresets.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => applyHand(id)}
              className="h-8 rounded-md border bg-background px-0.5 text-[11px] hover:bg-muted"
            >
              {t(handLabels[id])}
            </button>
          ))}
        </div>
        {isDoll && (
          <div className="grid grid-cols-3 gap-1">
            {studioToePresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyToe(preset)}
                className="h-8 rounded-md border bg-background px-0.5 text-[11px] hover:bg-muted"
              >
                {t`足`}: {t(preset.label)}
              </button>
            ))}
          </div>
        )}
      </Section>

      <Section title={t`キャラ・表情（言葉で指定）`}>
        <p className="text-[11px] text-muted-foreground">
          {t`人形には顔・髪がありません。見た目と表情を言葉で入れると、この人の範囲だけに効きます（3D の吹き出しからも入れられます）`}
        </p>
        <Textarea
          value={layer.prompt}
          rows={2}
          maxLength={400}
          placeholder={t`例: 銀髪ロング、笑顔、ウィンク`}
          onChange={(event) =>
            changePerson({ prompt: event.target.value }, `prompt:${layer.id}`)
          }
          className="min-h-14 text-sm"
        />
        <div className="text-muted-foreground text-xs">{t`おすすめの表情`}</div>
        <div className="grid grid-cols-5 gap-1">
          {studioExpressionChips.map((chip) => {
            const isOn = hasWordChip(layer.prompt, chip)
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => toggleChip(chip, studioExpressionChips)}
                aria-pressed={isOn}
                className={configChipClass({
                  isSelected: isOn,
                  className: "flex h-14 flex-col gap-0.5 px-0.5 text-[10px]",
                })}
              >
                <span className="text-xl leading-none" aria-hidden="true">
                  {chip.icon}
                </span>
                {t(chip.label)}
              </button>
            )
          })}
        </div>
        <div className="text-muted-foreground text-xs">{t`見た目`}</div>
        <div className="flex flex-wrap gap-1">
          {studioLookChips.map((chip) => {
            const isOn = hasWordChip(layer.prompt, chip)
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => toggleChip(chip, studioLookChips)}
                aria-pressed={isOn}
                className={configChipClass({
                  isSelected: isOn,
                  className: "h-7 px-2 text-[11px]",
                })}
              >
                {t(chip.label)}
              </button>
            )
          })}
        </div>
        <More title={t`画像から指定（生成履歴・画像ファイルからキャラのタグを取る）`}>
          <div className="flex items-center gap-1 text-muted-foreground text-xs">
            <ImageIcon className="size-3.5" />
            {t`取ったタグも、この人の範囲に入ります`}
          </div>
          <Scene3dCharacterPanel
            character={layer.character ?? null}
            color="#d946ef"
            onChange={(character) => changePerson({ character })}
          />
        </More>
      </Section>

      <Section title={t`体型・身長`}>
        {slider({
          label: t`身長`,
          value: layer.height,
          min: 0.8,
          max: 2.0,
          step: 0.01,
          unit: "m",
          onChange: (value) =>
            changePerson({ height: value }, `height:${layer.id}`),
        })}
        <More title={t`詳しく（体型・指・関節・人物のモデル）`}>
          {isDoll && <StudioBodyPanel layer={layer} onChange={changePerson} />}
          <StudioHandsPanel layer={layer} onChange={changePerson} />
          <div className="space-y-1.5">
            <div className="font-medium text-muted-foreground text-xs">{t`関節`}</div>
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
            {props.selectedJoint !== null && (
              <div className="space-y-2 rounded-lg bg-muted/50 p-2">
                {(
                  [
                    ["pitch", t`前後`],
                    ["roll", t`左右`],
                    ["yaw", t`ひねり`],
                  ] as const
                ).map(([axis, label]) =>
                  slider({
                    label,
                    value: layer.pose[props.selectedJoint as PoseJoint][axis],
                    min: -180,
                    max: 180,
                    step: 1,
                    unit: "°",
                    onChange: (value) =>
                      props.selectedJoint &&
                      setJointRotation(props.selectedJoint, axis, value),
                  }),
                )}
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <div className="font-medium text-muted-foreground text-xs">{t`人物のモデル`}</div>
            <div className="grid grid-cols-2 gap-1">
              {studioCharacterModels.map((model) => (
                <button
                  key={model.id}
                  type="button"
                  onClick={() =>
                    changePerson({
                      characterId: model.id,
                      gender: model.gender,
                      ...(isDollCharacter(model.id)
                        ? {
                            height: studioDollHeights[model.id],
                            ...(layer.body === undefined
                              ? { body: createStandardBody() }
                              : {}),
                          }
                        : {}),
                    })
                  }
                  className={configChipClass({
                    isSelected: layer.characterId === model.id,
                    className: "h-8 px-1 text-[11px]",
                  })}
                >
                  {t(model.label)}
                </button>
              ))}
            </div>
          </div>
        </More>
      </Section>
    </div>
  )
}

const handLabels: Record<StudioHandPresetId, MessageDescriptor> = {
  relax: msg`自然`,
  open: msg`開く`,
  fist: msg`握る`,
  closed: msg`軽く握る`,
  peace: msg`ピース`,
  point: msg`指差し`,
  ok: msg`OK`,
  heart: msg`ハート`,
}
