import { afterEach, expect, test } from "bun:test"
import { cleanup, fireEvent, render } from "@testing-library/react"
import {
  type VideoContentMode,
  VideoSettings,
} from "~/routes/($lang).video-generation._index/components/video-settings"

afterEach(() => {
  cleanup()
})

const renderSettings = (
  content: VideoContentMode | null,
  onChange: (mode: VideoContentMode) => void = () => {},
) =>
  render(
    <VideoSettings
      isImageMode={true}
      aspect="LANDSCAPE"
      onAspectChange={() => {}}
      durationSec={5}
      onDurationChange={() => {}}
      durations={[5, 10]}
      quality="NORMAL"
      onQualityChange={() => {}}
      maxSecPro={10}
      content={content ? { value: content, onChange } : null}
    />,
  )

test("成人向けを使える人には、内容（自動・全年齢向け・NSFW）を選ぶ欄を出す", () => {
  const picked: VideoContentMode[] = []
  const view = renderSettings("auto", (mode) => picked.push(mode))
  expect(
    view.getByTestId("video-content-auto").getAttribute("aria-pressed"),
  ).toBe("true")
  fireEvent.click(view.getByTestId("video-content-allages"))
  fireEvent.click(view.getByTestId("video-content-nsfw"))
  expect(picked).toEqual(["allages", "nsfw"])
})

test("使えない人には内容の欄を出さない", () => {
  const view = renderSettings(null)
  expect(view.queryByTestId("video-content")).toBeNull()
})
