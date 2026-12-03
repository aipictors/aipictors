import { fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, mock, test } from "bun:test"
import { getLocaleConfig } from "~/lib/i18n/locales"

mock.module("~/hooks/use-locale", () => ({ useLocale: () => "en" }))
mock.module("~/hooks/use-locale-switch", () => ({
  useLocaleSwitch: () => ({
    locale: "en",
    items: [getLocaleConfig("ja"), getLocaleConfig("en")],
    hrefFor: (code: string) => (code === "ja" ? "/" : `/${code}`),
    onLinkClick: () => () => {},
  }),
}))

const { LOCALE_MENU_INLINE_QUERY, LocaleDropdownSub } = await import(
  "~/components/locale-switcher"
)
const { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } = await import(
  "~/components/ui/dropdown-menu"
)

const originalMatchMedia = window.matchMedia

const setScreen = (isNarrow: boolean) => {
  window.matchMedia = ((query: string) => ({
    matches: query === LOCALE_MENU_INLINE_QUERY && isNarrow,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia
}

const renderMenu = () =>
  render(
    <DropdownMenu open>
      <DropdownMenuTrigger>menu</DropdownMenuTrigger>
      <DropdownMenuContent>
        <LocaleDropdownSub />
      </DropdownMenuContent>
    </DropdownMenu>,
  )

afterEach(() => {
  window.matchMedia = originalMatchMedia
})

describe("LocaleDropdownSub", () => {
  test("スマホでは横のサブメニューにせず、メニューの中に一覧を開く（画面の左外にはみ出して日本語が選べなくなるため）", () => {
    setScreen(true)
    renderMenu()
    expect(screen.queryByText("日本語")).toBeNull()
    const trigger = screen.getByRole("menuitem", { name: /Language/ })
    expect(trigger.getAttribute("aria-haspopup")).toBeNull()
    fireEvent.click(trigger)
    const ja = screen.getByText("日本語").closest("a")
    expect(ja?.getAttribute("href")).toBe("/")
    // 一覧は元のメニューの中にある
    expect(trigger.parentElement?.contains(ja as Node)).toBe(true)
  })

  test("PC では今までどおり横のサブメニューにする", () => {
    setScreen(false)
    renderMenu()
    const trigger = screen.getByRole("menuitem", { name: /Language/ })
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu")
  })
})
