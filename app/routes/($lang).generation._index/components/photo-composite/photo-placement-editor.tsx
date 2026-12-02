import { useLingui } from "@lingui/react/macro"
import { useRef } from "react"
import {
  clampPlacement,
  type PhotoCompositeSizeType,
  type PhotoPlacement,
  photoCompositeSizeOf,
  toHumanMaskShape,
} from "~/routes/($lang).generation._index/utils/photo-composite"

type Props = {
  /** 写真（URL か data URL） */
  photoUrl: string
  sizeType: PhotoCompositeSizeType
  placement: PhotoPlacement
  onChange(placement: PhotoPlacement): void
  /** 「ここにこのキャラが立つ」を示すサムネ（枠の頭の上に重ねる） */
  characterThumbUrl?: string | null
}

/**
 * 写真の上にキャラを置く人型の枠。ドラッグで位置、スライダーで大きさ（遠近に合わせる）を決める。
 * 枠の中だけが描かれ、外は写真のまま残る
 */
export function PhotoPlacementEditor(props: Props) {
  const { t } = useLingui()
  const { width, height } = photoCompositeSizeOf(props.sizeType)
  const shape = toHumanMaskShape(width, height, props.placement)
  const svgRef = useRef<SVGSVGElement>(null)
  const dragRef = useRef<{
    x: number
    y: number
    start: PhotoPlacement
  } | null>(null)

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return
    event.currentTarget.setPointerCapture(event.pointerId)
    // 枠の外を押したら、そこへ足元を動かしてから動かし始める
    const nx = (event.clientX - rect.left) / rect.width
    const ny = (event.clientY - rect.top) / rect.height
    const top = props.placement.cy - props.placement.h
    const inside =
      Math.abs(nx - props.placement.cx) <
        props.placement.h * (height / width) * 0.17 * 1.6 &&
      ny > top &&
      ny < props.placement.cy
    const start = inside
      ? props.placement
      : clampPlacement({
          ...props.placement,
          cx: nx,
          cy: ny + props.placement.h / 2,
        })
    if (!inside) props.onChange(start)
    dragRef.current = { x: event.clientX, y: event.clientY, start }
  }

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current
    const rect = svgRef.current?.getBoundingClientRect()
    if (!drag || !rect) return
    props.onChange(
      clampPlacement({
        ...drag.start,
        cx: drag.start.cx + (event.clientX - drag.x) / rect.width,
        cy: drag.start.cy + (event.clientY - drag.y) / rect.height,
      }),
    )
  }

  const onPointerUp = () => {
    dragRef.current = null
  }

  return (
    <div className="space-y-2">
      <div
        className="relative w-full select-none overflow-hidden rounded-lg border bg-muted"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <img
          src={props.photoUrl}
          alt=""
          className="absolute inset-0 size-full object-cover"
          draggable={false}
        />
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0 size-full cursor-move touch-none"
          role="img"
          aria-label={t`キャラを置く位置`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <g
            fill="rgba(217, 70, 239, 0.35)"
            stroke="rgb(217, 70, 239)"
            strokeWidth={3}
            strokeDasharray="10 6"
          >
            <polygon points={shape.polygon.map((p) => p.join(",")).join(" ")} />
            {shape.ellipses.map(([cx, cy, rx, ry]) => (
              <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} />
            ))}
          </g>
        </svg>
        {props.characterThumbUrl && (
          <img
            src={props.characterThumbUrl}
            alt=""
            draggable={false}
            className="pointer-events-none absolute size-9 -translate-x-1/2 -translate-y-full rounded-full border-2 border-fuchsia-500 bg-background object-cover shadow"
            style={{
              left: `${props.placement.cx * 100}%`,
              top: `${Math.max(12, (props.placement.cy - props.placement.h) * 100 - 1)}%`,
            }}
          />
        )}
      </div>
      <label className="flex items-center gap-3 text-sm">
        <span className="shrink-0 text-muted-foreground">{t`大きさ`}</span>
        <input
          type="range"
          min={12}
          max={95}
          value={Math.round(props.placement.h * 100)}
          onChange={(event) =>
            props.onChange(
              clampPlacement({
                ...props.placement,
                h: Number(event.target.value) / 100,
              }),
            )
          }
          className="h-2 w-full accent-fuchsia-500"
          aria-label={t`キャラの大きさ`}
        />
      </label>
      <p className="text-muted-foreground text-xs">
        {t`枠をドラッグして、キャラを立たせたい場所に合わせます。遠くに置くときは小さく、近くは大きくすると自然です。`}
      </p>
    </div>
  )
}
