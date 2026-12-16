import { shouldWaitForInteraction, toDeferredModuleScript } from "./defer-hydration"

test("閲覧ページだけ操作まで hydration を待つ", () => {
  for (const path of ["/posts", "/novels", "/notes", "/en/novels", "/stickers", "/stickers/88052", "/", "/en", "/home", "/en/home", "/r/home", "/posts/818842", "/tags/%E7%8C%AB", "/rankings", "/users/admin", "/search", "/themes", "/themes/2026/10/28", "/r/tags/a", "/new-works", "/ai-rankings", "/models/GeminiNanoBanana"]) {
    expect(shouldWaitForInteraction(path)).toBe(true)
  }
  for (const path of ["/stickers/search/猫", "/stickers/download", "/generation", "/settings/account", "/new/image", "/posts/1/edit", "/admin/works", "/my", "/events/x", "/models/upload", "/models/library", "/models/u/1"]) {
    expect(shouldWaitForInteraction(path)).toBe(false)
  }
})

test("待つときだけ操作待ちの処理が入る", () => {
  expect(toDeferredModuleScript("x", { waitForInteraction: true })).toContain("pointerdown")
  expect(toDeferredModuleScript("x")).not.toContain("pointerdown")
})


test("データを外したページは hydration の前にデータを読み込む", () => {
  const script = toDeferredModuleScript("x", {
    waitForInteraction: true,
    contextToken: "abc",
  })
  expect(script).toContain('fetch("/__ctx/abc?p="')
  expect(script.indexOf("/__ctx/abc")).toBeLessThan(script.indexOf("await import("))
})

test("本体の JS が読めなければ 1 回だけ読み込み直す（印は CHUNK_RELOAD_SCRIPT と共有）", () => {
  const script = toDeferredModuleScript("x")
  const importAt = script.indexOf("await import(")
  expect(importAt).toBeGreaterThan(-1)
  const after = script.slice(importAt)
  expect(after).toContain(".catch(")
  expect(after).toContain('sessionStorage.getItem("aipictors-chunk-reload")')
  expect(after).toContain("location.reload()")
  expect(after).toContain("__aipictorsLeaving")
})
