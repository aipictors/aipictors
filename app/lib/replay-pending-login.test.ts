import { expect, test } from "bun:test"
import { toDeferredModuleScript } from "./defer-hydration"
import { replayPendingLogin } from "./replay-pending-click"

const fakeWin = (pending?: { href: string; at: number }) => {
  const win = {
    __aipictorsPendingLogin: pending,
    location: { href: "https://www.aipictors.com/" },
    setTimeout: (fn: () => void) => {
      win.queued.push(fn)
      return 0
    },
    queued: [] as (() => void)[],
  }
  return win
}

test("準備前に押したログインは、ヘッダーのログインボタンが出たら押してダイアログを開く", () => {
  let clicked = 0
  const doc = {
    querySelector: () => ({
      click: () => {
        clicked += 1
      },
    }),
  } as unknown as Document
  const win = fakeWin({ href: "https://www.aipictors.com/login", at: 1 })
  expect(replayPendingLogin(doc, win as unknown as Window)).toBe(true)
  expect(clicked).toBe(1)
  expect(win.location.href).toBe("https://www.aipictors.com/")
  expect(win.__aipictorsPendingLogin).toBeUndefined()
})

test("押していなければ何もしない", () => {
  const doc = { querySelector: () => null } as unknown as Document
  expect(replayPendingLogin(doc, fakeWin() as unknown as Window)).toBe(false)
})

test("閲覧ページの読み込みの書き換えに、準備前のログインを覚える処理が入る", () => {
  const script = toDeferredModuleScript("window.__remixRouteModules={}", {
    waitForInteraction: true,
  })
  expect(script).toContain("a[data-login-link]")
  expect(script).toContain("__aipictorsPendingLogin")
})
