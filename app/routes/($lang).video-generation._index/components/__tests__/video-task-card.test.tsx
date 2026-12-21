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

const nsfwRetryTask: VideoTaskView = {
  ...task,
  status: "ERROR",
  resultUrl: null,
  thumbUrl: null,
  error:
    "R18の画像のため、このモードでは作れません。NSFW（18歳以上）モードで作り直せます（コインは返却しました）",
}

test("R18の画像で止まった動画には、NSFW を使えるときだけ「NSFWで作り直す」を出す", () => {
  const retried: string[] = []
  const withNsfw = renderCard({
    task: nsfwRetryTask,
    onRetryNsfw: (item) => retried.push(item.nanoid),
  })
  fireEvent.click(withNsfw.getByTestId("video-retry-nsfw-button"))
  expect(retried).toEqual(["abc"])
  cleanup()

  const without = renderCard({ task: nsfwRetryTask })
  expect(without.queryByTestId("video-retry-nsfw-button")).toBeNull()
  cleanup()

  // ほかの失敗には出さない
  const other = renderCard({
    task: { ...nsfwRetryTask, error: "生成に失敗しました" },
    onRetryNsfw: () => {},
  })
  expect(other.queryByTestId("video-retry-nsfw-button")).toBeNull()
})

const allAgesRetryTask: VideoTaskView = {
  ...nsfwRetryTask,
  error:
    "際どい画像のため、この設定では作れません。全年齢向け（Studio）または NSFW（18歳以上）モードで作り直せます（コインは返却しました）",
}

test("水着など Studio の全年齢向けなら作れる画像には、「全年齢向けで作り直す」と NSFW の両方を出す", () => {
  const allAges: string[] = []
  const nsfw: string[] = []
  const view = renderCard({
    task: allAgesRetryTask,
    onRetryAllAges: (item) => allAges.push(item.nanoid),
    onRetryNsfw: (item) => nsfw.push(item.nanoid),
  })
  fireEvent.click(view.getByTestId("video-retry-allages-button"))
  fireEvent.click(view.getByTestId("video-retry-nsfw-button"))
  expect(allAges).toEqual(["abc"])
  expect(nsfw).toEqual(["abc"])
  cleanup()

  // R18 の画像には、全年齢向けは出さない（作れないので）
  const r18 = renderCard({
    task: nsfwRetryTask,
    onRetryAllAges: () => {},
    onRetryNsfw: () => {},
  })
  expect(r18.queryByTestId("video-retry-allages-button")).toBeNull()
  expect(r18.queryByTestId("video-retry-nsfw-button")).not.toBeNull()
})

test("ぼかすときは、真ん中に目に斜線のアイコンを出し、再生の目印を出さない", () => {
  const blurred = renderCard({ isBlurred: true })
  expect(blurred.getByTestId("video-blur-overlay")).not.toBeNull()
  cleanup()
  const plain = renderCard({})
  expect(plain.queryByTestId("video-blur-overlay")).toBeNull()
})
