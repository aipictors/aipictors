import { afterEach, expect, test } from "bun:test"
import { cleanup, render } from "@testing-library/react"
import { VideoImageStage } from "~/routes/($lang).video-generation._index/components/video-image-stage"
import { isInsideFileDropZone } from "~/utils/file-drop-zone"

afterEach(() => {
  cleanup()
})

test("画像のドロップ欄は投稿画面へ移る全体のドロップ処理から外れる", () => {
  const { getByTestId } = render(
    <VideoImageStage
      image={null}
      isLoading={false}
      isCasting={false}
      onPickFile={() => {}}
      onClear={() => {}}
    />,
  )
  const drop = getByTestId("video-image-drop")
  expect(isInsideFileDropZone(drop)).toBe(true)
  expect(isInsideFileDropZone(drop.querySelector("span"))).toBe(true)
})
