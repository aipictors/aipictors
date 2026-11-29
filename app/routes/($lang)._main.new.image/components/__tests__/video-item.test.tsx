import { afterEach, expect, test } from "bun:test"
import { cleanup, render } from "@testing-library/react"
import { VideoItem } from "../video-item"

const originalCreate = URL.createObjectURL
const originalRevoke = URL.revokeObjectURL

afterEach(() => {
  cleanup()
  URL.createObjectURL = originalCreate
  URL.revokeObjectURL = originalRevoke
})

/** createObjectURL / revokeObjectURL の呼び出しを記録する */
function stubObjectUrl() {
  const created: string[] = []
  const revoked: string[] = []
  URL.createObjectURL = () => {
    const url = `blob:test/${created.length}`
    created.push(url)
    return url
  }
  URL.revokeObjectURL = (url: string) => {
    revoked.push(url)
  }
  return { created, revoked }
}

test("再描画しても同じ動画ファイルなら URL を作り直さない", () => {
  const { created } = stubObjectUrl()
  const file = new File(["a"], "a.mp4", { type: "video/mp4" })
  const { container, rerender } = render(
    <VideoItem videoFile={file} onDelete={() => {}} />,
  )
  rerender(<VideoItem videoFile={file} onDelete={() => {}} />)
  rerender(<VideoItem videoFile={file} onDelete={() => {}} />)

  expect(created).toEqual(["blob:test/0"])
  expect(container.querySelector("video")?.getAttribute("src")).toBe(
    "blob:test/0",
  )
})

test("動画を替えたり外したりすると前の URL を解放する", () => {
  const { created, revoked } = stubObjectUrl()
  const a = new File(["a"], "a.mp4", { type: "video/mp4" })
  const b = new File(["b"], "b.mp4", { type: "video/mp4" })
  const { rerender, unmount } = render(
    <VideoItem videoFile={a} onDelete={() => {}} />,
  )
  rerender(<VideoItem videoFile={b} onDelete={() => {}} />)
  expect(created).toEqual(["blob:test/0", "blob:test/1"])
  expect(revoked).toEqual(["blob:test/0"])

  unmount()
  expect(revoked).toEqual(["blob:test/0", "blob:test/1"])
})
