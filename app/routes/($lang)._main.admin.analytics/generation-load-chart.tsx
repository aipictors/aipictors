import { useState } from "react"

export type LoadLine = {
  label: string
  color: string
  /** 右の目盛りで描く（待ちの件数など、桁の違う線） */
  right?: boolean
  dashed?: boolean
  values: (number | null)[]
}

const WIDTH = 720
const HEIGHT = 220
const PAD = { top: 12, right: 40, bottom: 24, left: 44 }

const niceMax = (value: number) => {
  if (value <= 0) return 1
  const step = 10 ** Math.floor(Math.log10(value))
  for (const m of [1, 2, 2.5, 5, 10]) {
    if (value <= m * step) return m * step
  }
  return 10 * step
}

const fmt = (value: number | null) =>
  value === null
    ? "-"
    : value >= 10
      ? Math.round(value).toLocaleString("ja-JP")
      : value.toFixed(1)

/**
 * 0〜23 時の折れ線（左右 2 本の目盛り）。リクエスト数（左）と待ちの件数（右）のように桁の違う線を重ねて比べる。
 * null の時は線を切る。マウス・指で触った時の値を下に出す
 */
export function GenerationLoadChart(props: { lines: LoadLine[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const innerW = WIDTH - PAD.left - PAD.right
  const innerH = HEIGHT - PAD.top - PAD.bottom
  const maxOf = (right: boolean) =>
    niceMax(
      Math.max(
        0,
        ...props.lines
          .filter((line) => Boolean(line.right) === right)
          .flatMap((line) => line.values.map((v) => v ?? 0)),
      ),
    )
  const leftMax = maxOf(false)
  const rightMax = maxOf(true)
  const x = (h: number) => PAD.left + (innerW * h) / 23
  const y = (value: number, right?: boolean) =>
    PAD.top + innerH - (innerH * value) / (right ? rightMax : leftMax)

  const path = (line: LoadLine) => {
    let d = ""
    let pen = false
    line.values.forEach((value, h) => {
      if (value === null) {
        pen = false
        return
      }
      d += `${pen ? "L" : "M"}${x(h).toFixed(1)},${y(value, line.right).toFixed(1)}`
      pen = true
    })
    return d
  }
  const ticks = [0, 0.25, 0.5, 0.75, 1]
  const hasRight = props.lines.some((line) => line.right)
  const shown = hover ?? new Date().getHours()

  const onPointer = (event: React.PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const px = ((event.clientX - rect.left) / rect.width) * WIDTH
    const h = Math.round(((px - PAD.left) / innerW) * 23)
    setHover(Math.min(23, Math.max(0, h)))
  }

  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full touch-none select-none"
        role="img"
        aria-label="時間ごとのリクエスト数と待ちの件数"
        onPointerMove={onPointer}
        onPointerDown={onPointer}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={PAD.left}
              x2={WIDTH - PAD.right}
              y1={PAD.top + innerH * (1 - t)}
              y2={PAD.top + innerH * (1 - t)}
              stroke="rgba(255,255,255,0.08)"
            />
            <text
              x={PAD.left - 6}
              y={PAD.top + innerH * (1 - t) + 4}
              textAnchor="end"
              className="fill-slate-400 text-[11px]"
            >
              {fmt(leftMax * t)}
            </text>
            {hasRight && (
              <text
                x={WIDTH - PAD.right + 6}
                y={PAD.top + innerH * (1 - t) + 4}
                className="fill-orange-300 text-[11px]"
              >
                {fmt(rightMax * t)}
              </text>
            )}
          </g>
        ))}
        {[0, 3, 6, 9, 12, 15, 18, 21, 23].map((h) => (
          <text
            key={h}
            x={x(h)}
            y={HEIGHT - 6}
            textAnchor="middle"
            className="fill-slate-400 text-[11px]"
          >
            {h}時
          </text>
        ))}
        <line
          x1={x(shown)}
          x2={x(shown)}
          y1={PAD.top}
          y2={PAD.top + innerH}
          stroke="rgba(255,255,255,0.25)"
        />
        {props.lines.map((line) => (
          <g key={line.label}>
            <path
              d={path(line)}
              fill="none"
              stroke={line.color}
              strokeWidth={2}
              strokeDasharray={line.dashed ? "5 4" : undefined}
            />
            {line.values.map((value, h) =>
              value === null ? null : (
                <circle
                  // biome-ignore lint/suspicious/noArrayIndexKey: 0〜23 時で固定
                  key={h}
                  cx={x(h)}
                  cy={y(value, line.right)}
                  r={h === shown ? 3.5 : 1.8}
                  fill={line.color}
                />
              ),
            )}
          </g>
        ))}
      </svg>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <span className="text-slate-300 tabular-nums">{shown}時台</span>
        {props.lines.map((line) => (
          <span key={line.label} className="flex items-center gap-1.5">
            <span
              className="inline-block h-0.5 w-4"
              style={{
                backgroundColor: line.dashed ? "transparent" : line.color,
                borderTop: line.dashed ? `2px dashed ${line.color}` : undefined,
              }}
            />
            <span className="text-slate-400">
              {line.label}
              {line.right ? "（右）" : ""}
            </span>
            <span className="text-slate-100 tabular-nums">
              {fmt(line.values[shown] ?? null)}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}
