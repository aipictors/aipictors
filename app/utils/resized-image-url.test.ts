import {
  nextResizedImageUrl,
  RESIZED_IMAGE_FALLBACK_SCRIPT,
  scaleCoverImageSizes,
  toCoverImageSizes,
  toMainImageSrcSetOptions,
  toOriginalImageMaxWidth,
  toResizedImageDensitySrcSet,
  toResizedImageSrcSet,
  toResizedImageUrl,
  toThumbnailSrcSet,
} from "./resized-image-url"

const URL = "https://files.aipictors.com/abc-123"
const V = "https://variants.aipictors.com/v2"
const W = "https://files.aipictors.com/_w"

test("files.aipictors.com の画像は R2 の縮小版の URL にする", () => {
  expect(toResizedImageUrl(URL, 90)).toBe(`${V}/96/abc-123`)
  expect(toResizedImageUrl(URL, 5000)).toBe(`${V}/1280/abc-123`)
})

test("ほかの画像・縮小済み・クエリ付きはそのまま", () => {
  expect(toResizedImageUrl("https://assets.aipictors.com/a.png", 96)).toBe(
    "https://assets.aipictors.com/a.png",
  )
  expect(toResizedImageUrl(`${URL}?x=1`, 96)).toBe(`${URL}?x=1`)
  expect(toResizedImageUrl(`${W}/240/abc-123`, 96)).toBe(`${W}/240/abc-123`)
  expect(toResizedImageSrcSet("https://example.com/a.png")).toBeUndefined()
  expect(toResizedImageUrl(null, 96)).toBeUndefined()
})

test("srcset は元画像の幅までにする", () => {
  expect(toResizedImageSrcSet(URL, { minWidth: 160, maxWidth: 300 })).toBe(
    [`${V}/240/abc-123 240w`, `${V}/480/abc-123 300w`].join(", "),
  )
})

test("large は元画像の幅が分かれば 1920・2560px の縮小版も候補にする", () => {
  expect(
    toResizedImageSrcSet(URL, { minWidth: 800, maxWidth: 2432, large: true }),
  ).toBe(
    [
      `${V}/800/abc-123 800w`,
      `${V}/1280/abc-123 1280w`,
      `${V}/1920/abc-123 1920w`,
      `${V}/2560/abc-123 2432w`,
    ].join(", "),
  )
  // 元画像より大きい幅は作らない
  expect(
    toResizedImageSrcSet(URL, { minWidth: 800, maxWidth: 1216, large: true }),
  ).toBe([`${V}/800/abc-123 800w`, `${V}/1280/abc-123 1216w`].join(", "))
  // 一番大きい幅より大きい元画像は 2560px までにする
  expect(
    toResizedImageSrcSet(URL, { minWidth: 1280, maxWidth: 4000, large: true }),
  ).toBe(
    [
      `${V}/1280/abc-123 1280w`,
      `${V}/1920/abc-123 1920w`,
      `${V}/2560/abc-123 2560w`,
    ].join(", "),
  )
  // 元の幅が分からなければ今までどおり 1280px まで
  expect(toResizedImageSrcSet(URL, { minWidth: 800, large: true })).toBe(
    [`${V}/800/abc-123 800w`, `${V}/1280/abc-123 1280w`].join(", "),
  )
})

test("読めなかったら R2 → 縮小の Worker → 元の画像の順に試す", () => {
  expect(nextResizedImageUrl(`${V}/240/abc-123`)).toBe(`${W}/240/abc-123`)
  expect(nextResizedImageUrl(`${W}/240/abc-123`)).toBe(URL)
  expect(nextResizedImageUrl(URL)).toBeNull()
  expect(nextResizedImageUrl("https://assets.aipictors.com/a.webp")).toBeNull()
})

type FakeElement = {
  tagName: string
  attributes: Map<string, string>
  parentNode: FakeElement | null
  children: FakeElement[]
  currentSrc?: string
  src?: string
  getAttribute(name: string): string | null
  setAttribute(name: string, value: string): void
  removeAttribute(name: string): void
}

const element = (
  tagName: string,
  attributes: Record<string, string>,
): FakeElement => ({
  tagName,
  attributes: new Map(Object.entries(attributes)),
  parentNode: null,
  children: [],
  getAttribute(name) {
    return this.attributes.get(name) ?? null
  },
  setAttribute(name, value) {
    this.attributes.set(name, value)
  },
  removeAttribute(name) {
    this.attributes.delete(name)
  },
})

