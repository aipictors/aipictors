import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import { EyeIcon, EyeOffIcon } from "lucide-react"
import { useContext } from "react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import { AuthContext } from "~/contexts/auth-context"
import {
  setAnonymousR18gEnabled,
  setR15Hidden,
  setR18gHidden,
  useViewerRatings,
} from "~/hooks/use-viewer-ratings"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { getLocalePrefix } from "~/routes/($lang)._main._index/utils/content-rating-path"

type Props = {
  /**
   * normal: 全年齢の一覧（R-15 を出す・隠す）
   * sensitive: R18 の一覧（R18G を出す・隠す）
   */
  mode: "normal" | "sensitive"
  className?: string
}

const chipClassName = (isOn: boolean) =>
  cn(
    "inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-full border px-3 font-medium text-xs transition-colors active:scale-95 motion-reduce:transition-none",
    isOn
      ? "border-foreground bg-foreground text-background"
      : "border-border bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground",
  )

/**
 * 一覧の上の「R-15」「R18G」ボタン
 * 閲覧制限の設定で出せる区分だけを、その場で出したり隠したりする（設定は変えず、この端末に記憶する）。
 * 設定で出さないことにしている区分はグレーで出し、押すと設定画面への案内を出す
 */
export function ViewerRatingToggle(props: Props): React.ReactNode {
  const { t } = useLingui()
  const location = useLocation()
  const localePrefix = getLocalePrefix(location.pathname)
  const authContext = useContext(AuthContext)
  const viewerRatings = useViewerRatings()

  const isSensitive = props.mode === "sensitive"
  const label = isSensitive ? "R18G" : "R-15"

  const canShow = isSensitive
    ? viewerRatings.canShowR18g
    : viewerRatings.canShowR15
  const isHidden = isSensitive
    ? viewerRatings.isR18gHidden
    : viewerRatings.isR15Hidden
  const isOn = canShow && !isHidden

  // ログインしていない人の R18G は端末の表示設定がそのまま設定なので、ここで切り替える
  const isAnonymousR18g = isSensitive && authContext.isNotLoggedIn

  // 設定で出さないことにしている（ログイン中の人だけ。確認中はグレーにしない）
  const isLockedBySetting =
    authContext.isLoggedIn && viewerRatings.isReady && !canShow

  const onToggle = () => {
    if (isAnonymousR18g) {
      setAnonymousR18gEnabled(!isOn)
      setR18gHidden(false)
      return
    }
    if (isSensitive) {
      setR18gHidden(isOn)
      return
    }
    setR15Hidden(isOn)
  }

  const Icon = isOn ? EyeIcon : EyeOffIcon

  if (isLockedBySetting) {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-disabled={true}
            aria-label={
              isSensitive
                ? t`R18G作品は設定で非表示になっています`
                : t`R-15作品は設定で非表示になっています`
            }
            className={cn(
              chipClassName(false),
              "cursor-pointer opacity-50 hover:border-border hover:text-muted-foreground",
              props.className,
            )}
          >
            <EyeOffIcon className="size-3.5" />
            {label}
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-64 space-y-2 text-sm">
          <p>
            {isSensitive
              ? t`閲覧制限の設定で、R18G作品を表示しないようにしています。`
              : t`閲覧制限の設定で、R-15作品を表示しないようにしています。`}
          </p>
          <Link
            to={`${localePrefix}/settings/restriction`}
            className="inline-block font-medium text-clear-bright-blue underline-offset-2 hover:underline"
          >
            {t`設定を変更する`}
          </Link>
        </PopoverContent>
      </Popover>
    )
  }

  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={onToggle}
      title={
        isSensitive
          ? isOn
            ? t`R18G作品を表示中（押すと隠します）`
            : t`R18G作品を隠しています（押すと表示します）`
          : isOn
            ? t`R-15作品を表示中（押すと隠します）`
            : t`R-15作品を隠しています（押すと表示します）`
      }
      className={cn(chipClassName(isOn), props.className)}
    >
      <Icon className="size-3.5" />
      {label}
    </button>
  )
}
