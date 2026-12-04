import { expect, test } from "bun:test"
import { fireEvent, render, screen } from "@testing-library/react"
import { GenerationConfigNoise } from "../generation-config-noise"

test("ノイズ法のダイアログ: 決定ボタンと効きは下の固定欄、見本だけがスクロールする（スマホで決定ボタンが切れない）", async () => {
  render(
    <GenerationConfigNoise
      value={{ preset: "color", strength: 0.78 }}
      onChange={() => {}}
      isSupported={true}
      hasI2iImage={false}
    />,
  )
  fireEvent.click(screen.getAllByRole("button")[0] as HTMLElement)
  const confirm = await screen.findByTestId("noise-confirm")
  const footer = confirm.parentElement as HTMLElement
  expect(footer.className.split(" ")).toContain("shrink-0")
  const dialog = screen.getByRole("dialog")
  expect(dialog.className.split(" ")).toContain("overflow-hidden")
  // 選んでいるノイズの説明は固定欄に出す
  expect(screen.getByTestId("noise-selected").textContent).toContain("カラー")
})