/** head のスクリプトを動かし、error イベントを 1 回送る。止めたかどうかを返す */
const fireError = (target: FakeElement) => {
  let listener: ((event: unknown) => void) | undefined
  new Function("addEventListener", RESIZED_IMAGE_FALLBACK_SCRIPT)(
    (type: string, fn: (event: unknown) => void, capture: boolean) => {
      expect(type).toBe("error")
      expect(capture).toBe(true)
      listener = fn
    },
  )
  let stopped = false
  listener?.({
    target,
    stopImmediatePropagation: () => {
      stopped = true
    },
  })
  return stopped
}

test("R2 に無い縮小版は srcset ごと縮小の Worker に切り替える", () => {
  const srcset = toResizedImageSrcSet(URL, { minWidth: 400 }) ?? ""
  const img = element("IMG", { src: URL, srcset })
  img.currentSrc = `${V}/800/abc-123`
  expect(fireError(img)).toBe(true)
  expect(img.getAttribute("srcset")).toBe(srcset.replaceAll(`${V}/`, `${W}/`))
  // 元画像の src はそのまま（srcset が優先される）
  expect(img.getAttribute("src")).toBe(URL)
})

test("src だけの縮小版も切り替え、<picture> の空画像の source は触らない", () => {
  const picture = element("PICTURE", {})
  const blank = element("SOURCE", { srcset: "data:image/gif;base64,R0lGOD" })
  const img = element("IMG", { src: `${V}/240/abc-123` })
  img.currentSrc = `${V}/240/abc-123`
  picture.children = [blank, img]
  img.parentNode = picture
  expect(fireError(img)).toBe(true)
  expect(img.getAttribute("src")).toBe(`${W}/240/abc-123`)
  expect(blank.getAttribute("srcset")).toBe("data:image/gif;base64,R0lGOD")
})

test("縮小の Worker でも読めなければ元の画像にし、その次は何もしない", () => {
  const img = element("IMG", {
    src: `${W}/240/abc-123`,
    srcset: `${W}/240/abc-123 240w`,
  })
  img.currentSrc = `${W}/240/abc-123`
  expect(fireError(img)).toBe(true)
  expect(img.getAttribute("srcset")).toBeNull()
  expect(img.getAttribute("src")).toBe(URL)

  img.currentSrc = URL
  expect(fireError(img)).toBe(false)
  expect(fireError(element("LINK", {}))).toBe(false)
})

test("切り抜く枠より横長の絵は、描かれる幅の分だけ sizes を広げる", () => {
  const entries = [
    { media: "(min-width: 768px)", width: "300px", aspectRatio: 1 },
    { width: "50vw", aspectRatio: 0.8 },
  ]
  // 16:9 の絵を正方形と 4:5 の枠に置く
  expect(toCoverImageSizes(entries, 16 / 9)).toBe(
    "(min-width: 768px) calc(300px * 1.78), calc(50vw * 2.22)",
  )
  // 縦長の絵は幅で合うのでそのまま
  expect(toCoverImageSizes(entries, 2 / 3)).toBe(
    "(min-width: 768px) 300px, 50vw",
  )
  // 比が分からないときもそのまま
  expect(toCoverImageSizes(entries, null)).toBe(
    "(min-width: 768px) 300px, 50vw",
  )
})

test("still を付けた縮小版は縮小の Worker に切り替わっても付いたままで、元の画像には付けない", () => {
  const stillUrl = toResizedImageUrl(URL, 240, { still: true })
  expect(stillUrl).toBe(`${V}/240/abc-123?still=1`)
  expect(nextResizedImageUrl(stillUrl as string)).toBe(
    `${W}/240/abc-123?still=1`,
  )
  expect(nextResizedImageUrl(`${W}/240/abc-123?still=1`)).toBe(URL)
  expect(
    toResizedImageSrcSet(URL, { minWidth: 96, maxWidth: 240, still: true }),
  ).toContain("/96/abc-123?still=1 96w")
})

describe("toMainImageSrcSetOptions", () => {
  test("元の幅が十分あれば、その幅を上限にして大きい縮小版も候補にする", () => {
    expect(toMainImageSrcSetOptions({ width: 1024 })).toEqual({
      minWidth: 400,
      maxWidth: 1024,
      large: true,
    })
  })

  test("幅が 400px に満たない記録（誤り）は上限に使わず、240px の 1 枚だけにならない", () => {
    const options = toMainImageSrcSetOptions({ width: 192 })
    expect(options).toEqual({ minWidth: 400 })
    const srcSet = toResizedImageSrcSet(URL, options)
    expect(srcSet).toContain("/480/")
    expect(srcSet).not.toContain("192w")
  })

  test("ヒントが無いときも同じ", () => {
    expect(toMainImageSrcSetOptions(undefined)).toEqual({ minWidth: 400 })
  })
})

