import { describe, expect, test } from "bun:test"
import { toSharperHistoryImageUrl } from "~/utils/resized-image-url"

const uuid = "9014fc2e-6750-4089-9005-26345378e697"
const base = {
  imageUrl: `https://generative-files.aipictors.com/${uuid}`,
  naturalWidth: 240,
  naturalHeight: 351,
  frameWidth: 275,
  frameHeight: 275,
  devicePixelRatio: 1,
}
const url = (width: number) =>
  `https://files.aipictors.com/_w/${width}/g/${uuid}?temp=1`

describe("toSharperHistoryImageUrl", () => {
  test("サムネイルの画素で足りるときは差し替えない", () => {
    expect(toSharperHistoryImageUrl(base)).toBeNull()
  })

  test("高精細な画面・列を減らした大きい枠では大きい版にする", () => {
    expect(toSharperHistoryImageUrl({ ...base, devicePixelRatio: 2 })).toBe(
      url(480),
    )
    expect(
      toSharperHistoryImageUrl({ ...base, frameWidth: 560, frameHeight: 560 }),
    ).toBe(url(480))
    expect(
      toSharperHistoryImageUrl({
        ...base,
        frameWidth: 560,
        frameHeight: 560,
        devicePixelRatio: 2,
      }),
    ).toBe(url(800))
  })

  test("横長の絵は枠の幅いっぱいに出るので、その幅で決める", () => {
    expect(
      toSharperHistoryImageUrl({
        ...base,
        naturalHeight: 164,
        devicePixelRatio: 1.5,
      }),
    ).toBe(url(480))
  })

  test("スマホの 3 倍の画面は 2 倍として数える", () => {
    expect(
      toSharperHistoryImageUrl({
        ...base,
        frameWidth: 120,
        frameHeight: 120,
        devicePixelRatio: 3,
      }),
    ).toBeNull()
  })

  test("生成画像でない URL・読めていない画像は差し替えない", () => {
    expect(
      toSharperHistoryImageUrl({
        ...base,
        imageUrl: "https://example.com/a.png",
        devicePixelRatio: 2,
      }),
    ).toBeNull()
    expect(
      toSharperHistoryImageUrl({ ...base, naturalWidth: 0, naturalHeight: 0 }),
    ).toBeNull()
  })
})
