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
  normalizeHair,
  type StudioHair,
  type StudioHairTuft,
  studioBodyKeys,
  studioBodyPresets,
  studioBodyRanges,
  studioHairStyles,
  tuftControlCount,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import {
  createStudioId,
  type StudioPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

/**
 * デッサン人形の体型・髪の欄（人物レイヤーの詳細の中。まとめて開閉できる）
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
  return (
    <Section title={t`体型`}>
      <div className="grid grid-cols-4 gap-1">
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
        min={1.0}
        max={2.0}
        step={0.01}
        unit="m"
        onChange={(value) =>
          props.onChange({ height: value }, `height:${props.layer.id}`)
        }
      />
      {studioBodyKeys.map((key) => {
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