const S = "https://www.aipictors.com/v2"

test("作品ページのメイン画像はページと同じドメインの縮小版にできる", () => {
  expect(
    toResizedImageSrcSet(URL, {
      minWidth: 400,
      maxWidth: 900,
      sameOrigin: true,
    }),
  ).toBe(
    `${S}/480/abc-123 480w, ${S}/640/abc-123 640w, ${S}/800/abc-123 800w, ${S}/1280/abc-123 900w`,
  )
  expect(nextResizedImageUrl(`${S}/640/abc-123`)).toBe(`${W}/640/abc-123`)
})

test("同じドメインの縮小版が無ければ srcset ごと縮小の Worker に切り替える", () => {
  const srcset =
    toResizedImageSrcSet(URL, { minWidth: 400, sameOrigin: true }) ?? ""
  const img = element("IMG", { src: URL, srcset })
  img.currentSrc = `${S}/640/abc-123`
  expect(fireError(img)).toBe(true)
  expect(img.getAttribute("srcset")).toBe(srcset.replaceAll(`${S}/`, `${W}/`))
  expect(img.getAttribute("src")).toBe(URL)
})

const A = "https://assets.aipictors.com"

test("assets.aipictors.com の webp は _t/<幅>/ の縮小版にする（対応幅を超えたら元のまま）", () => {
  expect(toResizedImageUrl(`${A}/style-gallery/illust/chibi.webp`, 100)).toBe(
    `${A}/_t/240/style-gallery/illust/chibi.webp`,
  )
  expect(toResizedImageUrl(`${A}/pieBlueberry_v2.webp`, 96)).toBe(
    `${A}/_t/96/pieBlueberry_v2.webp`,
  )
  expect(toResizedImageUrl(`${A}/nanobanana2.webp`, 480)).toBe(
    `${A}/nanobanana2.webp`,
  )
  expect(toResizedImageUrl(`${A}/a.png`, 96)).toBe(`${A}/a.png`)
  expect(toResizedImageUrl(`${A}/_t/96/a.webp`, 96)).toBe(`${A}/_t/96/a.webp`)
})

test("assets の縮小版が無いときは元の画像に戻す", () => {
  expect(
    nextResizedImageUrl(`${A}/_t/240/style-gallery/illust/chibi.webp`),
  ).toBe(`${A}/style-gallery/illust/chibi.webp`)
  const img = element("IMG", { src: `${A}/_t/96/x.webp` })
  img.currentSrc = `${A}/_t/96/x.webp`
  expect(fireError(img)).toBe(true)
  expect(img.getAttribute("src")).toBe(`${A}/x.webp`)
})

describe("toOriginalImageMaxWidth", () => {
  test("400px 以上なら上限に使う", () => {
    expect(toOriginalImageMaxWidth(1024)).toBe(1024)
  })

  test("400px に満たない記録（誤り）や未設定は上限に使わない", () => {
    expect(toOriginalImageMaxWidth(192)).toBeUndefined()
    expect(toOriginalImageMaxWidth(0)).toBeUndefined()
    expect(toOriginalImageMaxWidth(null)).toBeUndefined()
  })

  test("誤った幅のとき、ピックアップの srcset は 240px の 1 枚だけにならない", () => {
    const srcSet = toResizedImageSrcSet(URL, {
      minWidth: 240,
      maxWidth: toOriginalImageMaxWidth(192),
    })
    expect(srcSet).toContain("/1280/")
    expect(srcSet).not.toContain("192w")
  })
})

test("決まった大きさの画像は 2 倍・3 倍の画面に大きい版を選ばせる", () => {
  expect(toResizedImageDensitySrcSet(URL, 240)).toBe(
    `${V}/240/abc-123 1x, ${V}/480/abc-123 2x, ${V}/800/abc-123 3x`,
  )
  // 一番大きい版で打ち止め（同じ URL は並べない）
  expect(toResizedImageDensitySrcSet(URL, 640)).toBe(
    `${V}/640/abc-123 1x, ${V}/1280/abc-123 2x`,
  )
  expect(toResizedImageDensitySrcSet(URL, 96, { still: true })).toBe(
    `${V}/96/abc-123?still=1 1x, ${V}/240/abc-123?still=1 2x, ${V}/480/abc-123?still=1 3x`,
  )
  expect(toResizedImageDensitySrcSet(URL, 1280)).toBeUndefined()
  expect(
    toResizedImageDensitySrcSet("https://assets.aipictors.com/a.webp", 96),
  ).toBeUndefined()
})

