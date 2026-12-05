import { afterEach, expect, test } from "bun:test"
import { cleanup, fireEvent, render } from "@testing-library/react"
import {
  VideoTaskCard,
  type VideoTaskView,
} from "~/routes/($lang).video-generation._index/components/video-task-card"

afterEach(() => {
  cleanup()
})

const task: VideoTaskView = {
  nanoid: "abc",
  mode: "I2V",
  durationSec: 5,
  width: 720,
  height: 1080,
  aspect: "PORTRAIT_2_3",
  quality: "NORMAL",
  prompt: "少女が振り向く",
  status: "DONE",
  progress: null,
  costCoins: 100,
  isFree: false,
  resultUrl: "https://generative-files.aipictors.com/v.mp4",
  thumbUrl: "https://generative-files.aipictors.com/v.jpg",
  startImageUrl: "https://generative-files.aipictors.com/a.png",
  error: null,
  createdAt: 0,
}

const noop = () => {}

const renderCard = (overrides: Partial<Parameters<typeof VideoTaskCard>[0]>) =>
  render(
    <VideoTaskCard
      task={task}
      timeLabel=""
      isBusy={false}
      onOpen={noop}
      onReuse={noop}
      onPost={noop}
      onCopyPrompt={noop}
      onCancel={noop}
      onDelete={noop}
      {...overrides}
    />,
  )

test("正方形の枠に元の縦横比のまま載せ、マウスを乗せると再生する", () => {
  let played = 0
  const original = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = function play() {
    played++
    return Promise.resolve()
  }
  try {
    const { getByTestId } = renderCard({})
    const card = getByTestId("video-task-card")
    expect(card.className).toContain("aspect-square")
    expect(getByTestId("video-player").className).toContain("object-contain")
    fireEvent.pointerEnter(card, { pointerType: "mouse" })
    expect(played).toBe(1)
  } finally {
    HTMLMediaElement.prototype.play = original
  }
})

test("押すと詳細を開き、「もう一度」で同じ内容を渡す", () => {
  const opened: string[] = []
  const reused: string[] = []
  const { getByTestId } = renderCard({
    onOpen: (nanoid) => opened.push(nanoid),
    onReuse: (item) => reused.push(item.nanoid),
  })
  fireEvent.click(getByTestId("video-tile-preview"))
  fireEvent.click(getByTestId("video-reuse-button"))
  expect(opened).toEqual(["abc"])
  expect(reused).toEqual(["abc"])
})
