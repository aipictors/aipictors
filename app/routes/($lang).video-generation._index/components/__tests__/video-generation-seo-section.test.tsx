import { afterEach, expect, test } from "bun:test"
import { cleanup, render } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { META } from "~/config"
import { VideoGenerationSeoSection } from "~/routes/($lang).video-generation._index/components/video-generation-seo-section"

afterEach(() => {
  cleanup()
})

const renderSection = () => {
  return render(
    <MemoryRouter>
      <VideoGenerationSeoSection />
    </MemoryRouter>,
  )
}

test("動画生成ページは検索に出す（noindex にしない）", () => {
  expect(META.VIDEO_GENERATION.isIndex).toBe(true)
})

test("紹介の見出し・料金・FAQ を本文に出し、JSON-LD に WebApplication と FAQPage を入れる", async () => {
  const { container, findByText } = renderSection()
  await findByText("AI動画生成（画像から・文章から）")
  const text = container.textContent ?? ""
  expect(text).toContain("1秒あたり20プレミアムコイン")
  expect(text).toContain("1秒あたり120プレミアムコイン")
  expect(text).toContain("ライト月3本・スタンダード月10本・プレミアム月25本")
  expect(container.querySelectorAll("details").length).toBeGreaterThanOrEqual(4)
  const jsonLd = Array.from(
    container.querySelectorAll('script[type="application/ld+json"]'),
  )
    .map((script) => script.textContent ?? "")
    .join("\n")
  expect(jsonLd).toContain('"WebApplication"')
  expect(jsonLd).toContain('"FAQPage"')
})

test("外部のモデル名は書かない", async () => {
  const { container, findByText } = renderSection()
  await findByText("AI動画生成（画像から・文章から）")
  expect(container.textContent ?? "").not.toMatch(/xai|grok/i)
})