test("枠より横長の絵は、切り抜いた分だけ sizes を大きくする", () => {
  expect(
    scaleCoverImageSizes("(min-width: 1280px) 180px, 50vw", 16 / 9, 3 / 4),
  ).toBe("(min-width: 1280px) 427px, 119vw")
  // 枠より縦長・分からないときはそのまま
  expect(scaleCoverImageSizes("50vw", 2 / 3, 1)).toBe("50vw")
  expect(scaleCoverImageSizes("50vw", undefined, 1)).toBe("50vw")
})

test("小さいサムネイルの srcset に、大きい幅を大きいサムネイルから足す", () => {
  const large = "https://files.aipictors.com/large-1"
  expect(
    toThumbnailSrcSet(
      { url: URL, width: 273 },
      { url: large, width: 683 },
      { minWidth: 160 },
    ),
  ).toBe(
    [
      `${V}/240/abc-123 240w`,
      `${V}/480/abc-123 273w`,
      `${V}/480/large-1 480w`,
      `${V}/640/large-1 640w`,
      `${V}/800/large-1 683w`,
    ].join(", "),
  )
  // 大きいサムネイルが 1280px を超えるときは 1280px 版で終わる
  expect(
    toThumbnailSrcSet({ url: URL, width: 600 }, { url: large, width: 1536 }),
  ).toBe(
    [
      `${V}/96/abc-123 96w`,
      `${V}/240/abc-123 240w`,
      `${V}/480/abc-123 480w`,
      `${V}/640/abc-123 600w`,
      `${V}/640/large-1 640w`,
      `${V}/800/large-1 800w`,
      `${V}/1280/large-1 1280w`,
    ].join(", "),
  )
  // 幅が分からない・大きくない・縮小できないときは今までどおり
  expect(toThumbnailSrcSet({ url: URL }, { url: large, width: 1536 })).toBe(
    toResizedImageSrcSet(URL) ?? "",
  )
  expect(
    toThumbnailSrcSet({ url: URL, width: 600 }, { url: large, width: 600 }),
  ).toBe(toResizedImageSrcSet(URL, { maxWidth: 600 }) ?? "")
  expect(
    toThumbnailSrcSet(
      { url: URL, width: 600 },
      { url: "https://example.com/a.png", width: 1536 },
    ),
  ).toBe(toResizedImageSrcSet(URL, { maxWidth: 600 }) ?? "")
})

describe("生成画像（みんなのモデルの画像）", () => {
  const G =
    "https://generative-files.aipictors.com/7f855071-8193-4144-b6a4-45fd0db1bf5e"
  const GK = "g/7f855071-8193-4144-b6a4-45fd0db1bf5e"

  test("generative を付けたときだけ縮小版にする", () => {
    expect(toResizedImageUrl(G, 200)).toBe(G)
    expect(toResizedImageUrl(G, 200, { generative: true })).toBe(
      `${V}/240/${GK}`,
    )
    expect(
      toResizedImageSrcSet(G, { minWidth: 240, maxWidth: 800 }),
    ).toBeUndefined()
    expect(
      toResizedImageSrcSet(G, {
        generative: true,
        minWidth: 240,
        maxWidth: 480,
      }),
    ).toBe(`${V}/240/${GK} 240w, ${V}/480/${GK} 480w`)
    expect(toResizedImageDensitySrcSet(G, 80, { generative: true })).toBe(
      `${V}/96/${GK} 1x, ${V}/240/${GK} 2x`,
    )
  })

  test("uuid でない・クエリ付きの生成画像の URL はそのまま", () => {
    const odd = "https://generative-files.aipictors.com/abc/thumbnail?token=x"
    expect(toResizedImageUrl(odd, 200, { generative: true })).toBe(odd)
  })

  test("縮小の Worker でも読めなければ元の生成画像に戻す", () => {
    expect(nextResizedImageUrl(`${V}/240/${GK}`)).toBe(`${W}/240/${GK}`)
    expect(nextResizedImageUrl(`${W}/240/${GK}`)).toBe(G)
  })
})

test("head のスクリプト: 生成画像の縮小版は Worker を経て元の生成画像に戻す", () => {
  const GK = "g/7f855071-8193-4144-b6a4-45fd0db1bf5e"
  const img = element("IMG", { src: `${V}/240/${GK}` })
  img.currentSrc = `${V}/240/${GK}`
  expect(fireError(img)).toBe(true)
  expect(img.getAttribute("src")).toBe(`${W}/240/${GK}`)
  img.currentSrc = `${W}/240/${GK}`
  expect(fireError(img)).toBe(true)
  expect(img.getAttribute("src")).toBe(
    "https://generative-files.aipictors.com/7f855071-8193-4144-b6a4-45fd0db1bf5e",
  )
})
