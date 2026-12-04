import { expect, test } from "bun:test"
import { fireEvent, render, screen } from "@testing-library/react"
import {
  columnStopLeft,
  GenerationThumbnailColumnsButtons,
} from "../generation-thumbnail-columns-buttons"

test("スマホではバーと目盛りを出さず、PC だけ出す", () => {
  render(
    <GenerationThumbnailColumnsButtons
      thumbnailSize={9}
      setThumbnailSize={() => {}}
    />,
  )
  const slider = screen.getAllByTestId("thumbnail-columns-slider").at(-1)
  expect(slider?.className.split(" ")).toContain("hidden")
  expect(slider?.className.split(" ")).toContain("md:flex")
})

test("スマホでは列数ボタンを縮めない（▶ が右のボタンの下に隠れないように）", () => {
  render(
    <GenerationThumbnailColumnsButtons
      thumbnailSize={9}
      setThumbnailSize={() => {}}
    />,
  )
  const root = screen.getAllByTestId("thumbnail-columns").at(-1) as HTMLElement
  expect(root.className.split(" ")).toContain("shrink-0")
  expect(root.className.split(" ")).not.toContain("min-w-0")
  const next = screen.getAllByRole("button", { name: "列を増やす" }).at(-1)
  expect(next?.hasAttribute("disabled")).toBe(false)
})

test("つまみに今の列数を出し、目盛りの数字を押すとその列数になる（バーと同じ向き）", () => {
  const sizes: number[] = []
  render(
    <GenerationThumbnailColumnsButtons
      thumbnailSize={7}
      setThumbnailSize={(v) => sizes.push(v)}
    />,
  )
  // thumbnailSize 7 = 3 列
  const thumb = screen.getAllByRole("slider").at(-1) as HTMLElement
  expect(thumb.textContent).toBe("3")
  expect(thumb.getAttribute("aria-valuenow")).toBe("3")
  const five = screen
    .getAllByRole("button", { name: "5" })
    .at(-1) as HTMLElement
  fireEvent.click(five)
  // 5 列 = thumbnailSize 5
  expect(sizes.at(-1)).toBe(5)
  const next = screen
    .getAllByRole("button", { name: "列を増やす" })
    .at(-1) as HTMLElement
  fireEvent.click(next)
  // 3 列 → 4 列 = thumbnailSize 6
  expect(sizes.at(-1)).toBe(6)
})

test("目盛りの位置はつまみの中心と同じ（両端はつまみの半分だけ内側）", () => {
  expect(columnStopLeft(1)).toBe("calc(0% + 9px)")
  expect(columnStopLeft(9)).toBe("calc(100% + -9px)")
  expect(columnStopLeft(5)).toBe("calc(50% + 0px)")
})

test("スマホ: 列数のボタンを押すと、大きなバーと 1〜9 の数字のパネルが開き、数字で列数を変えられる", async () => {
  const sizes: number[] = []
  render(
    <GenerationThumbnailColumnsButtons
      thumbnailSize={8}
      setThumbnailSize={(v) => sizes.push(v)}
    />,
  )
  const trigger = screen
    .getAllByTestId("thumbnail-columns-mobile-trigger")
    .at(-1) as HTMLElement
  expect(trigger.className.split(" ")).toContain("md:hidden")
  expect(trigger.textContent).toContain("2")
  fireEvent.click(trigger)
  const panel = await screen.findByTestId("thumbnail-columns-panel")
  const thumb = panel.querySelector('[role="slider"]') as HTMLElement
  expect(thumb.textContent).toBe("2")
  const six = [...panel.querySelectorAll("button")].find(
    (b) => b.textContent === "6",
  ) as HTMLElement
  fireEvent.click(six)
  // 6 列 = thumbnailSize 4
  expect(sizes.at(-1)).toBe(4)
})

test("スマホのパネルの目盛りは大きいつまみに合わせて内側に寄せる", () => {
  expect(columnStopLeft(1, 32)).toBe("calc(0% + 16px)")
  expect(columnStopLeft(9, 32)).toBe("calc(100% + -16px)")
})
