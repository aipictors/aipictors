import { useLingui } from "@lingui/react/macro"
import { Volume2Icon } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "~/lib/utils"
import {
  isVideoDurationAllowed,
  type VideoAspect,
  type VideoQuality,
} from "~/routes/($lang).video-generation._index/utils/video-generation-utils"

const chipClass = (selected: boolean) =>
  cn(
    "rounded-full border px-4 py-1.5 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-45",
    selected
      ? "border-transparent bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white shadow"
      : "bg-background hover:bg-muted",
  )

function Field(props: {
  label: string
  testId: string
  children: ReactNode
  note?: ReactNode
}) {
  return (
    <fieldset className="flex flex-col gap-1.5" data-testid={props.testId}>
      <legend className="mb-1 font-semibold text-sm">{props.label}</legend>
      <div className="flex flex-wrap gap-2">{props.children}</div>
      {props.note}
    </fieldset>
  )
}

/** 縦横を形のアイコンで見せる */
function AspectShape(props: { aspect: VideoAspect; className?: string }) {
  const shape =
    props.aspect === "LANDSCAPE"
      ? "h-3.5 w-6"
      : props.aspect === "PORTRAIT"
        ? "h-6 w-3.5"
        : "size-5"
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block rounded-[3px] border-2",
        shape,
        props.className,
      )}
    />
  )
}

type Props = {
  aspect: VideoAspect
  onAspectChange: (aspect: VideoAspect) => void
  durationSec: number
  onDurationChange: (sec: number) => void
  durations: number[]
  quality: VideoQuality
  onQualityChange: (quality: VideoQuality) => void
  maxSecPro: number
}

/**
 * 縦横・長さ・画質。どちらの作り方でも同じ
 */
export function VideoSettings(props: Props) {
  const { t } = useLingui()
  const aspects: { value: VideoAspect; label: string }[] = [
    { value: "LANDSCAPE", label: t`横 16:9` },
    { value: "PORTRAIT", label: t`縦 9:16` },
    { value: "SQUARE", label: t`正方形` },
  ]
  const maxSecPro = props.maxSecPro
  return (
    <div className="flex flex-col gap-4">
      <Field label={t`縦横`} testId="video-aspect">
        {aspects.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={item.value === props.aspect}
            onClick={() => props.onAspectChange(item.value)}
            className={cn(
              chipClass(item.value === props.aspect),
              "flex items-center gap-2",
            )}
          >
            <AspectShape aspect={item.value} />
            {item.label}
          </button>
        ))}
      </Field>

      <Field label={t`長さ`} testId="video-duration">
        {props.durations.map((sec) => {
          const allowed = isVideoDurationAllowed(
            { maxSecPro },
            props.quality,
            sec,
          )
          return (
            <button
              key={sec}
              type="button"
              disabled={!allowed}
              aria-pressed={sec === props.durationSec}
              onClick={() => props.onDurationChange(sec)}
              className={chipClass(sec === props.durationSec)}
            >
              {t`${sec}秒`}
            </button>
          )
        })}
      </Field>

      <Field
        label={t`画質`}
        testId="video-quality"
        note={
          props.quality === "PRO" ? (
            <p className="text-muted-foreground text-xs">
              {t`高画質は${maxSecPro}秒までです`}
            </p>
          ) : null
        }
      >
        <button
          type="button"
          aria-pressed={props.quality === "NORMAL"}
          onClick={() => props.onQualityChange("NORMAL")}
          className={chipClass(props.quality === "NORMAL")}
        >
          {t`標準`}
          <span className="ml-1 text-xs opacity-80">720p</span>
        </button>
        <button
          type="button"
          aria-pressed={props.quality === "PRO"}
          onClick={() => props.onQualityChange("PRO")}
          className={chipClass(props.quality === "PRO")}
        >
          {t`高画質`}
          <span className="ml-1 text-xs opacity-80">1080p</span>
        </button>
      </Field>

      <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
        <Volume2Icon className="size-4" />
        {t`音も入ります`}
      </p>
    </div>
  )
}
