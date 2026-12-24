import { useLingui } from "@lingui/react/macro"
import { SnowflakeIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { CHRISTMAS } from "~/lib/seasonal/christmas"
import { ChristmasSnowfall } from "~/routes/($lang)._main._index/components/christmas/christmas-snowfall"

const snowOffKey = "home-christmas-snow-off"
const introSeenKey = "home-christmas-intro-seen"

/** 「Merry Christmas」の筆記体（Great Vibes, SIL OFL 1.1）。クリスマスの日だけ読む */
const FONT_URL = "/images/events/christmas/great-vibes.woff2"
const FONT_FAMILY = "XmasGreatVibes"

/**
 * フォントを読み終えてから文字を書き始める（読み込み中に別の書体で書き始めない）。
 * 遅いときは 1.5 秒で諦めて、そのまま始める
 */
function useScriptFontReady() {
  const [isReady, setIsReady] = useState(false)
  useEffect(() => {
    let isActive = true
    const done = () => {
      if (isActive) setIsReady(true)
    }
    const timer = window.setTimeout(done, 1500)
    if (typeof FontFace === "undefined") {
      done()
    } else {
      const face = new FontFace(FONT_FAMILY, `url(${FONT_URL}) format("woff2")`)
      face
        .load()
        .then((loaded) => {
          document.fonts.add(loaded)
          done()
        })
        .catch(done)
    }
    return () => {
      isActive = false
      window.clearTimeout(timer)
    }
  }, [])
  return isReady
}

/** 書いている文字の先で光る点（左から右へ動く） */
function PenSparkle(props: { className?: string }) {
  return (
    <span aria-hidden="true" className={`xmas-pen ${props.className ?? ""}`} />
  )
}

/** 四つの角の星（またたく） */
function Twinkle(props: { className: string; delay: string; size?: number }) {
  const size = props.size ?? 10
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      width={size}
      height={size}
      className={`xmas-twinkle absolute ${props.className}`}
      style={{ animationDelay: props.delay }}
    >
      <path
        d="M10 0 L11.6 8.4 L20 10 L11.6 11.6 L10 20 L8.4 11.6 L0 10 L8.4 8.4 Z"
        fill="url(#xmas-gold)"
      />
    </svg>
  )
}

