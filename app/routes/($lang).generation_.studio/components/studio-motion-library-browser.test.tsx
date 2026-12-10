import { afterEach, beforeAll, expect, mock, test } from "bun:test"
import { i18n } from "@lingui/core"
import { I18nProvider } from "@lingui/react"
import { act, cleanup, fireEvent, render } from "@testing-library/react"
import { createStandingPose } from "~/routes/($lang).generation._index/utils/scene-3d"
import { StudioMotionLibraryBrowser } from "~/routes/($lang).generation_.studio/components/studio-motion-library-browser"
import sample from "~/routes/($lang).generation_.studio/utils/__fixtures__/studio-motion-library-sample.json"
import {
  encodeStudioMotionClip,
  type StudioMotionFrame,
} from "~/routes/($lang).generation_.studio/utils/studio-motion-library-data"

/** 合成クリップ: コマ番号を右腕の角度にする（どのコマが当たったか分かるように） */
const makeClip = (count: number) =>
  encodeStudioMotionClip(
    Array.from({ length: count }, (_, index) => {
      const pose = createStandingPose()
      pose.rightUpperArm = { pitch: 0, roll: index * 2, yaw: 0 }
      return {
        pose,
        liftY: 0,
        isSeated: false,
        isLying: false,
        isFloor: false,
        isFist: false,
      }
    }),
  )

const requests: string[] = []
const originalFetch = globalThis.fetch

beforeAll(() => {
  i18n.loadAndActivate({ locale: "ja", messages: {} })
})

afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  requests.length = 0
})

const mockFetch = () => {
  globalThis.fetch = mock(async (input: RequestInfo | URL) => {
    const url = String(input)
    requests.push(url)
    if (url.endsWith(".json")) return Response.json(sample)
    const clip = sample.clips.find((item) => url.endsWith(item.file))
    if (clip === undefined) return new Response("", { status: 404 })
    return new Response(makeClip(clip.frames))
  }) as unknown as typeof fetch
}

const flush = async () => {
  for (let i = 0; i < 4; i++) {
    await act(() => new Promise((resolve) => setTimeout(resolve, 5)))
  }
}

const setup = () => {
  const previews: (StudioMotionFrame | null)[] = []
  const commits: StudioMotionFrame[] = []
  const view = render(
    <I18nProvider i18n={i18n}>
      <StudioMotionLibraryBrowser
        onPreview={(frame) => previews.push(frame)}
        onCommit={(frame) => commits.push(frame)}
      />
    </I18nProvider>,
  )
  return { view, previews, commits }
}

test("開いたときは manifest だけ読み、選んだクリップを 1 本だけ読む", async () => {
  mockFetch()
  const { view, previews, commits } = setup()
  await flush()
  expect(requests.length).toBe(1)
  expect(view.getAllByTestId("studio-motion-item").length).toBe(
    sample.clips.length,
  )

  // 検索（クライアントで）
  fireEvent.change(view.getByTestId("studio-motion-search"), {
    target: { value: "ジャンプ" },
  })
  expect(view.getAllByTestId("studio-motion-item").length).toBe(1)
  expect(requests.length).toBe(1)

  // 選ぶとそのクリップだけ読み、中ほどのコマを当てる（jump/0 は 20 コマ → 10）
  fireEvent.click(view.getByTestId("studio-motion-item"))
  await flush()
  expect(requests.length).toBe(2)
  expect(requests[1]).toEndWith("clips/jump-0.test.bin")
  expect(
    Math.abs((previews.at(-1)?.pose.rightUpperArm.roll ?? 0) - 20),
  ).toBeLessThanOrEqual(1.5)

  // コマ送り ±1
  fireEvent.click(view.getByTestId("studio-motion-next"))
  await flush()
  expect(
    Math.abs((previews.at(-1)?.pose.rightUpperArm.roll ?? 0) - 22),
  ).toBeLessThanOrEqual(1.5)
  fireEvent.click(view.getByTestId("studio-motion-prev"))
  fireEvent.click(view.getByTestId("studio-motion-prev"))
  await flush()
  expect(
    Math.abs((previews.at(-1)?.pose.rightUpperArm.roll ?? 0) - 18),
  ).toBeLessThanOrEqual(1.5)

  // スライダー
  fireEvent.change(view.getByTestId("studio-motion-slider"), {
    target: { value: "3" },
  })
  await flush()
  expect(
    Math.abs((previews.at(-1)?.pose.rightUpperArm.roll ?? 0) - 6),
  ).toBeLessThanOrEqual(1.5)

  // 確定（元に戻すプレビューは出さない）
  fireEvent.click(view.getByTestId("studio-motion-commit"))
  await flush()
  expect(commits.length).toBe(1)
  expect(
    Math.abs((commits[0].pose.rightUpperArm.roll ?? 0) - 6),
  ).toBeLessThanOrEqual(1.5)
  expect(previews.includes(null)).toBe(false)
  expect(view.queryByTestId("studio-motion-player")).toBeNull()

  // 同じクリップをもう一度選んでもキャッシュから（読み直さない）
  fireEvent.click(view.getByTestId("studio-motion-item"))
  await flush()
  expect(requests.length).toBe(2)

  // キャンセルで元に戻す
  fireEvent.click(view.getByTestId("studio-motion-cancel"))
  expect(previews.at(-1)).toBeNull()
})

test("閉じたらプレビューをやめる・出典を出せる", async () => {
  mockFetch()
  const { view, previews } = setup()
  await flush()
  fireEvent.click(view.getByTestId("studio-motion-credit-toggle"))
  expect(view.getByTestId("studio-motion-credits").textContent).toContain(
    "CC BY 4.0",
  )
  fireEvent.click(view.getAllByTestId("studio-motion-item")[0])
  await flush()
  view.unmount()
  expect(previews.at(-1)).toBeNull()
})
