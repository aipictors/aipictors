import { expect, test } from "bun:test"
import { fireEvent, render, screen } from "@testing-library/react"
import { ModelLibraryAddDialog } from "../model-library-add-dialog"

const base = {
  isOpen: true,
  onOpenChange: () => {},
  isLoggedIn: true,
  usage: null,
  isLimitFull: false,
  onFiles: () => {},
  onUrl: () => {},
  onShowUpgrade: () => {},
}

test("ファイルの input は display:none にせず、ラベルで包む（iPhone でもタップで選べる）", () => {
  render(<ModelLibraryAddDialog {...base} />)
  const input = screen.getByTestId("model-add-file-input")
  expect(input.className.split(" ")).toContain("sr-only")
  expect(input.className.split(" ")).not.toContain("hidden")
  expect(input.closest("label")).not.toBeNull()
})

test("ファイルを選ぶと onFiles に渡す", () => {
  const got: File[][] = []
  render(<ModelLibraryAddDialog {...base} onFiles={(f) => got.push(f)} />)
  const input = screen.getByTestId("model-add-file-input") as HTMLInputElement
  const file = new File(["x"], "a.safetensors")
  fireEvent.change(input, { target: { files: [file] } })
  expect(got.at(-1)?.[0]?.name).toBe("a.safetensors")
})

test("Civitai の URL だけ「追加」でき、onUrl に渡す", () => {
  const urls: string[] = []
  render(<ModelLibraryAddDialog {...base} onUrl={(u) => urls.push(u)} />)
  const input = screen.getByTestId("model-add-url")
  const add = screen.getByRole("button", { name: "追加" })
  fireEvent.change(input, { target: { value: "https://example.com/x" } })
  expect(add.hasAttribute("disabled")).toBe(true)
  fireEvent.change(input, {
    target: { value: "https://civitai.com/models/12345/abc" },
  })
  expect(add.hasAttribute("disabled")).toBe(false)
  fireEvent.click(add)
  expect(urls.at(-1)).toBe("https://civitai.com/models/12345/abc")
})

test("容量を使い切っているときは、何も起きないのではなくプランの案内を出す", () => {
  let shown = false
  render(
    <ModelLibraryAddDialog
      {...base}
      isLimitFull
      onShowUpgrade={() => {
        shown = true
      }}
    />,
  )
  expect(screen.queryByTestId("model-add-dropzone")).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: /プランを見る/ }))
  expect(shown).toBe(true)
})
