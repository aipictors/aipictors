import type { MessageDescriptor } from "@lingui/core"
import { useLingui } from "@lingui/react/macro"
import {
  ChevronDownIcon,
  PlusIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react"
import { Slider } from "~/components/ui/slider"
import { Switch } from "~/components/ui/switch"
import { cn } from "~/lib/utils"
import { configChipClass } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import {
  createDefaultHair,
  createHairTuft,
  maxHairTufts,
  normalizeBody,
  normalizeGuides,
  normalizeHair,
  type StudioHair,
  type StudioHairTuft,
  studioBodyKeys,
  studioBodyPresets,
  studioBodyRanges,
  studioDollHiddenBodyKeys,
  studioHairStyles,
  tuftControlCount,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import {
  createExpression,
  normalizeExpression,
  type StudioEyeId,
  studioExpressionPresets,
  studioEyeOptions,
  studioMouthOptions,
} from "~/routes/($lang).generation_.studio/utils/studio-expression"
import {
  applyHandPreset,
  createDefaultHands,
  normalizeHands,
  type StudioHandPose,
  type StudioHands,
  type StudioToePose,
  type StudioWristRotation,
  studioFingerLabels,
  studioFingerNames,
  studioHandPresets,
  studioToePresets,
  studioWristRanges,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"
import {
  createStudioId,
  isDollCharacter,
  type StudioPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

/**
 * デッサン人形の体型・髪、人物の手の欄（人物レイヤーの詳細の中。まとめて開閉できる）
 */

type ChangePerson = (
  patch: Partial<StudioPersonLayer>,
  mergeKey?: string,
) => void

function Section(props: {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  return (
    <details className="group rounded-md border" open={props.defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center justify-between px-2 py-2 font-medium text-xs">
        {props.title}
        <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-3 border-t p-2">{props.children}</div>
    </details>
  )
}

function ValueSlider(props: {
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

export function StudioBodyPanel(props: {
  layer: StudioPersonLayer
  onChange: ChangePerson
}) {
  const { t } = useLingui()
  const body = normalizeBody(props.layer.body)
  const characterId = props.layer.characterId
  const hiddenKeys = isDollCharacter(characterId)
    ? (studioDollHiddenBodyKeys[characterId] ?? [])
    : []
  // 頭身を変えた人形は形がもう頭身に合わせてあるので、頭の大きさを変えるプリセットは出さない
  const isDeformed = characterId === "doll-semi" || characterId === "doll-chibi"
  return (
    <Section title={t`体型`}>
      <div className={isDeformed ? "hidden" : "grid grid-cols-4 gap-1"}>
        {studioBodyPresets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() =>
              props.onChange({
                body: { ...preset.body },
                height: preset.height,
                ...(preset.gender !== null ? { gender: preset.gender } : {}),
              })
            }
            className="h-8 rounded-md border bg-background px-1 text-[11px] hover:bg-muted"
          >
            {t(preset.label)}
          </button>
        ))}
      </div>
      <ValueSlider
        label={t`身長`}
        value={props.layer.height}
        min={characterId === "doll-chibi" ? 0.5 : 1.0}
        max={characterId === "doll-chibi" ? 1.4 : 2.0}
        step={0.01}
        unit="m"
        onChange={(value) =>
          props.onChange({ height: value }, `height:${props.layer.id}`)
        }
      />
      {studioBodyKeys
        .filter((key) => !hiddenKeys.includes(key))
        .map((key) => {
          const range = studioBodyRanges[key]
          return (
            <ValueSlider
              key={key}
              label={t(range.label)}
              value={body[key]}
              min={range.min}
              max={range.max}
              step={0.01}
              onChange={(value) =>
                props.onChange(
                  { body: { ...body, [key]: value } },
                  `body:${props.layer.id}:${key}`,
                )
              }
            />
          )
        })}
    </Section>
  )
}

export function StudioHairPanel(props: {
  layer: StudioPersonLayer
  onChange: ChangePerson
  selectedTuftId: string | null
  onSelectTuft: (id: string | null) => void
}) {
  const { t } = useLingui()
  const hair = normalizeHair(props.layer.hair ?? createDefaultHair())
  const id = props.layer.id
  const changeHair = (patch: Partial<StudioHair>, mergeKey?: string) =>
    props.onChange({ hair: { ...hair, ...patch } }, mergeKey)
  const selected =
    hair.tufts.find((tuft) => tuft.id === props.selectedTuftId) ?? null
  const changeTuft = (patch: Partial<StudioHairTuft>, key?: string) => {
    if (selected === null) return
    changeHair(
      {
        tufts: hair.tufts.map((tuft) =>
          tuft.id === selected.id ? { ...tuft, ...patch } : tuft,
        ),
      },
      key === undefined ? undefined : `tuft:${id}:${selected.id}:${key}`,
    )
  }
  const addTuft = () => {
    if (hair.tufts.length >= maxHairTufts) return
    const tuft = {
      ...createHairTuft(createStudioId("tuft")),
      // 足すたびに左右へずらす
      azimuth: hair.tufts.length % 2 === 0 ? 35 : -35,
    }
    changeHair({ tufts: [...hair.tufts, tuft] })
    props.onSelectTuft(tuft.id)
  }
  return (
    <Section title={t`髪`}>
      <div className="grid grid-cols-4 gap-1">
        {studioHairStyles.map((style) => (
          <button
            key={style.id}
            type="button"
            onClick={() => changeHair({ style: style.id })}
            className={configChipClass({
              isSelected: hair.style === style.id,
              className: "h-8 px-1 text-[11px]",
            })}
          >
            {t(style.label)}
          </button>
        ))}
      </div>
      <ValueSlider
        label={t`髪の長さ`}
        value={hair.length}
        min={0.3}
        max={2.5}
        step={0.05}
        onChange={(value) => changeHair({ length: value }, `hair:${id}:length`)}
      />
      <ValueSlider
        label={t`ボリューム`}
        value={hair.volume}
        min={0.6}
        max={1.6}
        step={0.05}
        onChange={(value) => changeHair({ volume: value }, `hair:${id}:volume`)}
      />
      <div className="flex items-center justify-between text-xs">
        {t`前髪`}
        <Switch
          aria-label={t`前髪`}
          checked={hair.hasBangs}
          onCheckedChange={(checked) => changeHair({ hasBangs: checked })}
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-medium text-muted-foreground text-xs">{t`髪の房`}</span>
          <button
            type="button"
            disabled={hair.tufts.length >= maxHairTufts}
            onClick={addTuft}
            className="flex h-7 items-center gap-1 rounded-md border bg-background px-2 text-xs hover:bg-muted disabled:opacity-50"
          >
            <PlusIcon className="size-3.5" />
            {t`房を足す`}
          </button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          {t`房を選ぶと、3D の画面に青い点が出ます。点をドラッグすると髪をなびかせる・手で持つ・顔にかけるなどの形にできます`}
        </p>
        {hair.tufts.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {hair.tufts.map((tuft, index) => (
              <button
                key={tuft.id}
                type="button"
                onClick={() =>
                  props.onSelectTuft(selected?.id === tuft.id ? null : tuft.id)
                }
                className={configChipClass({
                  isSelected: selected?.id === tuft.id,
                  className: "h-8 min-w-10 px-2 text-xs",
                })}
              >
                {t`房`} {index + 1}
              </button>
            ))}
          </div>
        )}
        {selected !== null && (
          <div className={cn("space-y-3 rounded-md bg-muted/40 p-2")}>
            <ValueSlider
              label={t`根元の向き（左右）`}
              value={selected.azimuth}
              min={-180}
              max={180}
              step={1}
              unit="°"
              onChange={(value) => changeTuft({ azimuth: value }, "azimuth")}
            />
            <ValueSlider
              label={t`根元の高さ`}
              value={selected.elevation}
              min={-60}
              max={90}
              step={1}
              unit="°"
              onChange={(value) =>
                changeTuft({ elevation: value }, "elevation")
              }
            />
            <ValueSlider
              label={t`房の長さ`}
              value={selected.length}
              min={0.3}
              max={8}
              step={0.05}
              onChange={(value) => changeTuft({ length: value }, "length")}
            />
            <ValueSlider
              label={t`房の太さ`}
              value={selected.width}
              min={0.05}
              max={1.2}
              step={0.01}
              onChange={(value) => changeTuft({ width: value }, "width")}
            />
            <ValueSlider
              label={t`前後の曲げ`}
              value={selected.bend}
              min={-180}
              max={180}
              step={1}
              unit="°"
              onChange={(value) => changeTuft({ bend: value }, "bend")}
            />
            <ValueSlider
              label={t`左右の曲げ`}
              value={selected.sway}
              min={-180}
              max={180}
              step={1}
              unit="°"
              onChange={(value) => changeTuft({ sway: value }, "sway")}
            />
            <ValueSlider
              label={t`ねじり`}
              value={selected.twist}
              min={-720}
              max={720}
              step={5}
              unit="°"
              onChange={(value) => changeTuft({ twist: value }, "twist")}
            />
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() =>
                  changeTuft({
                    offsets: Array.from({ length: tuftControlCount }, () => [
                      0, 0, 0,
                    ]),
                  })
                }
                className="flex h-8 items-center justify-center gap-1 rounded-md border bg-background text-xs hover:bg-muted"
              >
                <RotateCcwIcon className="size-3.5" />
                {t`ドラッグを戻す`}
              </button>
              <button
                type="button"
                onClick={() => {
                  changeHair({
                    tufts: hair.tufts.filter((tuft) => tuft.id !== selected.id),
                  })
                  props.onSelectTuft(null)
                }}
                className="flex h-8 items-center justify-center gap-1 rounded-md border bg-background text-destructive text-xs hover:bg-muted"
              >
                <Trash2Icon className="size-3.5" />
                {t`房を消す`}
              </button>
            </div>
          </div>
        )}
      </div>
    </Section>
  )
}

/**
 * 手（指の形・指ごとの曲げ・開き・手首）と足首。デッサン人形と VRM のどちらにも効く
 */
export function StudioHandsPanel(props: {
  layer: StudioPersonLayer
  onChange: ChangePerson
}) {
  const { t } = useLingui()
  const hands = normalizeHands(props.layer.hands)
  const id = props.layer.id
  const change = (patch: Partial<StudioHands>, mergeKey?: string) =>
    props.onChange({ hands: { ...hands, ...patch } }, mergeKey)
  const wristLabels: Record<keyof StudioWristRotation, string> = {
    pitch: t`曲げ`,
    yaw: t`横`,
    roll: t`ひねり`,
  }
  const handSection = (side: "left" | "right") => {
    const hand = side === "left" ? hands.left : hands.right
    const setHand = (next: StudioHandPose, mergeKey?: string) =>
      change(side === "left" ? { left: next } : { right: next }, mergeKey)
    return (
      <div className="space-y-2">
        <div className="text-xs font-medium">
          {side === "left" ? t`左手` : t`右手`}
        </div>
        <div className="grid grid-cols-4 gap-1">
          {studioHandPresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setHand(applyHandPreset(hand, preset.id))}
              className={cn(
                "h-8 rounded-md border bg-background px-0.5 text-[10px] hover:bg-muted",
                hand.preset === preset.id && "border-primary bg-primary/10",
              )}
            >
              {t(preset.label)}
            </button>
          ))}
        </div>
        {studioFingerNames.map((finger) => (
          <ValueSlider
            key={finger}
            label={t(studioFingerLabels[finger])}
            value={hand.curl[finger]}
            min={0}
            max={1}
            step={0.01}
            onChange={(value) =>
              setHand(
                {
                  ...hand,
                  preset: "custom",
                  curl: { ...hand.curl, [finger]: value },
                },
                `hand:${id}:${side}:${finger}`,
              )
            }
          />
        ))}
        <ValueSlider
          label={t`指の開き`}
          value={hand.spread}
          min={0}
          max={1}
          step={0.01}
          onChange={(value) =>
            setHand(
              { ...hand, preset: "custom", spread: value },
              `hand:${id}:${side}:spread`,
            )
          }
        />
        <ValueSlider
          label={t`親指を向き合わせる`}
          value={hand.thumbOpposition}
          min={0}
          max={1}
          step={0.01}
          onChange={(value) =>
            setHand(
              { ...hand, preset: "custom", thumbOpposition: value },
              `hand:${id}:${side}:thumbOpposition`,
            )
          }
        />
        {(Object.keys(studioWristRanges) as (keyof StudioWristRotation)[]).map(
          (key) => (
            <ValueSlider
              key={key}
              label={`${t`手首`}: ${wristLabels[key]}`}
              value={hand.wrist[key]}
              min={studioWristRanges[key].min}
              max={studioWristRanges[key].max}
              step={1}
              unit="°"
              onChange={(value) =>
                setHand(
                  { ...hand, wrist: { ...hand.wrist, [key]: value } },
                  `hand:${id}:${side}:wrist:${key}`,
                )
              }
            />
          ),
        )}
      </div>
    )
  }
  const ankleSection = (side: "left" | "right") => {
    const ankle = side === "left" ? hands.leftAnkle : hands.rightAnkle
    return (
      <div className="space-y-2">
        <div className="text-xs font-medium">
          {side === "left" ? t`左の足首` : t`右の足首`}
        </div>
        {(Object.keys(studioWristRanges) as (keyof StudioWristRotation)[]).map(
          (key) => (
            <ValueSlider
              key={key}
              label={wristLabels[key]}
              value={ankle[key]}
              min={studioWristRanges[key].min}
              max={studioWristRanges[key].max}
              step={1}
              unit="°"
              onChange={(value) => {
                const next = { ...ankle, [key]: value }
                change(
                  side === "left" ? { leftAnkle: next } : { rightAnkle: next },
                  `ankle:${id}:${side}:${key}`,
                )
              }}
            />
          ),
        )}
      </div>
    )
  }
  const toeLabels = [t`親指`, t`第2指`, t`第3指`, t`第4指`, t`小指`]
  const toeSection = (side: "left" | "right") => {
    const toes = side === "left" ? hands.leftToes : hands.rightToes
    const setToes = (next: StudioToePose, mergeKey?: string) =>
      change(
        side === "left" ? { leftToes: next } : { rightToes: next },
        mergeKey,
      )
    return (
      <div className="space-y-2">
        <div className="text-xs font-medium">
          {side === "left" ? t`左の足指` : t`右の足指`}
        </div>
        <div className="grid grid-cols-4 gap-1">
          {studioToePresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                const next = {
                  curl: [...preset.toes.curl] as StudioToePose["curl"],
                  spread: preset.toes.spread,
                  ball: preset.toes.ball ?? 0,
                }
                // つま先を伸ばすは足首も下げる。ほかは足首を戻す
                const ankle = preset.ankle ?? {
                  pitch: 0,
                  yaw: 0,
                  roll: 0,
                }
                change(
                  side === "left"
                    ? { leftToes: next, leftAnkle: ankle }
                    : { rightToes: next, rightAnkle: ankle },
                )
              }}
              className="h-8 rounded-md border bg-background px-0.5 text-[10px] hover:bg-muted"
            >
              {t(preset.label)}
            </button>
          ))}
        </div>
        {toes.curl.map((value, i) => (
          <ValueSlider
            key={toeLabels[i]}
            label={`${toeLabels[i]}（${t`反らす`} − ${t`曲げる`}）`}
            value={value}
            min={-1}
            max={1}
            step={0.01}
            onChange={(next) => {
              const curl = [...toes.curl] as StudioToePose["curl"]
              curl[i] = next
              setToes({ ...toes, curl }, `toes:${id}:${side}:${i}`)
            }}
          />
        ))}
        <ValueSlider
          label={`${t`足指の開き`}（${t`閉じる`} − ${t`開く`}）`}
          value={toes.spread}
          min={-1}
          max={1}
          step={0.01}
          onChange={(next) =>
            setToes({ ...toes, spread: next }, `toes:${id}:${side}:spread`)
          }
        />
        <ValueSlider
          label={`${t`つま先全体`}（${t`反らす`} − ${t`曲げる`}）`}
          value={toes.ball ?? 0}
          min={-1}
          max={1}
          step={0.01}
          onChange={(next) =>
            setToes({ ...toes, ball: next }, `toes:${id}:${side}:ball`)
          }
        />
      </div>
    )
  }
  return (
    <Section title={t`手・足`}>
      <div className="grid grid-cols-4 gap-1">
        {studioHandPresets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() =>
              change({
                left: applyHandPreset(hands.left, preset.id),
                right: applyHandPreset(hands.right, preset.id),
              })
            }
            className="h-8 rounded-md border bg-background px-0.5 text-[10px] hover:bg-muted"
          >
            {t`両手`}
            <br />
            {t(preset.label)}
          </button>
        ))}
      </div>
      {handSection("right")}
      {handSection("left")}
      {ankleSection("right")}
      {ankleSection("left")}
      {isDollCharacter(props.layer.characterId) && (
        <>
          {toeSection("right")}
          {toeSection("left")}
        </>
      )}
      <button
        type="button"
        onClick={() => props.onChange({ hands: createDefaultHands() })}
        className="flex h-8 w-full items-center justify-center gap-1 rounded-md border bg-background text-xs hover:bg-muted"
      >
        <RotateCcwIcon className="size-3.5" />
        {t`手・足を戻す`}
      </button>
    </Section>
  )
}

