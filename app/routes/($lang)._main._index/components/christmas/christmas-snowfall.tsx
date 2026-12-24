import { useEffect, useRef } from "react"

type Flake = {
  x: number
  y: number
  radius: number
  speed: number
  drift: number
  phase: number
  opacity: number
}

/**
 * 画面全体に降る雪（クリスマスのトップ）。押せる部分の邪魔をしないように pointer-events は無し。
 * 動きを減らす設定の人には出さない。タブが裏にある間は止める
 */
export function ChristmasSnowfall(props: { isEnabled: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!props.isEnabled) return
    const canvas = canvasRef.current
    if (!canvas) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const context = canvas.getContext("2d")
    if (!context) return

    let width = 0
    let height = 0
    let flakes: Flake[] = []
    let frame = 0
    let lastTime = performance.now()

    const createFlake = (isInitial: boolean): Flake => {
      // 奥（小さく遅い）〜手前（大きく速い）の 3 段
      const depth = Math.random()
      const radius =
        depth < 0.6
          ? 0.8 + Math.random() * 1.2
          : depth < 0.9
            ? 2 + Math.random() * 1.2
            : 3.2 + Math.random() * 1.6
      return {
        x: Math.random() * width,
        y: isInitial ? Math.random() * height : -10,
        radius,
        speed: 18 + radius * 14 + Math.random() * 10,
        drift: 10 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.45 + Math.min(0.5, radius / 9) + Math.random() * 0.1,
      }
    }

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * ratio)
      canvas.height = Math.floor(height * ratio)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      // 画面の広さに合わせた数（スマホ 約 60、PC 最大 160）
      const count = Math.min(
        160,
        Math.max(50, Math.round((width * height) / 9000)),
      )
      flakes = Array.from(
        { length: count },
        (_, index) => flakes[index] ?? createFlake(true),
      )
    }

    const draw = (time: number) => {
      const delta = Math.min(0.05, (time - lastTime) / 1000)
      lastTime = time
      context.clearRect(0, 0, width, height)
      for (let index = 0; index < flakes.length; index++) {
        const flake = flakes[index]
        flake.phase += delta * 0.9
        flake.y += flake.speed * delta
        flake.x += Math.sin(flake.phase) * flake.drift * delta
        if (flake.y > height + 10 || flake.x < -20 || flake.x > width + 20) {
          flakes[index] = createFlake(false)
          continue
        }
        // 白い背景でも見えるように、ふちを薄い青で縁取る
        context.beginPath()
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2)
        context.fillStyle = `rgba(255,255,255,${flake.opacity})`
        context.fill()
        context.strokeStyle = `rgba(140,168,212,${flake.opacity * 0.55})`
        context.lineWidth = 0.7
        context.stroke()
      }
      frame = requestAnimationFrame(draw)
    }

    const handleVisibility = () => {
      cancelAnimationFrame(frame)
      if (document.visibilityState === "visible") {
        lastTime = performance.now()
        frame = requestAnimationFrame(draw)
      }
    }

    resize()
    frame = requestAnimationFrame(draw)
    window.addEventListener("resize", resize)
    document.addEventListener("visibilitychange", handleVisibility)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", resize)
      document.removeEventListener("visibilitychange", handleVisibility)
      context.clearRect(0, 0, width, height)
    }
  }, [props.isEnabled])

  if (!props.isEnabled) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40"
    />
  )
}
