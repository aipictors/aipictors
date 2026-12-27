import { useLingui } from "@lingui/react/macro"
import { Volume2Icon } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "~/lib/utils"
import {
  isVideoDurationAllowed,
  VIDEO_ASPECT_OPTIONS,
  type VideoAspect,
  type VideoQuality,
  type VideoTaste,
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

/** 縦横を形のアイコンで見せる（長い辺を 20px にそろえる） */
function AspectShape(props: { w: number; h: number; className?: string }) {
  const scale = 20 / Math.max(props.w, props.h)
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block rounded-[3px] border-2", props.className)}
      style={{
        width: Math.round(props.w * scale),
        height: Math.round(props.h * scale),
      }}
    />
  )
}

type Props = {
  /** 画像からのときは画像と同じ縦横になるので選ばせない */
  isImageMode: boolean
  aspect: VideoAspect
  onAspectChange: (aspect: VideoAspect) => void
  durationSec: number
  onDurationChange: (sec: number) => void
  durations: number[]
  quality: VideoQuality
  onQualityChange: (quality: VideoQuality) => void
  maxSecPro: number
  /** 動画のエンジン（Studio（MiniMax H3）を使える人だけ選べる） */
  engine?: {
    value: VideoEngine
    onChange: (engine: VideoEngine) => void
    /** いまの作り方・画質で H3 が使われるか（文章から・高画質は従来モデル） */
    applies: boolean
  } | null
  /** Studio の本体（Singularity / 公式 / DaSiWa）。Studio で作るときだけ渡す */
  h3Model?: {
    value: VideoH3Model
    onChange: (model: VideoH3Model) => void
  } | null
  /** テイスト（アニメ・セミリアル・リアル。指定しないこともできる） */
  taste?: {
    value: VideoTaste
    onChange: (taste: VideoTaste) => void
  } | null
  /** 内容（全年齢向け・自動・NSFW）。成人向けを使える人だけ選べる */
  content?: {
    value: VideoContentMode
    onChange: (mode: VideoContentMode) => void
  } | null
}

export type VideoEngine = "h3" | "grok"

/**
 * Studio（H3）の本体（コインはどれも同じ）。
 * singularity = SingularityV3 × 10ErosMax（既定。カット割り・動き・体の形が安定）/ official = 公式 / dasiwa = DaSiWa GXS3 v6 Turbo（アニメ表現・アクション寄り）。
 * api には engine の後ろに印を付けて送る（既定は印なし、":official" / ":dasiwa"）
 */
export type VideoH3Model = "singularity" | "official" | "dasiwa"

export const VIDEO_H3_MODELS: VideoH3Model[] = [
  "singularity",
  "official",
  "dasiwa",
]

/** engine に Studio の本体の印を付ける（Studio 以外・既定はそのまま） */
export const withH3Model = (engine: string, model: VideoH3Model) =>
  engine === "h3" && model !== "singularity" ? `h3:${model}` : engine

/**
 * 内容の選び方。auto = 全年齢向けで作り、R18 などと判断されたら自動で NSFW（Studio）/ allages = 成人向けにしない / nsfw = 成人向け
 */
export type VideoContentMode = "auto" | "allages" | "nsfw"

/**
 * 縦横・長さ・画質。どちらの作り方でも同じ
 */
