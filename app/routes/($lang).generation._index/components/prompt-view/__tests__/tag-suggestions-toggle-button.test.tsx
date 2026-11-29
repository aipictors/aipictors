import { expect, test } from "bun:test"
import { fireEvent, render } from "@testing-library/react"
import { TAG_SUGGESTIONS_STORAGE_KEY } from "~/routes/($lang).generation._index/components/prompt-view/prompt-tag-textarea"
import { TagSuggestionsToggleButton } from "~/routes/($lang).generation._index/components/prompt-view/tag-suggestions-toggle-button"

test("候補の「オフにする」で消したタグ候補を、スマホのボタンで戻せる", () => {
  window.localStorage.setItem(TAG_SUGGESTIONS_STORAGE_KEY, "false")
  const view = render(<TagSuggestionsToggleButton label="タグ候補" />)
  const button = view.getByRole("button", { name: "タグ候補" })
  expect(button.getAttribute("aria-pressed")).toBe("false")

  fireEvent.click(button)

  expect(button.getAttribute("aria-pressed")).toBe("true")
  expect(window.localStorage.getItem(TAG_SUGGESTIONS_STORAGE_KEY)).toBe("true")
  view.unmount()
  window.localStorage.removeItem(TAG_SUGGESTIONS_STORAGE_KEY)
})
