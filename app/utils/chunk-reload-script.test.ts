import { CHUNK_RELOAD_SCRIPT } from "./chunk-reload-script"

type Listener = (event: Record<string, unknown>) => void

/** head のスクリプトを偽の window で動かす */
const setup = (
  options: {
    href?: string
    storage?: Map<string, string>
    navigationType?: string
  } = {},
) => {
  const listeners = new Map<string, Listener>()
  const storage = options.storage ?? new Map<string, string>()
  const win: Record<string, unknown> = {}
  let reloads = 0
  const replaced: string[] = []
  const href = options.href ?? "https://www.aipictors.com/posts/2d"
  const location = {
    href,
    origin: "https://www.aipictors.com",
    pathname: new URL(href).pathname,
    search: "",
    reload: () => {
      reloads++
    },
    replace: (url: string) => {
      replaced.push(url)
    },
  }
  const performance = {
    getEntriesByType: () => [{ type: options.navigationType ?? "navigate" }],
  }
  new Function(
    "window",
    "addEventListener",
    "sessionStorage",
    "location",
    "setTimeout",
    "clearTimeout",
    "performance",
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
    performance,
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
  return {
    win,
    fire,
    anchor,
    click,
    storage,
    replaced,
    reloads: () => reloads,
  }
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

test("<Link> での移動中に古いチャンクで今のページが読み込み直されたら、押したリンクの先を開き直す", () => {
  const s = setup({ href: "https://www.aipictors.com/styles" })
  // <Link> は preventDefault する
  s.click(s.anchor("/support/chat"), { defaultPrevented: true })
  expect(s.win.__aipictorsLeaving).toBeUndefined()
  // Remix が location.reload() で /styles を読み込み直した
  const reloaded = setup({
    href: "https://www.aipictors.com/styles",
    storage: s.storage,
    navigationType: "reload",
  })
  expect(reloaded.replaced).toEqual(["https://www.aipictors.com/support/chat"])
  // 1 回だけ
  const again = setup({
    href: "https://www.aipictors.com/styles",
    storage: s.storage,
    navigationType: "reload",
  })
  expect(again.replaced).toEqual([])
})

test("移動できたあとや、普通に開いたときは移動先を開き直さない", () => {
  const s = setup({ href: "https://www.aipictors.com/styles" })
  s.click(s.anchor("/support/chat"), { defaultPrevented: true })
  // 移動できたあと移動先で読み込み直した
  expect(
    setup({
      href: "https://www.aipictors.com/support/chat",
      storage: new Map(s.storage),
      navigationType: "reload",
    }).replaced,
  ).toEqual([])
  // 読み込み直しではなく普通に開いた
  expect(
    setup({
      href: "https://www.aipictors.com/styles",
      storage: new Map(s.storage),
      navigationType: "navigate",
    }).replaced,
  ).toEqual([])
  // 戻るボタン（サイト内）で戻ったら控えを消す
  s.fire("popstate")
  expect(s.storage.has("aipictors-pending-nav")).toBe(false)
  // 外のサイトへの <Link> は控えない
  const t = setup()
  t.click(t.anchor("https://example.com/"), { defaultPrevented: true })
  expect(t.storage.has("aipictors-pending-nav")).toBe(false)
})

test("読み込み失敗を呼び出し側で扱っている間（__aipictorsSoftChunk）はページを読み込み直さず、エラーも止めない", () => {
  const s = setup()
  s.win.__aipictorsSoftChunk = 1
  expect(s.fire("vite:preloadError")).toBe(false)
  expect(s.reloads()).toBe(0)
  s.win.__aipictorsSoftChunk = 0
  s.fire("vite:preloadError")
  expect(s.reloads()).toBe(1)
})
