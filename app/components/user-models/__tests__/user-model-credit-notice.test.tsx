import { expect, mock, test } from "bun:test"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"

const realClient = await import("~/lib/user-models/client")
mock.module("~/lib/user-models/client", () => ({
  ...realClient,
  fetchUserModel: async (id: string) => ({
    id,
    name: id === "needcredit" ? "Credit LoRA" : "Free LoRA",
    sourceCreator: id === "needcredit" ? "author_a" : null,
    sourceLicense: { allowNoCredit: id === "needcredit" ? false : true },
  }),
}))

const { UserModelCreditNotice } = await import("../user-model-credit-notice")

const wrap = (ui: React.ReactNode) =>
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>
    </MemoryRouter>,
  )

test("投稿画面: 作者名の記載を求めるモデルを使ったときだけ案内を出し、生成情報の公開に合わせて文を変える", async () => {
  wrap(
    <UserModelCreditNotice
      texts={["1girl, <lora:user_needcredit:0.8>, <lora:user_free:0.5>"]}
      isGenerationPublic={false}
    />,
  )
  expect(await screen.findByText("Credit LoRA")).toBeTruthy()
  expect(screen.queryByText("Free LoRA")).toBeNull()
  expect(screen.getByText(/author_a/)).toBeTruthy()
  expect(
    screen.getByText(/キャプションにモデル名と作者名を書いてください/),
  ).toBeTruthy()
})

test("投稿画面: 記載を求めるモデルがなければ何も出さない", async () => {
  const { container } = wrap(
    <UserModelCreditNotice
      texts={["1girl, <lora:user_free:0.5>"]}
      isGenerationPublic={true}
    />,
  )
  await new Promise((r) => setTimeout(r, 50))
  expect(container.textContent).toBe("")
})
