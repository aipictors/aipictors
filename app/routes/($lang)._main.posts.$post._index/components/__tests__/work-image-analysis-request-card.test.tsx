import { expect, mock, test } from "bun:test"
import { renderToStaticMarkup } from "react-dom/server"
import { WorkImageAnalysisRequestCard } from "../work-image-analysis-request-card"

// 本物のモジュールを残して一部だけ差し替える（mock.module はテストファイルをまたいで残るため）
const apolloActual = await import("@apollo/client/index")

mock.module("@apollo/client/index", () => ({
  ...apolloActual,
  useMutation: () => [async () => ({}), { loading: false }],
}))

const sonnerActual = await import("sonner")

mock.module("sonner", () => ({
  ...sonnerActual,
  toast: {
    success: () => undefined,
    error: () => undefined,
  },
}))

mock.module("~/hooks/use-content-text", () => {
  // 日本語の画面の投稿者の文（そのまま出す）
  const content = {
    isEnglish: false,
    workTitle: (title: string) => title,
    text: (jaText?: string | null) => jaText ?? "",
    tag: (name: string) => name,
    value: (jaText: string) => jaText,
    pick: <T,>(ja: T) => ja,
  }
  return {
    useContentText: () => content,
    createContentText: () => content,
    containsJapanese: () => false,
  }
})

test("投稿者で再依頼可能な場合はボタンが有効で表示される", () => {
  const html = renderToStaticMarkup(
    <WorkImageAnalysisRequestCard
      workId="1"
      isOwner={true}
      canRequestImageAnalysis={true}
      imageAnalysisRequestReason={null}
      imageAnalysisRequestAvailableAt={null}
      imageAnalysisRemainingRequestsToday={2}
    />,
  )

  expect(html).toContain("本日の残り回数: 2")
  expect(html).not.toContain('disabled=""')
})

test("cooldown 中は次回可能日時が表示されてボタンが無効になる", () => {
  const availableAt = Math.floor(
    new Date("2026-06-03T10:00:00+09:00").getTime() / 1000,
  )

  const html = renderToStaticMarkup(
    <WorkImageAnalysisRequestCard
      workId="1"
      isOwner={true}
      canRequestImageAnalysis={false}
      imageAnalysisRequestReason="COOLDOWN"
      imageAnalysisRequestAvailableAt={availableAt}
      imageAnalysisRemainingRequestsToday={3}
    />,
  )

  expect(html).toContain("AI判定の再依頼は")
  expect(html).toContain('disabled=""')
})

test("投稿者でない場合は表示されない", () => {
  const html = renderToStaticMarkup(
    <WorkImageAnalysisRequestCard
      workId="1"
      isOwner={false}
      canRequestImageAnalysis={true}
      imageAnalysisRequestReason={null}
      imageAnalysisRequestAvailableAt={null}
      imageAnalysisRemainingRequestsToday={3}
    />,
  )

  expect(html).toBe("")
})
