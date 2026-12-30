import { afterEach, beforeAll, expect, mock, test } from "bun:test"
import { i18n } from "@lingui/core"
import { I18nProvider } from "@lingui/react"
import { cleanup, fireEvent, render, renderHook } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import {
  GenerationRetentionExpiredOverlay,
  GenerationRetentionExpiringChip,
} from "~/routes/($lang).generation._index/components/generation-retention-badges"
import {
  closeGenerationPlanUpgrade,
  useGenerationPlanUpgradeRequest,
} from "~/routes/($lang).generation._index/utils/generation-plan-upgrade-store"

// ほかのテストの差し替え（locale-switcher.test.tsx の英語）が残っていても、日本語の日付で確かめる
mock.module("~/hooks/use-locale", () => ({ useLocale: () => "ja" }))

beforeAll(() => {
  i18n.loadAndActivate({ locale: "ja", messages: {} })
})

afterEach(() => {
  cleanup()
  closeGenerationPlanUpgrade()
})

const setup = (element: React.ReactNode) =>
  render(
    <MemoryRouter>
      <I18nProvider i18n={i18n}>{element}</I18nProvider>
    </MemoryRouter>,
  )

const readRequest = () =>
  renderHook(() => useGenerationPlanUpgradeRequest()).result.current

const completedAt = Date.parse("2026-06-01T12:00:00+09:00") / 1000

test("あと◯日を押すと、その画像を残せるプランと残る日付を案内する", () => {
  const view = setup(
    <GenerationRetentionExpiringChip
      daysLeft={2}
      completedAt={completedAt}
      currentPlan="LITE"
      restorePlan="STANDARD"
      isCompact={false}
    />,
  )
  fireEvent.click(view.getByRole("button", { name: /あと2日/ }))
  const request = readRequest()
  expect(request?.requiredPlan).toBe("STANDARD")
  expect(request?.title).toBe("この画像を残すにはスタンダードプランが必要です")
  // 今のプランでの期限と、過ぎても 30 日は残ること
  expect(request?.description).toContain("保存期限は2027年01月01日です")
  expect(request?.description).toContain("30日間はグレーで残り")
  expect(request?.planNotes?.STANDARD).toBe(
    "この画像は2027年06月01日まで残ります",
  )
})

test("どのプランでも延びない画像は、プランを勧めない", () => {
  const view = setup(
    <GenerationRetentionExpiringChip
      daysLeft={2}
      completedAt={completedAt}
      currentPlan="PREMIUM"
      restorePlan={null}
      isCompact={false}
    />,
  )
  const chip = view.getByRole("button")
  expect(chip.title).toBe("保護すると消えません")
  fireEvent.click(chip)
  expect(readRequest()).toBeNull()
})

test("期限切れの小さい表示（プラン名が出ない）でも、必要なプランを案内する", () => {
  const view = setup(
    <GenerationRetentionExpiredOverlay
      daysLeft={20}
      completedAt={completedAt}
      currentPlan={null}
      restorePlan="STANDARD"
      isCompact={true}
      isEditMode={false}
    />,
  )
  fireEvent.click(view.getByRole("button", { name: "復活" }))
  expect(readRequest()?.requiredPlan).toBe("STANDARD")
})
