import { fireEvent, render } from "@testing-library/react"
import { expect, test } from "bun:test"
import { shouldSliderHandlePointerDown, Slider } from "./slider"

test("指では、つまみを掴んだときだけ値を変える（バーに触れただけでは変えない）", () => {
  const thumb = document.createElement("span")
  thumb.setAttribute("role", "slider")
  const track = document.createElement("span")
  expect(
    shouldSliderHandlePointerDown({ pointerType: "touch", target: thumb }),
  ).toBe(true)
  expect(
    shouldSliderHandlePointerDown({ pointerType: "touch", target: track }),
  ).toBe(false)
  // マウス・ペンは今までどおりバーのクリックで動かせる
  expect(
    shouldSliderHandlePointerDown({ pointerType: "mouse", target: track }),
  ).toBe(true)
  expect(
    shouldSliderHandlePointerDown({ pointerType: "pen", target: track }),
  ).toBe(true)
})

test("スマホでバーに触れても onValueChange は呼ばれない", () => {
  const changes: number[][] = []
  const { container } = render(
    <Slider
      aria-label="サイズ"
      min={0}
      max={100}
      value={[50]}
      onValueChange={(v) => changes.push(v)}
    />,
  )
  const root = container.firstElementChild as HTMLElement
  const track = root.firstElementChild as HTMLElement
  fireEvent.pointerDown(track, {
    pointerType: "touch",
    pointerId: 1,
    clientX: 10,
  })
  expect(changes).toEqual([])
  // 指はブラウザが自動でキャプチャするので、バーから始めたスワイプの動きでも Radix が動かないこと
  track.setPointerCapture = () => {}
  track.hasPointerCapture = () => true
  fireEvent.pointerMove(track, {
    pointerType: "touch",
    pointerId: 1,
    clientX: 90,
  })
  fireEvent.pointerUp(track, {
    pointerType: "touch",
    pointerId: 1,
    clientX: 90,
  })
  expect(changes).toEqual([])
  expect(root.className).toContain("touch-pan-y")
})
