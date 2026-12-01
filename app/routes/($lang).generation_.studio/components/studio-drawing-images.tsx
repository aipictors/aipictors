import { useRef } from "react"
import type { StudioFrameRect } from "~/routes/($lang).generation_.studio/components/studio-engine.client"
import {
  imageBox,
  normalizeAngle,
  resizeFromCorner,
} from "~/routes/($lang).generation_.studio/utils/studio-drawing"
import type { StudioDrawingImage } from "~/routes/($lang).generation_.studio/utils/studio-state"

type Props = {
  frame: StudioFrameRect
  images: StudioDrawingImage[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onChange: (image: StudioDrawingImage) => void
}

type Drag =
  | { mode: "move"; start: { x: number; y: number }; image: StudioDrawingImage }
  | { mode: "corner"; corner: number; image: StudioDrawingImage }
  | { mode: "rotate"; image: StudioDrawingImage }

const cornerStyles = [
  "-left-2 -top-2 cursor-nwse-resize",
  "-right-2 -top-2 cursor-nesw-resize",
  "-right-2 -bottom-2 cursor-nwse-resize",
  "-left-2 -bottom-2 cursor-nesw-resize",
]

/**
 * 差し込んだ写真を動かす枠（選んでいる描画レイヤーの写真だけ）。
 * 本体ドラッグで移動、四隅で拡大縮小（既定は比率維持・Shift で自由）、上の丸で回転、スマホは 2 本指で拡縮と回転
 */
export function StudioDrawingImages(props: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const pinchRef = useRef<{
    distance: number
    angle: number
    image: StudioDrawingImage
  } | null>(null)

  const toLocal = (event: { clientX: number; clientY: number }) => {
    const rect = rootRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return {
      x: event.clientX - rect.left - props.frame.left,
      y: event.clientY - rect.top - props.frame.top,
    }
  }

  const pinchState = (image: StudioDrawingImage) => {
    const [a, b] = [...pointersRef.current.values()]
    return {
      distance: Math.hypot(b.x - a.x, b.y - a.y),
      angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
      image,
    }
  }

  const handleMove = (event: React.PointerEvent, image: StudioDrawingImage) => {
    if (!pointersRef.current.has(event.pointerId)) return
    pointersRef.current.set(event.pointerId, toLocal(event))
    if (pointersRef.current.size >= 2 && pinchRef.current) {
      const now = pinchState(image)
      const base = pinchRef.current
      props.onChange({
        ...base.image,
        width: Math.max(
          0.02,
          base.image.width * (now.distance / base.distance),
        ),
        rotation: normalizeAngle(base.image.rotation + now.angle - base.angle),
      })
      return
    }
    const drag = dragRef.current
    if (drag === null) return
    const point = toLocal(event)
    const { width, height } = props.frame
    if (drag.mode === "move") {
      props.onChange({
        ...drag.image,
        x: drag.image.x + (point.x - drag.start.x) / width,
        y: drag.image.y + (point.y - drag.start.y) / height,
      })
    } else if (drag.mode === "corner") {
      props.onChange(
        resizeFromCorner(drag.image, drag.corner, point, width, height, {
          keepRatio: !event.shiftKey,
        }),
      )
    } else {
      const box = imageBox(drag.image, width, height)
      const angle =
        (Math.atan2(point.y - box.cy, point.x - box.cx) * 180) / Math.PI + 90
      // Shift で 15 度ごと
      props.onChange({
        ...drag.image,
        rotation: normalizeAngle(
          event.shiftKey ? Math.round(angle / 15) * 15 : angle,
        ),
      })
    }
  }

  const begin = (
    event: React.PointerEvent,
    image: StudioDrawingImage,
    drag: Drag,
  ) => {
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    pointersRef.current.set(event.pointerId, toLocal(event))
    if (pointersRef.current.size >= 2) {
      pinchRef.current = pinchState(image)
      dragRef.current = null
      return
    }
    dragRef.current = drag
  }

  const end = (event: React.PointerEvent) => {
    pointersRef.current.delete(event.pointerId)
    if (pointersRef.current.size < 2) pinchRef.current = null
    if (pointersRef.current.size === 0) dragRef.current = null
  }

  return (
    <div
      ref={rootRef}
      className="pointer-events-none absolute inset-0 z-[5]"
      data-testid="studio-drawing-images"
    >
      {props.images.map((image) => {
        const box = imageBox(image, props.frame.width, props.frame.height)
        const isSelected = image.id === props.selectedId
        const pointerHandlers = {
          onPointerMove: (event: React.PointerEvent) =>
            handleMove(event, image),
          onPointerUp: end,
          onPointerCancel: end,
        }
        return (
          <div
            key={image.id}
            data-testid="studio-drawing-image"
            data-image-id={image.id}
            className="pointer-events-auto absolute touch-none"
            style={{
              left: props.frame.left + box.cx - box.w / 2,
              top: props.frame.top + box.cy - box.h / 2,
              width: box.w,
              height: box.h,
              transform: `rotate(${image.rotation}deg)`,
              outline: isSelected ? "2px solid rgb(217 70 239)" : undefined,
              cursor: "move",
            }}
            onPointerDown={(event) => {
              props.onSelect(image.id)
              // 選びたての写真は、このときの値から動かす
              begin(event, image, {
                mode: "move",
                start: toLocal(event),
                image,
              })
            }}
            {...pointerHandlers}
          >
            {isSelected && (
              <>
                {cornerStyles.map((style, corner) => (
                  <span
                    key={style}
                    data-testid={`studio-image-corner-${corner}`}
                    className={`absolute size-4 touch-none rounded-full border-2 border-fuchsia-500 bg-white ${style}`}
                    onPointerDown={(event) =>
                      begin(event, image, { mode: "corner", corner, image })
                    }
                    {...pointerHandlers}
                  />
                ))}
                <span
                  className="absolute -top-8 left-1/2 h-8 w-px -translate-x-1/2 bg-fuchsia-500"
                  aria-hidden
                />
                <span
                  data-testid="studio-image-rotate"
                  className="absolute -top-11 left-1/2 size-5 -translate-x-1/2 cursor-grab touch-none rounded-full border-2 border-fuchsia-500 bg-white"
                  onPointerDown={(event) =>
                    begin(event, image, { mode: "rotate", image })
                  }
                  {...pointerHandlers}
                />
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}
