import { afterEach, expect, test } from "bun:test"
import { cleanup, fireEvent, render } from "@testing-library/react"
import { VideoPromptBox } from "~/routes/($lang).video-generation._index/components/video-prompt-box"

afterEach(() => {
  cleanup()
})

const renderBox = (overrides: Partial<Parameters<typeof VideoPromptBox>[0]>) =>
  render(
    <VideoPromptBox
      image={null}
      isLoading={false}
      onPickFile={() => {}}
      onClear={() => {}}
      prompt=""
      onPromptChange={() => {}}
      placeholder="例"
      {...overrides}
    />,
  )

test("画像を付けていないときは、左端に画像のボタンを出す", () => {
  const view = renderBox({})
  expect(view.getByTestId("video-image-button")).not.toBeNull()
  expect(view.queryByTestId("video-image-thumb")).toBeNull()
})

test("画像を付けるとサムネイルになり、×で外せる", () => {
  let cleared = 0
  const view = renderBox({
    image: { src: "https://image.aipictors.com/a.webp" },
    onClear: () => {
      cleared++
    },
  })
  expect(view.queryByTestId("video-image-button")).toBeNull()
  fireEvent.click(view.getByTestId("video-image-clear"))
  expect(cleared).toBe(1)
})

test("入力した文字を渡す", () => {
  const typed: string[] = []
  const view = renderBox({ onPromptChange: (value) => typed.push(value) })
  fireEvent.change(view.getByTestId("video-prompt"), {
    target: { value: "猫が歩く" },
  })
  expect(typed).toEqual(["猫が歩く"])
})
