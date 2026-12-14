import { afterEach, beforeEach, expect, mock, test } from "bun:test"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { MemoryRouter } from "react-router-dom"
import { ImagesPreview } from "~/components/images-preview"
import { ViewerNextWorkCard } from "~/components/work/viewer-next-work-card"
import {
  peekEventLogQueueForTest,
  resetEventLogForTest,
} from "~/utils/event-log"

beforeEach(() => {
  // happy-dom は自動操作のブラウザ扱い（webdriver = true）なので外す
  Object.defineProperty(navigator, "webdriver", {
    value: false,
    configurable: true,
  })
  resetEventLogForTest()
  window.sessionStorage.clear()
  window.__aipEv = undefined
})
afterEach(cleanup)

const urls = ["https://example.com/1.png", "https://example.com/2.png"]

function Viewer(props: { onNext: () => void }) {
  const [index, setIndex] = useState(0)
  return (
    <MemoryRouter>
      <ImagesPreview
        isFixedHeight
        imageURLs={urls}
        thumbnailUrl={urls[index] ?? ""}
        currentIndex={index}
        setCurrentIndex={setIndex}
        endCard={<ViewerNextWorkCard workId="123" onNext={props.onNext} />}
      />
    </MemoryRouter>
  )
}

test("最後の画像までは出ず、最後の画像の次の操作で出る。自動では進まない", () => {
  const onNext = mock(() => {})
  render(<Viewer onNext={onNext} />)
  expect(screen.queryByText("次の作品へ")).toBeNull()
  const nextImage = screen.getByRole("button", { name: "次の画像" })
  fireEvent.click(nextImage)
  expect(screen.queryByText("次の作品へ")).toBeNull()
  fireEvent.click(nextImage)
  expect(screen.getByText("次の作品へ")).toBeTruthy()
  expect(onNext).not.toHaveBeenCalled()
  // 出ただけでは viewer_next_work は記録しない
  expect(peekEventLogQueueForTest().map((item) => item.e)).toEqual([
    "viewer_end_card_view",
  ])
})

test("押したときだけ次の作品へ進み、viewer_next_work を作品 ID つきで記録する", () => {
  const onNext = mock(() => {})
  render(<Viewer onNext={onNext} />)
  const nextImage = screen.getByRole("button", { name: "次の画像" })
  fireEvent.click(nextImage)
  fireEvent.click(nextImage)
  fireEvent.click(screen.getByRole("button", { name: /次の作品へ/ }))
  expect(onNext).toHaveBeenCalledTimes(1)
  const queue = peekEventLogQueueForTest()
  // カードが出たとき viewer_end_card_view、押したとき viewer_next_work
  expect(queue.map((item) => item.e)).toEqual([
    "viewer_end_card_view",
    "viewer_next_work",
  ])
  expect(queue[0]?.x).toBe('{"work":123}')
  expect(queue[1]?.x).toBe('{"work":123}')
})

test("次の作品のサムネイルがあれば小さく添える", () => {
  render(
    <ViewerNextWorkCard
      workId="1"
      nextThumbnailUrl="https://example.com/t.png"
      onNext={() => {}}
    />,
  )
  expect(document.querySelector("img")).not.toBeNull()
  cleanup()
  render(<ViewerNextWorkCard workId="1" onNext={() => {}} />)
  expect(document.querySelector("img")).toBeNull()
})
