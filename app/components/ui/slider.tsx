import * as React from "react"
import * as SliderPrimitive from "@radix-ui/react-slider"

import { cn } from "~/lib/utils"

/**
 * 指で触ったときに値を変えてよいか。スマホでは、つまみを掴んだときだけ動かす
 * （バーのどこかに触れただけで値が飛ぶと、画面をスワイプしている指が当たって数値が変わってしまう）
 */
export const shouldSliderHandlePointerDown = (event: {
  pointerType: string
  target: EventTarget | null
}) => {
  if (event.pointerType !== "touch") return true
  const target = event.target
  return (
    typeof Element !== "undefined" &&
    target instanceof Element &&
    target.closest('[role="slider"]') !== null
  )
}

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(({ className, "aria-label": ariaLabel, onPointerDown, ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={cn(
      // バーの上から始めた縦のスワイプは画面のスクロールにする（つまみだけ touch-none）
      "relative flex w-full touch-pan-y select-none items-center",
      className,
    )}
    onPointerDown={(event) => {
      onPointerDown?.(event)
      // Radix は preventDefault 済みのイベントでは値を変えない
      if (!shouldSliderHandlePointerDown(event)) event.preventDefault()
    }}
    {...props}
  >
    <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary">
      <SliderPrimitive.Range className="absolute h-full bg-primary" />
    </SliderPrimitive.Track>
    {/* スライダーの名前はつまみ（role="slider"）に付ける。指で掴みやすいよう、見た目より広く触れる */}
    <SliderPrimitive.Thumb
      aria-label={ariaLabel}
      className="relative block size-5 touch-none rounded-full border-2 border-primary bg-background ring-offset-background transition-colors after:absolute after:-inset-3 after:content-[''] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
    />
  </SliderPrimitive.Root>
))
Slider.displayName = SliderPrimitive.Root.displayName

export { Slider }
