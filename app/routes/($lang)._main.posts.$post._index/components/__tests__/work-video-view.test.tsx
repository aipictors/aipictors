import { afterEach, describe, expect, spyOn, test } from "bun:test"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { WorkVideoView } from "../work-video-view"

const VIDEO_URL = "https://example.com/video.mp4"

const renderVideo = (caption?: string) =>
  render(
    <MemoryRouter>
      <WorkVideoView videoUrl={VIDEO_URL} title="動画" caption={caption} />
    </MemoryRouter>,
  )

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe("作品ページの動画の切り替え", () => {
  test("自動再生は既定でオンで、オフにすると端末に覚える", () => {
    renderVideo()
    const button = screen.getByRole("button", { name: /自動再生/ })
    expect(button.getAttribute("aria-pressed")).toBe("true")
    fireEvent.click(button)
    expect(button.getAttribute("aria-pressed")).toBe("false")
    expect(localStorage.getItem("aipictors.videoAutoPlay")).toBe("0")
  })

  test("ループはこの動画だけ切り替わり、再生ボタンで始めた動画にも効く", () => {
    renderVideo()
    fireEvent.click(screen.getByRole("button", { name: "動画 を再生" }))
    const video = document.querySelector("video")
    expect(video?.loop).toBe(true)
    fireEvent.click(screen.getByRole("button", { name: /ループ/ }))
    expect(document.querySelector("video")?.loop).toBe(false)
    expect(localStorage.getItem("aipictors.videoLoop")).toContain(VIDEO_URL)
  })

  test("覚えたループの設定は次に開いたときも使う", () => {
    localStorage.setItem(
      "aipictors.videoLoop",
      JSON.stringify([[VIDEO_URL, false]]),
    )
    renderVideo()
    expect(
      screen
        .getByRole("button", { name: /ループ/ })
        .getAttribute("aria-pressed"),
    ).toBe("false")
  })

  test("キャプションは押すと動画の下に出る。なければ切り替えも出さない", () => {
    renderVideo("キャプションの本文")
    expect(screen.queryByText("キャプションの本文")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: /キャプション/ }))
    expect(screen.getByText("キャプションの本文")).toBeTruthy()
    cleanup()

    renderVideo()
    expect(screen.queryByRole("button", { name: /キャプション/ })).toBeNull()
  })
})

describe("作品ページの動画の枠（CLS）", () => {
  test("縦横比があれば再生前の枠と動画を同じ縦横比にする", () => {
    render(
      <MemoryRouter>
        <WorkVideoView videoUrl={VIDEO_URL} title="動画" aspectRatio={0.75} />
      </MemoryRouter>,
    )
    const poster = screen.getByRole("button", { name: "動画 を再生" })
    expect(poster.style.aspectRatio).toContain("0.75")
    fireEvent.click(poster)
    const video = document.querySelector("video")
    expect(video?.style.aspectRatio).toContain("0.75")
  })

  test("縦横比がなければ今までどおり", () => {
    renderVideo()
    const poster = screen.getByRole("button", { name: "動画 を再生" })
    expect(poster.className).toContain("aspect-video")
    expect(poster.style.aspectRatio).toBe("")
  })
})

describe("動画の読み込み失敗からの復帰", () => {
  test("一度だけ自動で読み直し、失敗が続いてもページを離れずに再試行できる", async () => {
    renderVideo()
    fireEvent.click(screen.getByRole("button", { name: "動画 を再生" }))
    const first = document.querySelector("video")!
    fireEvent.error(first)
    await waitFor(
      () => expect(document.querySelector("video") !== first).toBe(true),
      { timeout: 2500 },
    )
    const second = document.querySelector("video")!
    fireEvent.error(second)
    expect(screen.getByRole("status").textContent).toContain(
      "読み込めませんでした",
    )
    fireEvent.click(screen.getByRole("button", { name: "再試行" }))
    expect(document.querySelector("video")).not.toBe(second)
    expect(screen.queryByRole("status")).toBeNull()
    expect(document.querySelector("video")?.src).toBe(VIDEO_URL)
  })

  test("別の作品へ移ったら前の作品の読み直しを持ち越さない", () => {
    const view = renderVideo()
    fireEvent.click(screen.getByRole("button", { name: "動画 を再生" }))
    fireEvent.error(document.querySelector("video")!)
    view.rerender(
      <MemoryRouter>
        <WorkVideoView videoUrl="https://example.com/b.mp4" />
      </MemoryRouter>,
    )
    expect(document.querySelector("video")).toBeNull()
    expect(screen.queryByRole("status")).toBeNull()
  })
})

test("高画質の再生開始前にエラーが出たら標準版に戻す", async () => {
  const standard =
    "https://files.aipictors.com/videos/0123456789abcdef0123456789abcdef.mp4"
  const high = "https://example.com/high.mp4"
  const request = spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({
      data: { url: high, width: 1920, height: 1080, bitrate: 5000000 },
    }),
  )
  try {
    render(
      <MemoryRouter>
        <WorkVideoView videoUrl={standard} title="動画" />
      </MemoryRouter>,
    )
    const quality = await screen.findByRole("button", { name: /画質/ })
    if (quality.getAttribute("aria-pressed") !== "true")
      fireEvent.click(quality)
    fireEvent.click(screen.getByRole("button", { name: "動画 を再生" }))
    const video = document.querySelector("video")!
    expect(video.src).toBe(high)
    fireEvent.error(video)
    expect(document.querySelector("video")?.src).toBe(standard)
    expect(quality.getAttribute("aria-pressed")).toBe("false")
    fireEvent.error(document.querySelector("video")!)
    await waitFor(
      () => expect(document.querySelector("video")?.src).toBe(`${standard}?retry=1`),
      { timeout: 3500 },
    )
  } finally {
    request.mockRestore()
    sessionStorage.clear()
  }
})