/** 糸で吊るしたオーナメント（ゆっくり揺れる） */
function Ornament(props: {
  className: string
  length: number
  color: "gold" | "crimson" | "emerald"
  size: number
  delay: string
}) {
  const fill =
    props.color === "gold"
      ? "url(#xmas-ball-gold)"
      : props.color === "crimson"
        ? "url(#xmas-ball-crimson)"
        : "url(#xmas-ball-emerald)"
  const height = props.length + props.size + 6
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${props.size + 4} ${height}`}
      width={props.size + 4}
      height={height}
      className={`xmas-swing absolute top-0 ${props.className}`}
      style={{ animationDelay: props.delay }}
    >
      <line
        x1={(props.size + 4) / 2}
        y1={0}
        x2={(props.size + 4) / 2}
        y2={props.length}
        stroke="rgba(230,200,130,0.55)"
        strokeWidth={0.8}
      />
      <rect
        x={(props.size + 4) / 2 - 3}
        y={props.length}
        width={6}
        height={4}
        rx={1}
        fill="#d9b66a"
      />
      <circle
        cx={(props.size + 4) / 2}
        cy={props.length + 4 + props.size / 2}
        r={props.size / 2}
        fill={fill}
      />
      {/* つやの光 */}
      <ellipse
        cx={(props.size + 4) / 2 - props.size * 0.18}
        cy={props.length + 4 + props.size * 0.32}
        rx={props.size * 0.12}
        ry={props.size * 0.08}
        fill="rgba(255,255,255,0.75)"
      />
    </svg>
  )
}

/** 星・オーナメントのグラデーション（ページに 1 つ置いて、各 SVG から参照する） */
function ChristmasSvgDefs() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <defs>
        <linearGradient id="xmas-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff6d5" />
          <stop offset="50%" stopColor="#e8c66d" />
          <stop offset="100%" stopColor="#b8862b" />
        </linearGradient>
        <radialGradient id="xmas-ball-gold" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#fff3c4" />
          <stop offset="45%" stopColor="#d9a93e" />
          <stop offset="100%" stopColor="#7a5414" />
        </radialGradient>
        <radialGradient id="xmas-ball-crimson" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ff8c9a" />
          <stop offset="45%" stopColor="#b3122e" />
          <stop offset="100%" stopColor="#4a0512" />
        </radialGradient>
        <radialGradient id="xmas-ball-emerald" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#9ff0c8" />
          <stop offset="45%" stopColor="#167a52" />
          <stop offset="100%" stopColor="#053322" />
        </radialGradient>
      </defs>
    </svg>
  )
}

/** 金の細い線と、まんなかの小さなひし形（左右に伸びる） */
function GoldRule(props: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`xmas-rule flex items-center justify-center gap-2 ${props.className ?? ""}`}
    >
      <span className="xmas-rule-line h-px w-16 bg-linear-to-l from-[#e8c66d] to-transparent md:w-28" />
      <span className="size-1.5 rotate-45 bg-[#e8c66d] shadow-[0_0_8px_rgba(232,198,109,0.9)]" />
      <span className="xmas-rule-line h-px w-16 bg-linear-to-r from-[#e8c66d] to-transparent md:w-28" />
    </span>
  )
}

/** はじけて広がる金の粒（最初の演出） */
const BURST = Array.from({ length: 28 }, (_, index) => {
  const angle = (index / 28) * Math.PI * 2
  const distance = 120 + ((index * 37) % 90)
  return {
    x: Math.round(Math.cos(angle) * distance * 1.6),
    y: Math.round(Math.sin(angle) * distance),
    delay: `${1.9 + (index % 7) * 0.05}s`,
    size: 2 + (index % 3),
  }
})

/**
 * その日はじめてトップを開いたときに一度だけ出す、全画面の「Merry Christmas」（約 3.5 秒。押すと閉じる）
 */
function ChristmasIntro(props: { isFontReady: boolean }) {
  const { t } = useLingui()
  const [phase, setPhase] = useState<"hidden" | "show" | "leave">("hidden")

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (localStorage.getItem(introSeenKey) === CHRISTMAS.id) return
    localStorage.setItem(introSeenKey, CHRISTMAS.id)
    setPhase("show")
  }, [])

  useEffect(() => {
    if (phase !== "show" || !props.isFontReady) return
    const leave = window.setTimeout(() => setPhase("leave"), 3600)
    return () => window.clearTimeout(leave)
  }, [phase, props.isFontReady])

  useEffect(() => {
    if (phase !== "leave") return
    const hide = window.setTimeout(() => setPhase("hidden"), 900)
    return () => window.clearTimeout(hide)
  }, [phase])

  useEffect(() => {
    if (phase !== "show") return
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPhase("leave")
    }
    window.addEventListener("keydown", close)
    return () => window.removeEventListener("keydown", close)
  }, [phase])

  if (phase === "hidden") return null

  // ページの中の重なり順に左右されないように body の直下に出す（ヘッダーより上）
  return createPortal(
    <div
      role="presentation"
      onClick={() => setPhase("leave")}
      className={`xmas-intro fixed inset-0 z-[1000] flex cursor-pointer flex-col items-center justify-center overflow-hidden ${phase === "leave" ? "xmas-intro-leave" : ""} ${props.isFontReady ? "xmas-go" : ""}`}
    >
      <div className="xmas-intro-glow absolute inset-0" aria-hidden="true" />
      <Twinkle className="top-[18%] left-[14%]" delay="0.4s" size={14} />
      <Twinkle className="top-[26%] right-[16%]" delay="1.1s" size={18} />
      <Twinkle className="bottom-[24%] left-[22%]" delay="1.6s" size={12} />
      <Twinkle className="right-[24%] bottom-[18%]" delay="0.8s" size={10} />
      <div className="relative">
        {BURST.map((particle) => (
          <span
            key={`${particle.x}-${particle.y}`}
            aria-hidden="true"
            className="xmas-burst absolute top-1/2 left-1/2 rounded-full bg-[#ffe9a8]"
            style={
              {
                width: particle.size,
                height: particle.size,
                animationDelay: particle.delay,
                "--x": `${particle.x}px`,
                "--y": `${particle.y}px`,
              } as React.CSSProperties
            }
          />
        ))}
        <span className="relative block">
          <p className="xmas-script xmas-write whitespace-nowrap px-6 text-[64px] leading-[1.25] sm:text-[96px] md:text-[128px]">
            Merry Christmas
          </p>
          <PenSparkle />
        </span>
      </div>
      <GoldRule className="xmas-fade-late mt-1" />
      <p className="xmas-fade-late mt-3 font-serif text-[#f3e3b5] text-[11px] uppercase tracking-[0.45em] md:text-sm">
        Happy Holidays from Aipictors
      </p>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          setPhase("leave")
        }}
        className="absolute right-4 bottom-6 rounded-full border border-white/20 px-3 py-1 text-white/60 text-xs hover:text-white"
      >
        {t`スキップ`}
      </button>
    </div>,
    document.body,
  )
}

/**
 * クリスマスのトップの見出し（濃紺の帯に金の筆記体で「Merry Christmas」を書く演出・吊るしたオーナメント・またたく星）。
 * 雪（画面全体）と、はじめて開いたときの全画面の演出もここで出す。12/25 だけ（app/lib/seasonal/christmas.ts）
 */
export function ChristmasHero() {
  const { t } = useLingui()
  const isFontReady = useScriptFontReady()
  const [isSnowOn, setIsSnowOn] = useState(false)

  useEffect(() => {
    setIsSnowOn(localStorage.getItem(snowOffKey) !== CHRISTMAS.id)
  }, [])

  const toggleSnow = () => {
    const next = !isSnowOn
    setIsSnowOn(next)
    if (next) localStorage.removeItem(snowOffKey)
    else localStorage.setItem(snowOffKey, CHRISTMAS.id)
  }

  return (
    <>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の CSS（中の引用符を HTML の文字に変えると、サーバーとブラウザで中身が食い違う） */}
      <style dangerouslySetInnerHTML={{ __html: CHRISTMAS_CSS }} />
      <ChristmasSvgDefs />
      <ChristmasSnowfall isEnabled={isSnowOn} />
      <ChristmasIntro isFontReady={isFontReady} />
      <section
        aria-label="Merry Christmas"
        className={`xmas-hero relative h-[156px] overflow-hidden rounded-2xl md:h-[196px] ${isFontReady ? "xmas-go" : ""}`}
      >
        {/* 内側の金の細い枠 */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[6px] rounded-xl border border-[#e8c66d]/30"
        />
        {/* 帯の中の雪（ゆっくり降る光の粒） */}
        <span aria-hidden="true" className="xmas-hero-snow absolute inset-0" />
        {/* 吊るしたオーナメント（左右） */}
        <Ornament
          className="left-[4%]"
          length={34}
          color="crimson"
          size={18}
          delay="0s"
        />
        <Ornament
          className="left-[11%] hidden sm:block"
          length={58}
          color="gold"
          size={14}
          delay="0.7s"
        />
        <Ornament
          className="left-[17%] hidden md:block"
          length={22}
          color="emerald"
          size={12}
          delay="1.3s"
        />
        <Ornament
          className="right-[16%] hidden md:block"
          length={26}
          color="emerald"
          size={12}
          delay="0.4s"
        />
        <Ornament
          className="right-[10%] hidden sm:block"
          length={62}
          color="crimson"
          size={15}
          delay="1.1s"
        />
        <Ornament
          className="right-[4%]"
          length={38}
          color="gold"
          size={19}
          delay="0.2s"
        />
        <Twinkle className="top-[22%] left-[26%]" delay="0.3s" />
        <Twinkle className="top-[64%] left-[8%]" delay="1.4s" size={8} />
        <Twinkle className="top-[18%] right-[28%]" delay="0.9s" size={12} />
        <Twinkle className="right-[7%] bottom-[20%]" delay="1.9s" size={8} />

        <div className="relative flex h-full flex-col items-center justify-center pb-6 md:pb-7">
          <span className="relative block">
            <p className="xmas-script xmas-write whitespace-nowrap px-4 text-[50px] leading-[1.2] md:text-[80px]">
              Merry Christmas
            </p>
            <PenSparkle />
          </span>
          <GoldRule className="xmas-fade-late -mt-1" />
          <p className="xmas-fade-late mt-1.5 px-4 text-center text-[#f3e3b5]/90 text-[11px] tracking-[0.08em] md:text-[13px]">
            {t`素敵なクリスマスを。今日はクリスマスの作品をたくさん並べています`}
          </p>
        </div>

        <div className="absolute right-3 bottom-2.5 left-3 flex items-center justify-between gap-2 md:right-4 md:left-4">
          <span className="xmas-fade-late font-serif text-[#e8c66d]/70 text-[10px] uppercase tracking-[0.3em]">
            2026.12.25
          </span>
          <span className="flex items-center gap-1.5">
            <a
              href="#christmas-works"
              className="xmas-fade-late rounded-full border border-[#e8c66d]/45 bg-[#e8c66d]/10 px-2.5 py-0.5 text-[#f6e3a8] text-[11px] transition-colors hover:bg-[#e8c66d]/20"
            >
              {t`クリスマスの作品を見る`}
            </a>
            <button
              type="button"
              onClick={toggleSnow}
              aria-pressed={isSnowOn}
              aria-label={isSnowOn ? t`雪を止める` : t`雪を降らせる`}
              title={isSnowOn ? t`雪を止める` : t`雪を降らせる`}
              className="xmas-fade-late flex size-6 items-center justify-center rounded-full border border-white/20 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              <SnowflakeIcon
                className={`size-3.5 ${isSnowOn ? "" : "opacity-40"}`}
              />
            </button>
          </span>
        </div>
      </section>
    </>
  )
}

const CHRISTMAS_CSS = `
.xmas-hero {
  background:
    radial-gradient(ellipse 60% 90% at 12% 0%, rgba(22, 110, 78, 0.45), transparent 60%),
    radial-gradient(ellipse 55% 90% at 92% 100%, rgba(150, 18, 44, 0.42), transparent 60%),
    radial-gradient(ellipse 40% 60% at 50% 45%, rgba(232, 198, 109, 0.10), transparent 70%),
    linear-gradient(135deg, #071226 0%, #0c1d3a 50%, #050b19 100%);
  box-shadow: 0 10px 30px -12px rgba(5, 11, 25, 0.6), inset 0 1px 0 rgba(255, 240, 200, 0.08);
}
.xmas-script {
  font-family: "${FONT_FAMILY}", "Brush Script MT", cursive;
  font-weight: 400;
  background: linear-gradient(100deg, #b8862b 0%, #f6e7b4 18%, #d9a93e 34%, #fff8de 50%, #c9963a 66%, #f3dc9a 82%, #b8862b 100%);
  background-size: 250% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 2px 10px rgba(232, 198, 109, 0.35));
}
.xmas-write {
  opacity: 0;
  clip-path: inset(-20% 100% -20% 0);
}
.xmas-go .xmas-write {
  animation:
    xmas-write 2.4s cubic-bezier(0.55, 0.1, 0.35, 1) 0.25s forwards,
    xmas-sheen 6s linear 2.6s infinite;
}
.xmas-pen {
  position: absolute;
  top: 50%;
  left: 0;
  width: 10px;
  height: 10px;
  margin: -5px 0 0 -5px;
  border-radius: 9999px;
  background: radial-gradient(circle, #fffbe8 0%, rgba(255, 230, 150, 0.9) 35%, rgba(255, 200, 80, 0) 70%);
  box-shadow: 0 0 18px 6px rgba(255, 220, 130, 0.65);
  opacity: 0;
}
.xmas-go .xmas-pen {
  animation: xmas-pen 2.4s cubic-bezier(0.55, 0.1, 0.35, 1) 0.25s forwards;
}
.xmas-fade-late {
  opacity: 0;
}
.xmas-go .xmas-fade-late {
  animation: xmas-fade-up 0.9s ease-out 2.2s forwards;
}
.xmas-go .xmas-rule-line {
  transform-origin: center;
  animation: xmas-rule 1s ease-out 2.1s both;
}
.xmas-twinkle {
  animation: xmas-twinkle 2.8s ease-in-out infinite;
  filter: drop-shadow(0 0 4px rgba(255, 225, 140, 0.9));
}
.xmas-swing {
  transform-origin: 50% 0;
  animation: xmas-swing 4.5s ease-in-out infinite;
}
.xmas-hero-snow {
  background-image:
    radial-gradient(1.5px 1.5px at 10% 20%, rgba(255,255,255,0.8), transparent),
    radial-gradient(1px 1px at 30% 60%, rgba(255,255,255,0.7), transparent),
    radial-gradient(2px 2px at 55% 30%, rgba(255,255,255,0.6), transparent),
    radial-gradient(1px 1px at 75% 75%, rgba(255,255,255,0.7), transparent),
    radial-gradient(1.5px 1.5px at 90% 40%, rgba(255,255,255,0.8), transparent),
    radial-gradient(1px 1px at 45% 85%, rgba(255,255,255,0.6), transparent);
  background-size: 260px 200px;
  animation: xmas-hero-snow 14s linear infinite;
  opacity: 0.8;
}
.xmas-intro {
  background:
    radial-gradient(ellipse 70% 60% at 50% 48%, rgba(30, 50, 95, 0.9), transparent 75%),
    linear-gradient(180deg, #040915 0%, #08142b 55%, #040915 100%);
  animation: xmas-intro-in 0.6s ease-out both;
}
.xmas-intro-glow {
  background:
    radial-gradient(ellipse 45% 35% at 50% 50%, rgba(232, 198, 109, 0.18), transparent 70%),
    radial-gradient(ellipse 50% 50% at 15% 10%, rgba(22, 110, 78, 0.3), transparent 70%),
    radial-gradient(ellipse 50% 50% at 85% 90%, rgba(150, 18, 44, 0.3), transparent 70%);
}
.xmas-intro-leave {
  animation: xmas-intro-out 0.9s ease-in forwards;
}
.xmas-burst {
  opacity: 0;
  box-shadow: 0 0 8px 2px rgba(255, 225, 140, 0.8);
}
.xmas-go .xmas-burst {
  animation: xmas-burst 1.6s cubic-bezier(0.15, 0.7, 0.3, 1) forwards;
}
@keyframes xmas-write {
  0% { opacity: 1; clip-path: inset(-20% 100% -20% 0); filter: drop-shadow(0 2px 10px rgba(232,198,109,0.35)) blur(3px); }
  70% { filter: drop-shadow(0 2px 10px rgba(232,198,109,0.35)) blur(0); }
  100% { opacity: 1; clip-path: inset(-20% -5% -20% 0); filter: drop-shadow(0 2px 10px rgba(232,198,109,0.35)); }
}
@keyframes xmas-pen {
  0% { left: 2%; opacity: 0; }
  8% { opacity: 1; }
  90% { opacity: 1; }
  100% { left: 98%; opacity: 0; }
}
@keyframes xmas-sheen {
  0% { background-position: 100% 0; }
  100% { background-position: -150% 0; }
}
@keyframes xmas-fade-up {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes xmas-rule {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}
@keyframes xmas-twinkle {
  0%, 100% { opacity: 0.25; transform: scale(0.6) rotate(0deg); }
  50% { opacity: 1; transform: scale(1.15) rotate(45deg); }
}
@keyframes xmas-swing {
  0%, 100% { transform: rotate(-5deg); }
  50% { transform: rotate(5deg); }
}
@keyframes xmas-hero-snow {
  from { background-position: 0 0; }
  to { background-position: 40px 200px; }
}
@keyframes xmas-intro-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes xmas-intro-out {
  0% { opacity: 1; transform: scale(1); }
  100% { opacity: 0; transform: scale(1.04); visibility: hidden; }
}
@keyframes xmas-burst {
  0% { opacity: 0; transform: translate(0, 0) scale(0.4); }
  15% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--x), var(--y)) scale(1); }
}
@media (prefers-reduced-motion: reduce) {
  .xmas-go .xmas-write, .xmas-write { animation: none; opacity: 1; clip-path: none; }
  .xmas-go .xmas-fade-late, .xmas-fade-late { animation: none; opacity: 1; }
  .xmas-pen, .xmas-burst { display: none; }
  .xmas-twinkle, .xmas-swing, .xmas-hero-snow, .xmas-go .xmas-rule-line { animation: none; }
}
`
