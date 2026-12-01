import { useLingui } from "@lingui/react/macro"
import { Slider } from "~/components/ui/slider"
import { cn } from "~/lib/utils"
import type {
  StudioControlNetOutput,
  StudioGuideMode,
} from "~/routes/($lang).generation_.studio/utils/studio-generation"

type Props = {
  mode: StudioGuideMode
  onChangeMode: (mode: StudioGuideMode) => void
  weight: number
  onChangeWeight: (weight: number) => void
  output: StudioControlNetOutput
  controlNetUnsupportedLabel: string | null
  /** レイヤーごとの細かい設定（「詳しく」に畳む） */
  more?: React.ReactNode
}

/** 守り方の絵（骨格の線・奥行きの影） */
function GuideIllustration(props: { mode: StudioGuideMode }) {
  const hasDepth = props.mode !== "pose"
  const hasPose = props.mode !== "depth"
  return (
    <svg viewBox="0 0 60 60" className="size-full" aria-hidden="true">
      <rect
        width="60"
        height="60"
        fill={hasDepth ? "#0d0d12" : "#000"}
        rx="6"
      />
      {hasDepth && (
        <g>
          <defs>
            <radialGradient
              id={`depth-${props.mode}`}
              cx="50%"
              cy="40%"
              r="60%"
            >
              <stop offset="0%" stopColor="#f2f2f2" />
              <stop offset="100%" stopColor="#555" />
            </radialGradient>
          </defs>
          <circle cx="30" cy="14" r="6.5" fill={`url(#depth-${props.mode})`} />
          <path
            d="M22 22 Q30 19 38 22 L41 38 L36 38 L35 56 L31 56 L30 42 L29 56 L25 56 L24 38 L19 38 Z"
            fill={`url(#depth-${props.mode})`}
          />
        </g>
      )}
      {hasPose && (
        <g strokeWidth="2.6" strokeLinecap="round" fill="none">
          <path d="M30 14 L30 22" stroke="#ff2a2a" />
          <path d="M30 22 L22 32 L19 41" stroke="#ffa600" />
          <path d="M30 22 L38 32 L42 41" stroke="#57ff00" />
          <path d="M30 22 L30 38" stroke="#00b3ff" />
          <path d="M30 38 L26 47 L25 56" stroke="#0033ff" />
          <path d="M30 38 L34 47 L35 56" stroke="#a600ff" />
          {[
            [30, 14],
            [30, 22],
            [22, 32],
            [38, 32],
            [30, 38],
            [26, 47],
            [34, 47],
          ].map(([x, y]) => (
            <circle
              key={`${x}-${y}`}
              cx={x}
              cy={y}
              r="1.8"
              fill="#fff"
              stroke="none"
            />
          ))}
        </g>
      )}
    </svg>
  )
}

/**
 * 構図の守り方（生成にどう反映するか）: 3 つのカード＋強さ
 */
export function StudioGuideMode(props: Props) {
  const { t } = useLingui()
  const options: {
    mode: StudioGuideMode
    title: string
    description: string
    isRecommended?: boolean
  }[] = [
    {
      mode: "pose",
      title: t`ポーズだけ守る`,
      description: t`骨格だけ。体型・服は自由`,
    },
    {
      mode: "pose-depth",
      title: t`ポーズと立体感を守る`,
      description: t`骨格＋奥行き。いちばん崩れにくい`,
      isRecommended: true,
    },
    {
      mode: "depth",
      title: t`シルエットを守る`,
      description: t`奥行きだけ。形と配置を守る`,
    },
  ]

  if (props.controlNetUnsupportedLabel !== null) {
    return (
      <p className="rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed">
        {t`このモデル（${props.controlNetUnsupportedLabel}）は構図の固定に対応していないので、アングルとプロンプトだけを使います`}
      </p>
    )
  }

  return (
    <div className="space-y-3" data-testid="studio-guide-mode">
      <div className="grid grid-cols-3 gap-1.5">
        {options.map((option) => (
          <button
            key={option.mode}
            type="button"
            onClick={() => props.onChangeMode(option.mode)}
            aria-pressed={props.mode === option.mode}
            className={cn(
              "relative flex flex-col items-center gap-1 rounded-xl border bg-background p-1.5 text-center transition-colors hover:border-fuchsia-400",
              props.mode === option.mode &&
                "border-fuchsia-500 bg-fuchsia-500/10 ring-1 ring-fuchsia-500",
            )}
          >
            {option.isRecommended && (
              <span className="absolute -top-2 rounded-full bg-fuchsia-500 px-1.5 text-[9px] text-white">
                {t`おすすめ`}
              </span>
            )}
            <span className="aspect-square w-full max-w-16 overflow-hidden rounded-lg">
              <GuideIllustration mode={option.mode} />
            </span>
            <span className="font-semibold text-[11px] leading-tight">
              {option.title}
            </span>
            <span className="text-[10px] text-muted-foreground leading-tight">
              {option.description}
            </span>
          </button>
        ))}
      </div>
      {props.output === "none" ? (
        <p className="text-muted-foreground text-xs">{t`人物か物を置くと、構図を守れます`}</p>
      ) : (
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span>{t`強さ`}</span>
            <span className="text-muted-foreground tabular-nums">
              {props.weight < 0.7
                ? t`ゆるく`
                : props.weight > 1.15
                  ? t`しっかり`
                  : t`ふつう`}{" "}
              {props.weight.toFixed(2)}
            </span>
          </div>
          <Slider
            aria-label={t`強さ`}
            min={0.3}
            max={1.5}
            step={0.05}
            value={[props.weight]}
            onValueChange={(value) => props.onChangeWeight(value[0])}
          />
        </div>
      )}
      {props.more}
    </div>
  )
}
