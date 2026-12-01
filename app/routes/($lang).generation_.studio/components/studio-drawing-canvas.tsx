import { useEffect, useRef, useState } from "react"
import type { StudioFrameRect } from "~/routes/($lang).generation_.studio/components/studio-engine.client"
import {
  appendStrokePoint,
  drawDrawingLayer,
  preloadDrawingImages,
} from "~/routes/($lang).generation_.studio/utils/studio-drawing"
import type {
  StudioDrawingLayer,
  StudioStroke,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

type CanvasProps = {
  layer: StudioDrawingLayer
  frame: StudioFrameRect
  /** 描いている途中の線（まだレイヤーに入れていない） */
  draft?: StudioStroke | null
}

/**
 * 描画レイヤー 1 枚（生成の枠の上に重ねる）
 */
export function StudioDrawingCanvas(props: CanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let isCancelled = false
    const run = async () => {
      await preloadDrawingImages([props.layer])
      const canvas = canvasRef.current
      if (isCancelled || canvas === null) return
      const ratio = Math.min(window.devicePixelRatio, 2)
      canvas.width = Math.max(1, Math.round(props.frame.width * ratio))
      canvas.height = Math.max(1, Math.round(props.frame.height * ratio))
      const ctx = canvas.getContext("2d")
      if (ctx === null) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      drawDrawingLayer(
        ctx,
        canvas.width,
        canvas.height,
        props.layer,
        props.draft ? [props.draft] : [],
      )
    }
    void run()
    return () => {
      isCancelled = true
    }
  }, [
    props.layer.strokes,
    props.layer.images,
    props.draft,
    props.frame.width,
    props.frame.height,
  ])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute"
      style={{
        left: props.frame.left,
        top: props.frame.top,
        width: props.frame.width,
        height: props.frame.height,
        opacity: props.layer.opacity,
        mixBlendMode:
          props.layer.blend === "normal" ? undefined : props.layer.blend,
      }}
    />
  )
}

type InputProps = {
  frame: StudioFrameRect
  tool: "pen" | "eraser"
  color: string
  /** 太さ（枠の短い辺に対する割合） */
  width: number
  onDraft: (stroke: StudioStroke | null) => void
  onStroke: (stroke: StudioStroke) => void
}

/**
 * 描くときに指・ペンを受け取る面（3D の画面の上にかぶせる）。描いている間はカメラを動かさない（線は枠に重ねるので）
 */
export function StudioDrawingInput(props: InputProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [stroke, setStroke] = useState<StudioStroke | null>(null)
  const pointerIdRef = useRef<number | null>(null)

  const toPoint = (event: React.PointerEvent) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return null
    return {
      x: (event.clientX - rect.left - props.frame.left) / props.frame.width,
      y: (event.clientY - rect.top - props.frame.top) / props.frame.height,
    }
  }

  const finish = () => {
    if (stroke !== null && stroke.points.length >= 2) props.onStroke(stroke)
    setStroke(null)
    props.onDraft(null)
    pointerIdRef.current = null
  }

  return (
    <div
      ref={ref}
      className="absolute inset-0 touch-none"
      style={{ cursor: props.tool === "pen" ? "crosshair" : "cell" }}
      onPointerDown={(event) => {
        if (pointerIdRef.current !== null) {
          // 2 本目の指が来たら、描いている線をやめる（ピンチと間違えて描かないように）
          setStroke(null)
          props.onDraft(null)
          pointerIdRef.current = null
          return
        }
        const point = toPoint(event)
        if (point === null) return
        event.currentTarget.setPointerCapture(event.pointerId)
        pointerIdRef.current = event.pointerId
        const next: StudioStroke = {
          tool: props.tool,
          color: props.color,
          width: props.width,
          points: [point.x, point.y],
        }
        setStroke(next)
        props.onDraft(next)
      }}
      onPointerMove={(event) => {
        if (event.pointerId !== pointerIdRef.current || stroke === null) return
        const point = toPoint(event)
        if (point === null) return
        const points = appendStrokePoint(stroke.points, point.x, point.y)
        if (points === stroke.points) return
        const next = { ...stroke, points }
        setStroke(next)
        props.onDraft(next)
      }}
      onPointerUp={(event) => {
        if (event.pointerId === pointerIdRef.current) finish()
      }}
      onPointerCancel={() => {
        setStroke(null)
        props.onDraft(null)
        pointerIdRef.current = null
      }}
    />
  )
}