/**
 * デッサン人形の表情（目・眉は左右別・視線・口・舌）
 */
export function StudioExpressionPanel(props: {
  layer: StudioPersonLayer
  onChange: ChangePerson
}) {
  const { t } = useLingui()
  const expression = normalizeExpression(props.layer.expression)
  const id = props.layer.id
  const change = (patch: Partial<typeof expression>, mergeKey?: string) =>
    props.onChange({ expression: { ...expression, ...patch } }, mergeKey)
  const slider = (
    label: string,
    key:
      | "gazeX"
      | "gazeY"
      | "rightBrowHeight"
      | "rightBrowAngle"
      | "leftBrowHeight"
      | "leftBrowAngle"
      | "tongueSide",
  ) => (
    <ValueSlider
      label={label}
      value={expression[key]}
      min={-1}
      max={1}
      step={0.01}
      onChange={(value) => change({ [key]: value }, `${key}:${id}`)}
    />
  )
  const choice = <T extends string>(
    options: { id: T; label: MessageDescriptor }[],
    value: T,
    onSelect: (next: T) => void,
  ) => (
    <div className="grid grid-cols-4 gap-1">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          onClick={() => onSelect(option.id)}
          className={cn(
            "h-8 rounded-md border bg-background px-0.5 text-[10px] hover:bg-muted",
            value === option.id && "border-primary bg-primary/10",
          )}
        >
          {t(option.label)}
        </button>
      ))}
    </div>
  )
  return (
    <Section title={t`表情`}>
      <div className="grid grid-cols-3 gap-1">
        {studioExpressionPresets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() =>
              props.onChange({ expression: { ...preset.expression } })
            }
            className="h-8 rounded-md border bg-background px-0.5 text-[11px] hover:bg-muted"
          >
            {t(preset.label)}
          </button>
        ))}
      </div>
      <div className="text-xs font-medium">{t`右目`}</div>
      {choice(studioEyeOptions, expression.rightEye, (next: StudioEyeId) =>
        change({ rightEye: next }),
      )}
      <div className="text-xs font-medium">{t`左目`}</div>
      {choice(studioEyeOptions, expression.leftEye, (next: StudioEyeId) =>
        change({ leftEye: next }),
      )}
      {slider(t`視線（右 − 左）`, "gazeX")}
      {slider(t`視線（下 − 上）`, "gazeY")}
      {slider(t`右眉の高さ`, "rightBrowHeight")}
      {slider(t`右眉の角度（怒り − 困り）`, "rightBrowAngle")}
      {slider(t`左眉の高さ`, "leftBrowHeight")}
      {slider(t`左眉の角度（怒り − 困り）`, "leftBrowAngle")}
      <div className="text-xs font-medium">{t`口`}</div>
      {choice(studioMouthOptions, expression.mouth, (next) =>
        change({ mouth: next }),
      )}
      <ValueSlider
        label={t`舌を出す`}
        value={expression.tongue}
        min={0}
        max={1}
        step={0.01}
        onChange={(value) => change({ tongue: value }, `tongue:${id}`)}
      />
      <ValueSlider
        label={t`舌の長さ`}
        value={expression.tongueLength}
        min={0}
        max={1}
        step={0.01}
        onChange={(value) =>
          change({ tongueLength: value }, `tongueLength:${id}`)
        }
      />
      <ValueSlider
        label={t`舌の向き（下 − 上）`}
        value={expression.tongueAngle}
        min={-1}
        max={1}
        step={0.01}
        onChange={(value) =>
          change({ tongueAngle: value }, `tongueAngle:${id}`)
        }
      />
      {slider(t`舌の横の向き（右 − 左）`, "tongueSide")}
      <button
        type="button"
        onClick={() => props.onChange({ expression: createExpression() })}
        className="flex h-8 w-full items-center justify-center gap-1 rounded-md border bg-background text-xs hover:bg-muted"
      >
        <RotateCcwIcon className="size-3.5" />
        {t`表情を戻す`}
      </button>
    </Section>
  )
}

/**
 * ガイドライン（体の表面の薄い紫の線）。表示だけで、生成の画像には入らない
 */
export function StudioGuidesPanel(props: {
  layer: StudioPersonLayer
  onChange: ChangePerson
}) {
  const { t } = useLingui()
  const guides = normalizeGuides(props.layer.guides)
  return (
    <div className="space-y-2 rounded-md border p-2">
      <label className="flex items-center justify-between text-xs">
        <span>{t`ガイドライン`}</span>
        <Switch
          checked={guides.visible}
          onCheckedChange={(checked) =>
            props.onChange({ guides: { ...guides, visible: checked } })
          }
        />
      </label>
      {guides.visible && (
        <ValueSlider
          label={t`ガイドラインの濃さ`}
          value={guides.opacity}
          min={0.1}
          max={1}
          step={0.05}
          onChange={(value) =>
            props.onChange(
              { guides: { ...guides, opacity: value } },
              `guides:${props.layer.id}`,
            )
          }
        />
      )}
      <p className="text-[10px] text-muted-foreground">
        {t`ガイドラインは編集の目安です。生成に使う画像（骨格・奥行き・領域）には入りません`}
      </p>
    </div>
  )
}
