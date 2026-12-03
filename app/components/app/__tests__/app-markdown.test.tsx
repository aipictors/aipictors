import { afterEach, expect, test } from "bun:test"
import { cleanup, render } from "@testing-library/react"
import { AppMarkdown } from "~/components/app/app-markdown"

afterEach(cleanup)

const TABLE_MARKDOWN = "| 種類 | どう変わる？ |\n|---|---|\n| カラー | 描き込みが増える |"

test("表を表として出す（breaks を渡しても gfm が切れない）", () => {
  const { container } = render(
    <AppMarkdown breaks>{TABLE_MARKDOWN}</AppMarkdown>,
  )
  expect(container.querySelector("table")).not.toBeNull()
  expect(container.querySelectorAll("td").length).toBe(2)
  expect(container.textContent).not.toContain("|---|")
})

test("breaks を渡さないときも表を出す", () => {
  const { container } = render(<AppMarkdown>{TABLE_MARKDOWN}</AppMarkdown>)
  expect(container.querySelector("table")).not.toBeNull()
})

test("breaks のときは 1 回の改行で改行する", () => {
  const { container } = render(<AppMarkdown breaks>{"一行目\n二行目"}</AppMarkdown>)
  expect(container.querySelector("br")).not.toBeNull()
})
