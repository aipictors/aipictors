import { useLingui } from "@lingui/react/macro"
import { useId } from "react"
import { cn } from "~/lib/utils"

/**
 * 歩くぴくたーちゃん（SD）。読み込み中・マーケットへの移動中に出す。
 * 画像ファイルを使わず SVG で描き、CSS で歩かせる（脚・腕・髪・アホ毛・まばたき・流れる地面）。
 * 動きを減らす設定の人には止めた絵を出す
 */
const STYLE = `.pcw{overflow:visible}
.pcw-body{animation:pcw-bob .36s ease-in-out infinite alternate}
.pcw-leg-f{transform-origin:64.5px 104px;animation:pcw-swing .72s ease-in-out infinite alternate}
.pcw-leg-b{transform-origin:75.5px 104px;animation:pcw-swing .72s ease-in-out infinite alternate-reverse}
.pcw-arm-f{transform-origin:50.5px 81px;animation:pcw-arm .72s ease-in-out infinite alternate-reverse}
.pcw-arm-b{transform-origin:89.5px 81px;animation:pcw-arm .72s ease-in-out infinite alternate}
.pcw-bag{transform-origin:50.5px 100px;animation:pcw-bag .72s ease-in-out infinite alternate}
.pcw-backhair{transform-origin:70px 52px;animation:pcw-hair .72s ease-in-out infinite alternate}
.pcw-head{transform-origin:70px 76px;animation:pcw-tilt 1.44s ease-in-out infinite alternate}
.pcw-ahoge{transform-origin:72px 21px;animation:pcw-ahoge .36s ease-in-out infinite alternate}
.pcw-eyes{transform-origin:70px 60px;animation:pcw-blink 3.2s infinite}
.pcw-shadow{transform-origin:70px 138px;animation:pcw-shadow .36s ease-in-out infinite alternate}
.pcw-ground{animation:pcw-ground .72s linear infinite}
.pcw-coin1{animation:pcw-float 1.6s ease-in-out infinite alternate}
.pcw-coin2{animation:pcw-float 1.3s ease-in-out .4s infinite alternate}
.pcw-spark{transform-origin:108px 29px;animation:pcw-spark 1.2s ease-in-out infinite}
@keyframes pcw-bob{from{transform:translateY(0)}to{transform:translateY(-3px)}}
@keyframes pcw-swing{from{transform:rotate(22deg)}to{transform:rotate(-22deg)}}
@keyframes pcw-arm{from{transform:rotate(24deg)}to{transform:rotate(-24deg)}}
@keyframes pcw-bag{from{transform:rotate(-10deg)}to{transform:rotate(10deg)}}
@keyframes pcw-hair{from{transform:rotate(2.5deg)}to{transform:rotate(-2.5deg)}}
@keyframes pcw-tilt{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
@keyframes pcw-ahoge{from{transform:rotate(-8deg)}to{transform:rotate(8deg)}}
@keyframes pcw-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes pcw-shadow{from{transform:scaleX(1)}to{transform:scaleX(.86)}}
@keyframes pcw-ground{from{transform:translateX(0)}to{transform:translateX(-14px)}}
@keyframes pcw-float{from{transform:translateY(0)}to{transform:translateY(-6px)}}
@keyframes pcw-spark{0%,100%{transform:scale(.6);opacity:.4}50%{transform:scale(1.1);opacity:1}}
@media (prefers-reduced-motion:reduce){.pcw *{animation:none!important}}`

