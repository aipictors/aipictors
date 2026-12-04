import { expect, test } from "bun:test"
import { render, screen } from "@testing-library/react"
import { GenerationThumbnailColumnsButtons } from "../generation-thumbnail-columns-buttons"

test("スマホではスライダーを出さず、PC だけ出す", () => {
  render(
    <GenerationThumbnailColumnsButtons
      thumbnailSize={9}
      setThumbnailSize={() => {}}
    />,
  )
  const slider = screen
    .getByRole("slider")
    .closest(".color-pink") as HTMLElement
  expect(slider.className).toContain("hidden")
  expect(slider.className).toContain("md:flex")
  expect(slider.className.split(" ")).not.toContain("flex")
})

test("スマホでは列数ボタンを縮めない（▶ が右のボタンの下に隠れないように）", () => {
  render(
    <GenerationThumbnailColumnsButtons
      thumbnailSize={9}
      setThumbnailSize={() => {}}
    />,
  )
  const next = screen.getAllByRole("button", { name: "列を増やす" }).at(-1)
  const root = next?.parentElement?.parentElement as HTMLElement
  expect(root.className.split(" ")).toContain("shrink-0")
  expect(root.className.split(" ")).not.toContain("min-w-0")
  expect(next?.hasAttribute("disabled")).toBe(false)
})
