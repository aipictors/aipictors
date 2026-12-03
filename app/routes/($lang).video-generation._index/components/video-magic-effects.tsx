import type { CSSProperties } from "react"
import { cn } from "~/lib/utils"

/**
 * 動画生成の「魔法」の演出。CSS と SVG だけで描く（transform / opacity のみ。粒子は数十個まで）。
 * 動き（keyframes）は app/tailwind.css の aip-magic-*。prefers-reduced-motion では動かない
 */

/** 描画のたびに同じ並びになる擬似乱数（SSR と hydration を合わせる） */
const seeded = (index: number, salt: number) => {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

type StarStyle = CSSProperties & Record<`--${string}`, string>

/** 縁のまわりをただようきらきら */
export function MagicSparkles(props: { count?: number; className?: string }) {
  const count = props.count ?? 14
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0", props.className)}
    >
      {Array.from({ length: count }, (_, index) => {
        const size = 6 + Math.round(seeded(index, 1) * 9)
        const style: StarStyle = {
          left: `${Math.round(seeded(index, 2) * 100)}%`,
          top: `${Math.round(seeded(index, 3) * 100)}%`,
          width: size,
          height: size,
          "--dx": `${Math.round((seeded(index, 4) - 0.5) * 24)}px`,
          "--dy": `${-8 - Math.round(seeded(index, 5) * 22)}px`,
          "--dur": `${(2.4 + seeded(index, 6) * 2.4).toFixed(2)}s`,
          "--delay": `${(seeded(index, 7) * 3).toFixed(2)}s`,
        }
        return (
          <span
            key={index}
            className="aip-magic-star aip-magic-twinkle absolute opacity-0 motion-reduce:opacity-60"
            style={style}
          />
        )
      })}
    </div>
  )
}

/** 生成中の画像の上を流れる光のスイープ */
export function MagicSweep(props: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        props.className,
      )}
    >
      <div className="aip-magic-sweep absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
    </div>
  )
}

const RUNE_COUNT = 24

/** 魔法陣（回る円・ルーン風の線）。viewBox 200 の SVG */
function MagicCircle(props: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      className={cn("size-full", props.className)}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
    >
      <g
        className="aip-magic-spin origin-center"
        style={{ "--dur": "8s" } as StarStyle}
      >
        <circle cx="100" cy="100" r="92" strokeWidth="1.5" />
        <circle
          cx="100"
          cy="100"
          r="86"
          strokeWidth="5"
          strokeDasharray="1 7"
          opacity="0.8"
        />
        {Array.from({ length: RUNE_COUNT }, (_, index) => {
          const angle = (index / RUNE_COUNT) * Math.PI * 2
          const long = index % 3 === 0
          const r1 = 74
          const r2 = long ? 82 : 78
          return (
            <line
              key={index}
              x1={100 + Math.cos(angle) * r1}
              y1={100 + Math.sin(angle) * r1}
              x2={100 + Math.cos(angle) * r2}
              y2={100 + Math.sin(angle) * r2}
              strokeWidth={long ? 2 : 1.2}
            />
          )
        })}
      </g>
      <g
        className="aip-magic-spin-rev origin-center"
        style={{ "--dur": "11s" } as StarStyle}
      >
        <circle cx="100" cy="100" r="68" strokeWidth="1.2" />
        <polygon
          points="100,34 157,67 157,133 100,166 43,133 43,67"
          strokeWidth="1.4"
        />
        <polygon points="100,46 148,124 52,124" strokeWidth="1.2" />
        <polygon points="100,154 52,76 148,76" strokeWidth="1.2" />
      </g>
      <g
        className="aip-magic-spin origin-center"
        style={{ "--dur": "5s" } as StarStyle}
      >
        <circle
          cx="100"
          cy="100"
          r="34"
          strokeWidth="2"
          strokeDasharray="10 6 2 6"
        />
        <circle cx="100" cy="100" r="6" strokeWidth="1.5" />
      </g>
    </svg>
  )
}

const CONVERGE_COUNT = 22

/**
 * 「魔法をかける」を押した直後の演出。画像に魔法陣と光の筋が走り、粒子が集まって吸い込まれる。
 * 親は relative で overflow-hidden の画像の枠に重ねる
 */
export function MagicCastOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      data-testid="video-cast-overlay"
    >
      <div className="aip-magic-veil absolute inset-0 bg-gradient-to-b from-violet-950/55 via-fuchsia-900/25 to-violet-950/60" />
      {/* 光の筋: 回る円錐状のグラデーション */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className="aip-magic-spin aspect-square w-[160%] shrink-0 opacity-70"
          style={
            {
              "--dur": "2.2s",
              background:
                "conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.55) 8deg, transparent 22deg, transparent 90deg, rgba(240,171,252,0.5) 98deg, transparent 112deg, transparent 180deg, rgba(196,181,253,0.55) 188deg, transparent 202deg, transparent 270deg, rgba(255,255,255,0.5) 278deg, transparent 292deg)",
              maskImage:
                "radial-gradient(circle, transparent 0%, black 20%, black 55%, transparent 70%)",
              WebkitMaskImage:
                "radial-gradient(circle, transparent 0%, black 20%, black 55%, transparent 70%)",
            } as StarStyle
          }
        />
      </div>
      {/* 魔法陣 */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="aip-magic-rise aspect-square h-[88%] max-h-full max-w-full text-fuchsia-100 drop-shadow-[0_0_6px_rgba(232,121,249,0.9)]">
          <MagicCircle />
        </div>
      </div>
      {/* 集まって吸い込まれる粒子 */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative size-0">
          {Array.from({ length: CONVERGE_COUNT }, (_, index) => {
            const angle =
              (index / CONVERGE_COUNT) * Math.PI * 2 + seeded(index, 8)
            const distance = 120 + seeded(index, 9) * 90
            const size = 5 + Math.round(seeded(index, 10) * 7)
            const style: StarStyle = {
              left: -size / 2,
              top: -size / 2,
              width: size,
              height: size,
              "--sx": `${Math.round(Math.cos(angle) * distance)}px`,
              "--sy": `${Math.round(Math.sin(angle) * distance)}px`,
              "--dur": `${(0.9 + seeded(index, 11) * 0.7).toFixed(2)}s`,
              "--delay": `${(0.3 + seeded(index, 12) * 0.9).toFixed(2)}s`,
            }
            return (
              <span
                key={index}
                className="aip-magic-star aip-magic-converge absolute opacity-0"
                style={style}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}

const BURST_COUNT = 18

/** 完成したときの軽いはじける演出（1 回だけ） */
export function MagicBurst() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div className="aip-magic-flash absolute inset-0 bg-white/70" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative size-0">
          {Array.from({ length: BURST_COUNT }, (_, index) => {
            const angle =
              (index / BURST_COUNT) * Math.PI * 2 + seeded(index, 13)
            const distance = 70 + seeded(index, 14) * 80
            const size = 7 + Math.round(seeded(index, 15) * 9)
            const style: StarStyle = {
              left: -size / 2,
              top: -size / 2,
              width: size,
              height: size,
              "--bx": `${Math.round(Math.cos(angle) * distance)}px`,
              "--by": `${Math.round(Math.sin(angle) * distance)}px`,
              "--delay": `${(seeded(index, 16) * 0.15).toFixed(2)}s`,
            }
            return (
              <span
                key={index}
                className="aip-magic-star aip-magic-burst absolute opacity-0"
                style={style}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}
