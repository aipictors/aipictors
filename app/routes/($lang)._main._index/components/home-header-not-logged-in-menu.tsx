import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import {
  EllipsisVerticalIcon,
  MoonIcon,
  SettingsIcon,
  SunIcon,
} from "lucide-react"
import { useContext } from "react"
import { ListLikeCountMenuItem } from "~/components/list-like-count-menu-item"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { useTheme } from "~/components/theme-provider"
import { Button } from "~/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { AuthContext } from "~/contexts/auth-context"
import { LocaleDropdownSub } from "~/components/locale-switcher"

type Props = {
  /** row: 左のメニューの中に、文字つきの行として出す（スマホ） */
  variant?: "icon" | "row"
}

export const HomeHeaderNotLoggedInMenu = (props: Props) => {
  const authContext = useContext(AuthContext)

  const { theme, setTheme } = useTheme()

  const location = useLocation()

  const setColorTheme = (newMode: string) => {
    if (newMode === "system") {
      setTheme(newMode)
      return
    }
    if ((theme === "system" || theme === "dark") && newMode === "light") {
      setTheme(newMode)
      return
    }
    if ((theme === "system" || theme === "light") && newMode === "dark") {
      setTheme(newMode)
      return
    }
    // テーマ適用中→"light-blue"、"dark-blue"等同色でのダーク、ライト切り替え
    const suffix = theme?.replace(/(light|dark)-/, "-")
    const colorSuffix = suffix ?? ""
    setTheme(newMode + colorSuffix)
  }
  const setMode = (theme: string) => {
    if (theme === "system" || theme === "light" || theme === "dark") {
      return theme
    }
    if (theme.startsWith("light-")) {
      return "light"
    }
    if (theme.startsWith("dark-")) {
      return "dark"
    }
    return "system"
  }
  const mode = setMode(theme ? theme?.toString() : "system")

  const getThemeIcon = () => {
    return theme?.endsWith("dark") ? (
      <MoonIcon className="mr-2 inline-block w-4" />
    ) : (
      <SunIcon className="mr-2 inline-block w-4" />
    )
  }

  const { t } = useLingui()

  // const isSensitiveToggleVisible = location.pathname !== "/generation"

  // R18モードの状態を検出
  const _isR18Mode = /\/r($|\/)/.test(location.pathname)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {props.variant === "row" ? (
          <button
            type="button"
            className="flex w-full items-center rounded-md px-3 py-2 font-medium text-muted-foreground text-sm transition-colors hover:bg-muted/20 hover:text-foreground"
          >
            <SettingsIcon className="size-5 shrink-0" />
            <span className="ml-3">{t`テーマ・言語`}</span>
          </button>
        ) : (
          <Button
            variant={"ghost"}
            size={"icon"}
            className="size-9 md:size-10"
            aria-label={t`その他のメニュー`}
          >
            <EllipsisVerticalIcon className="w-16" />
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            {getThemeIcon()}
            {t({ message: `テーマ`, context: "theme" })}
          </DropdownMenuSubTrigger>
          <DropdownMenuPortal>
            <DropdownMenuSubContent>
              <DropdownMenuLabel>{t`テーマ変更`}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={mode}
                onValueChange={(newMode) => {
                  setColorTheme(newMode)
                }}
              >
                <DropdownMenuRadioItem value="system">
                  {t`デバイスモード使用`}
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="light">
                  {t`ライト`}
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark">
                  {t`ダーク`}
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <LoginDialogButton
                label={t`カラーの設定`}
                isLoading={authContext.isLoading || authContext.isLoggedIn}
                isWidthFull={true}
                description={t`ログインして、カラーの設定を変更してみましょう！`}
                triggerChildren={
                  <div className="cursor-pointer px-2">
                    <SettingsIcon className="mr-2 inline-block w-4" />
                    <span>{t`その他のカラー`}</span>
                  </div>
                }
              />
            </DropdownMenuSubContent>
          </DropdownMenuPortal>
        </DropdownMenuSub>
        <LocaleDropdownSub />
        <ListLikeCountMenuItem iconClassName="mr-2 inline-block w-4" />
        {/* {isSensitiveToggleVisible && <DropdownMenuSeparator />}
        {isSensitiveToggleVisible && (
          <div className="px-2 py-1.5">
            <SensitiveToggle variant="compact" className="w-full" />
          </div>
        )} */}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
