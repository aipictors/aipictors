import { useEffect, useRef } from "react"
import { newYearSound } from "~/components/new-year/new-year-sound"

type Rocket = { x: number; y: number; vy: number; top: number; hue: number }
type Spark = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  decay: number
  hue: number
  size: number
}

const MAX_SPARKS = 900

/** 花火（canvas）。動きを減らす設定の人には呼び出し側で出さない */
export function NewYearFireworks() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const g = canvas?.getContext("2d")
    if (!canvas || !g) return

    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    let width = 0
    let height = 0
    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * ratio
      canvas.height = height * ratio
      g.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    resize()
    window.addEventListener("resize", resize)

    const rockets: Rocket[] = []
    let sparks: Spark[] = []
    let nextLaunch = 0
    let previous = performance.now()
    let frame = 0

    const launch = () => {
      const top = height * (0.12 + Math.random() * 0.33)
      rockets.push({
        x: width * (0.1 + Math.random() * 0.8),
        y: height,
        vy: -(height - top) / 0.9,
        top,
        hue: Math.random() * 360,
      })
    }

    const explode = (rocket: Rocket) => {
      newYearSound.burst()
      const count = Math.min(90, MAX_SPARKS - sparks.length)
      const power = Math.min(width, height) * (0.25 + Math.random() * 0.2)
      const isRing = Math.random() < 0.3
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count
        const speed = power * (isRing ? 1 : 0.25 + Math.random() * 0.85)
        sparks.push({
          x: rocket.x,
          y: rocket.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          decay: 0.45 + Math.random() * 0.35,
          hue: rocket.hue + (Math.random() < 0.25 ? 45 : 0),
          size: 1.4 + Math.random() * 1.6,
        })
      }
    }

    const draw = (now: number) => {
      const dt = Math.min((now - previous) / 1000, 0.05)
      previous = now
      // 尾を引くように、前の絵を少しずつ消す
      g.globalCompositeOperation = "destination-out"
      g.fillStyle = "rgba(0,0,0,0.16)"
      g.fillRect(0, 0, width, height)
      g.globalCompositeOperation = "lighter"

      if (now >= nextLaunch) {
        launch()
        if (Math.random() < 0.45) launch()
        nextLaunch = now + 350 + Math.random() * 450
      }
      for (let i = rockets.length - 1; i >= 0; i--) {
        const rocket = rockets[i]
        rocket.y += rocket.vy * dt
        g.fillStyle = `hsl(${rocket.hue} 100% 80%)`
        g.fillRect(rocket.x - 1, rocket.y, 2, 8)
        if (rocket.y <= rocket.top) {
          explode(rocket)
          rockets.splice(i, 1)
        }
      }
      for (const spark of sparks) {
        const drag = 0.2 ** dt
        spark.vx *= drag
        spark.vy = spark.vy * drag + 60 * dt
        spark.x += spark.vx * dt
        spark.y += spark.vy * dt
        spark.life -= spark.decay * dt
        g.globalAlpha = Math.max(spark.life, 0)
        g.fillStyle = `hsl(${spark.hue} 100% ${55 + spark.life * 25}%)`
        g.beginPath()
        g.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2)
        g.fill()
      }
      g.globalAlpha = 1
      sparks = sparks.filter((spark) => spark.life > 0)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", resize)
    }
  }, [])

  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />
}