export function VideoSettings(props: Props) {
  const { t } = useLingui()
  const maxSecPro = props.maxSecPro
  return (
    <div className="flex flex-col gap-4">
      {props.engine && (
        <Field
          label={t`モデル`}
          testId="video-engine"
          note={
            <p className="text-muted-foreground text-xs">
              {props.engine.value === "grok"
                ? t`従来モデルは出来上がりが速い（1分ほど）代わりに、動きが崩れることがあります`
                : props.engine.applies
                  ? t`Studio は絵柄を保ったまま自然に動かします（数分かかります）。Powered by MiniMax H3`
                  : t`文章から・高画質は従来モデルで作ります`}
            </p>
          }
        >
          <button
            type="button"
            aria-pressed={props.engine.value === "h3"}
            onClick={() => props.engine?.onChange("h3")}
            className={chipClass(props.engine.value === "h3")}
          >
            {t`Studio（標準）`}
            <span className="ml-1 text-xs opacity-80">MiniMax H3</span>
          </button>
          <button
            type="button"
            aria-pressed={props.engine.value === "grok"}
            onClick={() => props.engine?.onChange("grok")}
            className={chipClass(props.engine.value === "grok")}
          >
            {t`従来モデル（速い）`}
          </button>
        </Field>
      )}
      {props.h3Model && (
        <Field
          label={t`Studio のモデル`}
          testId="video-h3-model"
          note={
            <p className="text-muted-foreground text-xs">
              {props.h3Model.value === "dasiwa"
                ? t`DaSiWa はアニメの表現・アクション・映像美を強めた派生モデルです（コインは同じ）。Powered by MiniMax H3`
                : props.h3Model.value === "official"
                  ? t`公式は MiniMax H3 そのままのモデルです（コインは同じ）`
                  : t`Singularity はカット割り・動き・体の形が安定しやすい派生モデルです（おすすめ。コインは同じ）。Powered by MiniMax H3`}
            </p>
          }
        >
          {VIDEO_H3_MODELS.map((model) => (
            <button
              key={model}
              type="button"
              aria-pressed={props.h3Model?.value === model}
              onClick={() => props.h3Model?.onChange(model)}
              className={chipClass(props.h3Model?.value === model)}
            >
              {model === "singularity" ? (
                <>
                  Singularity
                  <span className="ml-1 text-xs opacity-80">{t`おすすめ`}</span>
                </>
              ) : model === "official" ? (
                t`公式`
              ) : (
                <>
                  DaSiWa
                  <span className="ml-1 text-xs opacity-80">{t`アニメ・アクション`}</span>
                </>
              )}
            </button>
          ))}
        </Field>
      )}
      {props.taste && (
        <Field
          label={t`テイスト`}
          testId="video-taste"
          note={
            <p className="text-muted-foreground text-xs">
              {t`絵柄や質感を指示に足します。「指定しない」なら何も足しません`}
            </p>
          }
        >
          {(
            [
              { value: "none", label: t`指定しない` },
              { value: "anime", label: t`アニメ` },
              { value: "semireal", label: t`セミリアル` },
              { value: "real", label: t`リアル` },
            ] as const
          ).map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={props.taste?.value === item.value}
              onClick={() => props.taste?.onChange(item.value)}
              className={chipClass(props.taste?.value === item.value)}
              data-testid={`video-taste-${item.value}`}
            >
              {item.label}
            </button>
          ))}
        </Field>
      )}
      {props.content && (
        <Field
          label={t`内容`}
          testId="video-content"
          note={
            <p className="text-muted-foreground text-xs">
              {props.content.value === "allages"
                ? t`成人向けにしません。水着などの全年齢向けの動画を作れます。R18の画像や性的な文章は断ります`
                : props.content.value === "nsfw"
                  ? t`成人向けの動画にします。登場人物は成人だけ・Studio の標準画質で作ります（無料枠は使えません）。オンにすると、18歳以上であり、登場人物が全員成人（18歳以上）であることに同意したものとします`
                  : t`ふだんは全年齢向けで作り、R18などと判断された画像や文章は自動で成人向け（NSFW）にします。成人向けは、18歳以上であり、登場人物が全員成人（18歳以上）であることに同意したものとして扱います`}
            </p>
          }
        >
          <button
            type="button"
            aria-pressed={props.content.value === "auto"}
            onClick={() => props.content?.onChange("auto")}
            className={chipClass(props.content.value === "auto")}
            data-testid="video-content-auto"
          >
            {t`自動`}
          </button>
          <button
            type="button"
            aria-pressed={props.content.value === "allages"}
            onClick={() => props.content?.onChange("allages")}
            className={chipClass(props.content.value === "allages")}
            data-testid="video-content-allages"
          >
            {t`全年齢向け`}
          </button>
          <button
            type="button"
            aria-pressed={props.content.value === "nsfw"}
            onClick={() => props.content?.onChange("nsfw")}
            className={cn(
              chipClass(props.content.value === "nsfw"),
              props.content.value === "nsfw" &&
                "bg-none bg-rose-600 hover:bg-rose-600",
            )}
            data-testid="video-content-nsfw"
          >
            {t`NSFW（18歳以上）`}
          </button>
        </Field>
      )}
      {props.isImageMode ? (
        <div className="flex flex-col gap-1.5" data-testid="video-aspect">
          <span className="font-semibold text-sm">{t`縦横`}</span>
          <p className="text-muted-foreground text-sm">{t`画像と同じ縦横になります`}</p>
        </div>
      ) : (
        <Field label={t`縦横`} testId="video-aspect">
          {VIDEO_ASPECT_OPTIONS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={item.value === props.aspect}
              onClick={() => props.onAspectChange(item.value)}
              className={cn(
                chipClass(item.value === props.aspect),
                "flex h-9 items-center gap-2 px-3 tabular-nums",
              )}
            >
              <span className="flex size-5 items-center justify-center">
                <AspectShape w={item.w} h={item.h} />
              </span>
              {item.label}
            </button>
          ))}
        </Field>
      )}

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
