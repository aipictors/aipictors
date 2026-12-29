import { afterEach, beforeAll, expect, mock, test } from "bun:test"
import { i18n } from "@lingui/core"
import { I18nProvider } from "@lingui/react"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { MemoryRouter } from "react-router-dom"

// 他のテストでも読まれるモジュールは、本物の export を残して必要なものだけ差し替える
const actualModels = await import("~/components/user-models/use-user-models")
mock.module("~/components/user-models/use-user-models", () => ({
  ...actualModels,
  useMyUserModels: () => ({ data: { planType: "FREE", models: [] } }),
}))
const actualImageUploader = await import(
  "~/components/user-models/use-image-uploader"
)
mock.module("~/components/user-models/use-image-uploader", () => ({
  ...actualImageUploader,
  useModelImageUploader: () => ({
    isReady: true,
    upload: async () => "https://example.com/thumbnail.webp",
  }),
}))
const enqueued: { fields: { thumbnailUrl: string | null } }[] = []
const actualQueue = await import("~/lib/user-models/upload-queue")
mock.module("~/lib/user-models/upload-queue", () => ({
  ...actualQueue,
  enqueueUserModelUpload: (input: (typeof enqueued)[number]) => {
    enqueued.push(input)
    return "job"
  },
}))

const { ModelLibraryUploadDialog } = await import(
  "../model-library-upload-dialog"
)

const safetensorsFile = () => {
  const header = new TextEncoder().encode(
    JSON.stringify({ __metadata__: { ss_output_name: "maya" } }),
  )
  const length = new Uint8Array(8)
  new DataView(length.buffer).setBigUint64(0, BigInt(header.length), true)
  return new File([length, header, new Uint8Array(16)], "maya.safetensors")
}

beforeAll(() => {
  i18n.loadAndActivate({ locale: "ja", messages: {} })
})

afterEach(() => {
  cleanup()
  enqueued.length = 0
})

test("サムネイルを選ぶまでアップロードできず、選んだ画像を thumbnailUrl に入れて送る", async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <I18nProvider i18n={i18n}>
        <MemoryRouter>
          <ModelLibraryUploadDialog
            file={safetensorsFile()}
            remainingCount={0}
            onDone={() => {}}
          />
        </MemoryRouter>
      </I18nProvider>
    </QueryClientProvider>,
  )
  const submit = await screen.findByRole("button", { name: "アップロード" })
  await screen.findByText("サムネイル")
  fireEvent.click(await screen.findByRole("button", { name: /自分で作った/ }))
  // 作者を選んでも、サムネイルがなければ送れない
  expect(submit.hasAttribute("disabled")).toBe(true)

  const input = document.querySelector(
    'input[type="file"][accept^="image/"]',
  ) as HTMLInputElement
  fireEvent.change(input, {
    target: { files: [new File(["i"], "a.png", { type: "image/png" })] },
  })
  await waitFor(() => expect(submit.hasAttribute("disabled")).toBe(false))

  fireEvent.click(submit)
  expect(enqueued).toHaveLength(1)
  expect(enqueued[0]?.fields.thumbnailUrl).toBe(
    "https://example.com/thumbnail.webp",
  )
})
