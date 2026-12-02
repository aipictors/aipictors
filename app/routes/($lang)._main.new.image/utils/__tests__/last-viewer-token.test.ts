import { expect, test } from "bun:test"
import { toPostToken } from "../last-viewer-token"

test("今の token があればそれを使う", () => {
  expect(
    toPostToken({
      currentToken: "new",
      lastToken: "old",
      isNotLoggedIn: false,
    }),
  ).toBe("new")
})

test("ログイン状態の読み直しで token が空になっても、直前の token を使う", () => {
  expect(
    toPostToken({
      currentToken: undefined,
      lastToken: "old",
      isNotLoggedIn: false,
    }),
  ).toBe("old")
})

test("ログアウトしたら直前の token も使わない", () => {
  expect(
    toPostToken({
      currentToken: undefined,
      lastToken: "old",
      isNotLoggedIn: true,
    }),
  ).toBeNull()
})
