import { useLingui } from "@lingui/react/macro"
import { useState } from "react"
import { cn } from "~/lib/utils"
import {
  applyHandGestureToHands,
  type StudioHandGesture,
  type StudioHandGestureCategory,
  type StudioHandSide,
  studioHandGestureCategories,
  studioHandGestures,
  toHandGlyph,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-library"
import type { StudioPersonLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"

type Props = {
  layer: StudioPersonLayer
  /** 編集中の手（「この手」で当てる側） */
  side: "left" | "right"
  onChange: (patch: Partial<StudioPersonLayer>, mergeKey?: string) => void
}

/** 手の形の絵（指の線。握る指ほど短い） */
export function StudioHandGlyph(props: { gesture: StudioHandGesture }) {
  const fingers = toHandGlyph(props.gesture)
  return (
    <svg
      viewBox="0 0 100 100"
      className="size-full"
      role="img"
      aria-label={props.gesture.ja}
    >
      <rect
        x="26"
        y="52"
        width="50"
        height="38"
        rx="14"
        className="fill-muted stroke-foreground/30"
        strokeWidth="2"
      />
      {fingers.map((finger) => (
        <polyline
          key={finger.name}
          points={finger.points.map((point) => point.join(",")).join(" ")}
          fill="none"
          className="stroke-foreground/70"
          strokeWidth={finger.name === "thumb" ? 9 : 8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}

/**
 * 手の形の一覧（グー・パー・ピース・指さし・持つ…）。絵をタップして、右手・左手・両手に当てる。
 * 手首の向きはそのまま、指の形だけ変わる
 */
export function StudioHandLibrary(props: Props) {
  const { t } = useLingui()
  const [category, setCategory] = useState<StudioHandGestureCategory>("basic")
  const [target, setTarget] = useState<"this" | StudioHandSide>("this")
  const [lastId, setLastId] = useState<string | null>(null)
  const side: StudioHandSide = target === "this" ? props.side : target
  const items = studioHandGestures.filter((item) => item.category === category)
  const targets: { id: "this" | StudioHandSide; label: string }[] = [
    { id: "this", label: t`この手` },
    { id: "right", label: t`右手` },
    { id: "left", label: t`左手` },
    { id: "both", label: t`両手` },
  ]
  return (
    <div className="space-y-2" data-testid="studio-hand-library">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold">
          {t`手の形の一覧（${studioHandGestures.length} 種）`}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1" role="tablist">
        {targets.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTarget(item.id)}
            className={cn(
              "h-7 rounded-md border bg-background text-[11px] hover:bg-muted",
              target === item.id &&
                "border-primary bg-primary/10 font-semibold",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1">
        {studioHandGestureCategories.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCategory(item.id)}
            className={cn(
              "h-7 rounded-full border px-2.5 text-[11px] hover:bg-muted",
              category === item.id &&
                "border-primary bg-primary/10 font-semibold",
            )}
          >
            {item.ja}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setLastId(item.id)
              props.onChange(
                {
                  hands: applyHandGestureToHands(props.layer.hands, item, side),
                },
                `hand-gesture:${props.layer.id}:${side}`,
              )
            }}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-md border bg-background p-1 hover:bg-muted",
              lastId === item.id && "border-primary bg-primary/10",
            )}
            title={item.ja}
            data-testid="studio-hand-gesture"
          >
            <span className="block size-12">
              <StudioHandGlyph gesture={item} />
            </span>
            <span className="line-clamp-2 min-h-[2lh] text-center text-[10px] leading-tight">
              {item.ja}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
