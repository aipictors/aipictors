import { expect, test } from "bun:test"
import { withTransparentBackgroundPrompt } from "~/routes/($lang).generation._index/utils/transparent-background-prompt"

test("オフのときはそのまま", () => {
  expect(withTransparentBackgroundPrompt("1girl", false)).toBe("1girl")
  expect(withTransparentBackgroundPrompt("1girl", undefined)).toBe("1girl")
})

test("オンのときは終わりに背景の補助を足す", () => {
  expect(withTransparentBackgroundPrompt("1girl, smile", true)).toBe(
    "1girl, smile, simple background, white background",
  )
  expect(withTransparentBackgroundPrompt("1girl,", true)).toBe(
    "1girl, simple background, white background",
  )
  expect(withTransparentBackgroundPrompt("", true)).toBe(
    "simple background, white background",
  )
})

test("すでに背景を指定しているときは足さない", () => {
  expect(withTransparentBackgroundPrompt("1girl, white background", true)).toBe(
    "1girl, white background",
  )
})
