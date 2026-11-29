import { CHUNK_RELOAD_SCRIPT } from "./chunk-reload-script"

type Listener = (event: Record<string, unknown>) => void

/** head のスクリプトを偽の window で動かす */
const setup = () => {
  const listeners = new Map<string, Listener>()
  const storage = new Map<string, string>()
  const win: Record<string, unknown> = {}
  let reloads = 0
  const location = {
    href: "https://www.aipictors.com/posts/2d",
    origin: "https://www.aipictors.com",
    pathname: "/posts/2d",
    search: "",
    reload: () => {
      reloads++
    },
  }
  new Function(
    "window",
    "addEventListener",
    "sessionStorage",
    "location",
    "setTimeout",
    "clearTimeout",
    CHUNK_RELOAD_SCRIPT,
  )(
    win,
    (type: string, fn: Listener) => listeners.set(type, fn),
    {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => storage.set(k, v),
      removeItem: (k: string) => storage.delete(k),
    },
    location,
    () => 0,
    () => {},
  )
  const fire = (type: string, event: Record<string, unknown> = {}) => {
    let prevented = false
    listeners.get(type)?.({
      preventDefault: () => {
        prevented = true
      },
      ...event,
    })
    return prevented
  }
  const anchor = (href: string, attrs: Record<string, string> = {}) => ({
    href,
    target: attrs.target ?? "",
    hasAttribute: (name: string) => name in attrs,
  })
  const click = (a: ReturnType<typeof anchor>, extra = {}) =>
    fire("click", {
      defaultPrevented: false,
      button: 0,
      target: { closest: () => a },
      ...extra,
    })
  return { win, fire, anchor, click, reloads: () => reloads }
}

test("古いチャンクが読めないときは一度だけ読み込み直す", () => {
  const s = setup()
  expect(s.fire("vite:preloadError")).toBe(true)
  expect(s.fire("vite:preloadError")).toBe(false)
  expect(s.reloads()).toBe(1)
})

test("hydration の前にリンクで移動を始めたあとは読み込み直さない（移動が取り消されるため）", () => {
  const s = setup()
  s.click(s.anchor("/posts/827651"))
  expect(s.win.__aipictorsLeaving).toBe(true)
  // 打ち切られた JS のエラーは止めるだけ
  expect(s.fire("vite:preloadError")).toBe(true)
  expect(s.reloads()).toBe(0)
  // 戻るボタンで戻ってきたら、また読み込み直せる
  s.fire("pageshow")
  s.fire("vite:preloadError")
  expect(s.reloads()).toBe(1)
})

test("ページ内で移動するリンク・新しいタブ・ダウンロードは移動として扱わない", () => {
  const s = setup()
  s.click(s.anchor("/posts/1"), { defaultPrevented: true })
  s.click(s.anchor("/posts/1", { target: "_blank" }))
  s.click(s.anchor("/posts/1"), { metaKey: true })
  s.click(s.anchor("/a.png", { download: "" }))
  s.click(s.anchor("#comments"))
  s.click(s.anchor("mailto:a@example.com"))
  expect(s.win.__aipictorsLeaving).toBeUndefined()
  s.fire("vite:preloadError")
  expect(s.reloads()).toBe(1)
})
