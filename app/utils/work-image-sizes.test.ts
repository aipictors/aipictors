import {
  pickWorkImageSizeHint,
  toWorkImageSizes,
  toWorkMainImageStyle,
  WORK_MAIN_IMAGE_SIZE_CLASS_NAME,
} from "./work-image-sizes"

test("パソコンでは左のメニューを除いた幅と、高さから決まる幅の小さい方にする", () => {
  expect(toWorkImageSizes(1.5)).toBe(
    "(min-width: 1600px) min(80vw, 108vh), (min-width: 768px) min(70vw, 108vh), min(88vw, 96vh)",
  )
})

test("スマホは画素密度 1.75 の端末で 640px 版が選ばれる幅にする（縦長の作品）", () => {
  const sizes = toWorkImageSizes(0.778)
  expect(sizes.endsWith("min(88vw, 50vh)")).toBe(true)
  // 412px の画面で 88vw = 362.56px、× 1.75 = 634px なので 640w が選ばれる
  expect(Math.ceil(412 * 0.88 * 1.75)).toBeLessThanOrEqual(640)
})

test("縦横比が分からなければ幅いっぱいとみなす", () => {
  expect(toWorkImageSizes(undefined)).toBe(
    "(min-width: 1600px) 80vw, (min-width: 768px) 70vw, 88vw",
  )
  expect(toWorkImageSizes(0)).toBe(
    "(min-width: 1600px) 80vw, (min-width: 768px) 70vw, 88vw",
  )
})

test("計算と小数を入れない（Cloudflare の Early Hints が計算の入った imagesizes を切るため）", () => {
  for (const sizes of [
    toWorkImageSizes(1.462),
    toWorkImageSizes(0.6875),
    toWorkImageSizes(undefined),
  ]) {
    expect(sizes).not.toMatch(/calc|[*+]|\d\.\d|\s-\s/)
  }
})

test("メイン画像の大きさの手がかりは 1 枚目にだけ使う", () => {
  const hint = { width: 864, aspectRatio: 0.5625 }
  const urls = ["https://example.com/a", "https://example.com/b"]
  expect(pickWorkImageSizeHint(urls[0], urls, hint)).toBe(hint)
  expect(pickWorkImageSizeHint(urls[1], urls, hint)).toBeUndefined()
  expect(pickWorkImageSizeHint(urls[1], urls, undefined)).toBeUndefined()
})

describe("WORK_MAIN_IMAGE_SIZE_CLASS_NAME", () => {
  const classes = WORK_MAIN_IMAGE_SIZE_CLASS_NAME.split(" ")
  test("高さを親の %（h-full）にしない（Safari で読み込み前の大きさのまま潰れる）", () => {
    expect(classes).not.toContain("h-full")
    expect(classes).toContain("h-auto")
    expect(classes).toContain("w-auto")
  })
  test("幅と高さの上限で縦横比のまま収める", () => {
    expect(classes).toContain("max-w-full")
    expect(classes).toContain("max-h-[64vh]")
  })
  test("高さの上限を外の枠（64vh）より大きくしない（パソコンで下が切れる）", () => {
    expect(classes.some((c) => c.includes("72vh"))).toBe(false)
  })
})

describe("toWorkMainImageStyle", () => {
  test("縦横比が分かれば高さ 64vh 分の幅まで広げる（小さい元画像も枠いっぱいに出す）", () => {
    expect(toWorkMainImageStyle(266 / 400)).toEqual({ width: "42.56vh" })
    expect(toWorkMainImageStyle(1.5)).toEqual({ width: "96vh" })
  })
  test("縦横比が分からないときは今までどおり（元の大きさ）", () => {
    expect(toWorkMainImageStyle(undefined)).toBeUndefined()
    expect(toWorkMainImageStyle(0)).toBeUndefined()
    expect(toWorkMainImageStyle(Number.NaN)).toBeUndefined()
  })
})
