import { afterAll, afterEach, beforeEach, expect, mock, test } from "bun:test"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"

// ほかのテストファイルが useMutation を差し替えたまま残すことがあるので、ここで決めて終わりに戻す
const apolloClient = { ...(await import("@apollo/client/index")) }
mock.module("@apollo/client/index", () => ({
  ...apolloClient,
  useMutation: () => [async () => ({}), { loading: false }],
}))
const { PostFormItemModel } = await import("../post-form-item-model")

afterAll(() => {
  mock.module("@apollo/client/index", () => apolloClient)
})

const models = [
  { id: "1", name: "NovelAI" },
  { id: "130", name: "WAI-illustrious-SDXL v17.0" },
  { id: "122", name: "FLUX.2" },
  { id: "195", name: "Kling AI" },
  { id: "132", name: "Seedance 2.0" },
]

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  cleanup()
})

const Harness = (props: {
  initialModel: string | null
  mediaType: "image" | "video"
  restoreLastModel?: boolean
}) => {
  const [model, setModel] = useState(props.initialModel)
  return (
    <div>
      <span data-testid="model">{model ?? ""}</span>
      <PostFormItemModel
        model={model}
        models={models}
        setModel={setModel}
        mediaType={props.mediaType}
        restoreLastModel={props.restoreLastModel}
      />
    </div>
  )
}

const usage = (ids: string[]) =>
  JSON.stringify(ids.map((id, i) => ({ id, count: 1, lastUsedAt: i + 1 })))

test("画像の投稿では、以前の記録に残った動画のモデルを入れない", () => {
  // 以前は画像と動画で前回のモデルの記録が同じだった
  localStorage.setItem("selectedModel", "195")
  render(<Harness initialModel="1" mediaType="image" />)
  expect(screen.getByTestId("model").textContent).toBe("1")
})

test("画像と動画で前回のモデルを分けて入れる", () => {
  localStorage.setItem("selectedModel", "130")
  localStorage.setItem("selectedVideoModel", "132")
  const { rerender } = render(<Harness initialModel="1" mediaType="image" />)
  expect(screen.getByTestId("model").textContent).toBe("130")
  // 動画を選んで投稿の種類が変わったら、動画の前回のモデルに替える
  rerender(<Harness initialModel="1" mediaType="video" />)
  expect(screen.getByTestId("model").textContent).toBe("132")
  rerender(<Harness initialModel="1" mediaType="image" />)
  expect(screen.getByTestId("model").textContent).toBe("130")
})

test("作品の編集では前回のモデルで作品のモデルを上書きしない", () => {
  localStorage.setItem("selectedModel", "130")
  render(
    <Harness initialModel="122" mediaType="image" restoreLastModel={false} />,
  )
  expect(screen.getByTestId("model").textContent).toBe("122")
})

test("よく使うモデルを押すと選ばれ、投稿の種類に合うものだけ出る", () => {
  localStorage.setItem("aiModelUsage", usage(["195", "122", "130"]))
  render(<Harness initialModel="1" mediaType="image" />)
  expect(screen.queryByRole("button", { name: "Kling AI" })).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "FLUX.2" }))
  expect(screen.getByTestId("model").textContent).toBe("122")
  expect(
    screen.getByRole("button", { name: "FLUX.2" }).getAttribute("aria-pressed"),
  ).toBe("true")
})

test("よく使うモデルから外せる", () => {
  localStorage.setItem("aiModelUsage", usage(["122"]))
  render(<Harness initialModel="1" mediaType="image" />)
  fireEvent.click(
    screen.getByRole("button", { name: "よく使うモデルから外す" }),
  )
  expect(screen.queryByRole("button", { name: "FLUX.2" })).toBeNull()
  expect(localStorage.getItem("aiModelUsage")).toBe("[]")
})

test("一覧はまとまりごとに畳め、選んでいるモデルのまとまりだけが最初に開いている", () => {
  localStorage.setItem("selectedModel", "130")
  render(<Harness initialModel="1" mediaType="image" />)
  fireEvent.click(screen.getByRole("combobox"))
  // 選んでいる WAI の SDXL系は開き、FLUX の入るまとまりは畳んである。画像の投稿なので動画は無い
  expect(screen.getByRole("button", { name: /WAI-illustrious/ })).toBeTruthy()
  expect(screen.queryByRole("button", { name: /^FLUX\.2/ })).toBeNull()
  expect(screen.queryByRole("button", { name: /^動画/ })).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: /FLUX・Qwen・Z-Image/ }))
  fireEvent.click(screen.getByRole("button", { name: /^FLUX\.2/ }))
  expect(screen.getByTestId("model").textContent).toBe("122")
  // 開け閉めは覚えておく
  expect(
    JSON.parse(localStorage.getItem("aiModelCollapsed") ?? "[]"),
  ).not.toContain("modern")
})

test("検索しているときは畳んだまとまりも広げる", () => {
  render(<Harness initialModel="1" mediaType="image" />)
  fireEvent.change(screen.getByPlaceholderText("フィルター"), {
    target: { value: "flux" },
  })
  fireEvent.click(screen.getByRole("combobox"))
  expect(screen.getByRole("button", { name: /^FLUX\.2/ })).toBeTruthy()
})