export function PictorChanWalking(props: {
  size?: number
  className?: string
}) {
  const { t } = useLingui()
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const hair = `pcw-hair-${id}`
  const eye = `pcw-eye-${id}`
  const size = props.size ?? 120
  return (
    <svg
      className={cn("pcw shrink-0", props.className)}
      viewBox="0 0 160 150"
      width={size}
      height={Math.round((size * 150) / 160)}
      role="img"
      aria-label={t`歩いているぴくたーちゃん`}
    >
      <style>{STYLE}</style>
      <defs>
        <linearGradient id={hair} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d3f63" />
          <stop offset="0.65" stopColor="#1f6f86" />
          <stop offset="1" stopColor="#2cc0b0" />
        </linearGradient>
        <linearGradient id={eye} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b3f8f" />
          <stop offset="1" stopColor="#3fa4ff" />
        </linearGradient>
      </defs>
      {/* 地面（流れる点線） */}
      <g className="pcw-ground">
        <path
          d="M-40 138 H200"
          stroke="#cbd5e1"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="2 12"
        />
      </g>
      <ellipse
        className="pcw-shadow"
        cx="70"
        cy="138"
        rx="22"
        ry="3.6"
        fill="#000"
        opacity="0.12"
      />
      {/* きらきら（コイン） */}
      <g className="pcw-coin pcw-coin1">
        <circle
          cx="122"
          cy="44"
          r="6"
          fill="#fbbf24"
          stroke="#d97706"
          strokeWidth="1.5"
        />
        <path
          d="M122 40.5v7"
          stroke="#d97706"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
      <g className="pcw-coin pcw-coin2">
        <circle
          cx="138"
          cy="66"
          r="4.5"
          fill="#fbbf24"
          stroke="#d97706"
          strokeWidth="1.3"
        />
      </g>
      <path
        className="pcw-spark"
        d="M108 22 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z"
        fill="#fde047"
      />
      <g className="pcw-body">
        {/* 後ろ髪 */}
        <g className="pcw-backhair">
          <path
            d="M38 52 C30 80 32 104 44 114 C50 110 52 100 50 88 L50 60 Z"
            fill={`url(#${hair})`}
          />
          <path
            d="M102 52 C110 80 108 104 96 114 C90 110 88 100 90 88 L90 60 Z"
            fill={`url(#${hair})`}
          />
        </g>
        {/* 奥の脚 */}
        <g className="pcw-leg pcw-leg-b">
          <rect x="72" y="104" width="7" height="21" rx="3.5" fill="#efc3aa" />
          <rect x="72" y="117" width="7" height="7" rx="1.5" fill="#f1f5f9" />
          <ellipse cx="76.5" cy="126" rx="5.8" ry="3.4" fill="#6b3f26" />
        </g>
        {/* 奥の腕 */}
        <g className="pcw-arm pcw-arm-b">
          <rect x="86" y="80" width="7" height="18" rx="3.5" fill="#f1f5f9" />
          <rect x="86" y="93" width="7" height="3" fill="#ea580c" />
          <circle cx="89.5" cy="99" r="3.6" fill="#f9d7c4" />
        </g>
        {/* 手前の脚 */}
        <g className="pcw-leg pcw-leg-f">
          <rect x="61" y="104" width="7" height="21" rx="3.5" fill="#f6d0bb" />
          <rect
            x="61"
            y="117"
            width="7"
            height="7"
            rx="1.5"
            fill="#ffffff"
            stroke="#e2e8f0"
            strokeWidth="0.6"
          />
          <ellipse cx="65.5" cy="126" rx="5.8" ry="3.4" fill="#7c4a2d" />
        </g>
        {/* スカート */}
        <path d="M55 94 H85 L91 110 Q70 114 49 110 Z" fill="#f97316" />
        <path
          d="M62 96 L59 111 M70 96 V112 M78 96 L81 111"
          stroke="#c2410c"
          strokeWidth="1.2"
          opacity="0.55"
        />
        {/* 上着（セーラー服） */}
        <path
          d="M56 77 Q70 73 84 77 L86 96 Q70 99 54 96 Z"
          fill="#ffffff"
          stroke="#e2e8f0"
          strokeWidth="1"
        />
        <path d="M56 77 Q70 73 84 77 L76 88 L70 82 L64 88 Z" fill="#f97316" />
        <path
          d="M65 84 L70 90 L75 84"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.2"
        />
        {/* リボン */}
        <g className="pcw-ribbon">
          <path
            d="M70 88 L63 85 L64 92 Z M70 88 L77 85 L76 92 Z"
            fill="#ef4444"
          />
          <circle cx="70" cy="88.5" r="2" fill="#dc2626" />
        </g>
        {/* 頭 */}
        <g className="pcw-head">
          <path
            d="M70 18 C46 18 36 36 38 56 L102 56 C104 36 94 18 70 18 Z"
            fill={`url(#${hair})`}
          />
          <ellipse cx="70" cy="56" rx="27" ry="24" fill="#fde7d9" />
          {/* 前髪 */}
          <path
            d="M41 56 C38 30 54 20 70 20 C88 20 102 30 99 56 C96 48 92 44 88 42 C86 48 82 50 78 50 C78 44 74 40 72 38 C70 44 64 48 58 48 C60 44 60 40 58 38 C54 44 48 50 41 56 Z"
            fill="#1f4a72"
          />
          <path
            d="M56 24 C52 32 52 40 55 47 C58 40 60 32 64 24 Z"
            fill="#fb923c"
          />
          <path
            d="M44 50 C42 60 42 70 46 80 C47 70 48 60 50 52 Z"
            fill="#1f4a72"
          />
          <path
            d="M96 50 C98 60 98 70 94 80 C93 70 92 60 90 52 Z"
            fill="#1f4a72"
          />
          {/* アホ毛 */}
          <path
            className="pcw-ahoge"
            d="M70 21 C66 10 72 4 80 6 C74 8 72 13 73 21"
            fill="#1f4a72"
          />
          {/* 目 */}
          <g className="pcw-eyes">
            <ellipse cx="58" cy="60" rx="6" ry="7.5" fill={`url(#${eye})`} />
            <ellipse cx="82" cy="60" rx="6" ry="7.5" fill={`url(#${eye})`} />
            <ellipse cx="58" cy="62" rx="3" ry="4" fill="#102a5c" />
            <ellipse cx="82" cy="62" rx="3" ry="4" fill="#102a5c" />
            <circle cx="60" cy="57" r="2.4" fill="#fff" />
            <circle cx="84" cy="57" r="2.4" fill="#fff" />
            <circle cx="56.5" cy="64" r="1.1" fill="#fff" />
            <circle cx="80.5" cy="64" r="1.1" fill="#fff" />
            <path
              d="M53 50.5 Q58 48.5 63 50 M77 50 Q82 48.5 87 50.5"
              stroke="#334155"
              strokeWidth="1.1"
              fill="none"
              strokeLinecap="round"
            />
          </g>
          <ellipse
            cx="50"
            cy="70"
            rx="4.5"
            ry="2.6"
            fill="#fb7185"
            opacity="0.35"
          />
          <ellipse
            cx="90"
            cy="70"
            rx="4.5"
            ry="2.6"
            fill="#fb7185"
            opacity="0.35"
          />
          <path
            d="M66 70 Q70 74 74 70"
            stroke="#b45309"
            strokeWidth="1.6"
            fill="#f87171"
            strokeLinecap="round"
          />
        </g>
        {/* 手前の腕と買い物袋 */}
        <g className="pcw-arm pcw-arm-f">
          <rect
            x="47"
            y="80"
            width="7"
            height="18"
            rx="3.5"
            fill="#ffffff"
            stroke="#cbd5e1"
            strokeWidth="0.8"
          />
          <rect x="47" y="93" width="7" height="3" fill="#f97316" />
          <circle cx="50.5" cy="99" r="3.6" fill="#fde2d2" />
          <g className="pcw-bag">
            <path
              d="M45 101 Q50.5 94 56 101"
              stroke="#0369a1"
              strokeWidth="1.6"
              fill="none"
            />
            <rect
              x="42"
              y="100"
              width="17"
              height="15"
              rx="2.5"
              fill="#38bdf8"
            />
            <circle
              cx="50.5"
              cy="107.5"
              r="3.6"
              fill="#fde047"
              stroke="#ca8a04"
              strokeWidth="1"
            />
          </g>
        </g>
      </g>
    </svg>
  )
}

/** ぴくたーちゃんと「読み込み中…」などの一言（画面のまん中に出す読み込み表示） */
export function MarketLoading(props: {
  label?: string
  size?: number
  className?: string
}) {
  const { t } = useLingui()
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-1 py-10 text-center",
        props.className,
      )}
    >
      <PictorChanWalking size={props.size ?? 120} />
      <p className="text-muted-foreground text-sm">
        {props.label ?? t`読み込み中…`}
      </p>
    </div>
  )
}
