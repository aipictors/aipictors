import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import { LockIcon } from "lucide-react"
import { useContext } from "react"
import { toast } from "sonner"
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
  /**
   * 隣のボタンとのあいだに区切り線を入れる側（並び替え・表示の切り替えと押し間違えないように離す）
   */
  divider?: "start" | "end"
  className?: string
}

const TOAST_ID = "viewer-rating-toggle"

/**
 * 一覧の上の「R-15」「R18G」スイッチ
 * 閲覧制限の設定で出せる区分だけを、その場で出したり隠したりする（設定は変えず、この端末に記憶する）。
 * 設定で出さないことにしている区分は鍵の印で出し、押すと設定画面への案内を出す。
 * 並び替えや表示の切り替えと見分けがつくよう、区分の色のスイッチの形にして区切り線で離し、
 * 押したあとは「元に戻す」付きの通知を出す（押し間違えてもすぐ戻せる）。
 * 設定 > 年齢制限 で出さないことにした端末では出さない
 */
export function ViewerRatingToggle(props: Props): React.ReactNode {
  const { t } = useLingui()
  const location = useLocation()
  const localePrefix = getLocalePrefix(location.pathname)
  const authContext = useContext(AuthContext)
  const viewerRatings = useViewerRatings()

  if (!viewerRatings.isRatingToggleVisible) {
    return null
  }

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

  const apply = (nextIsOn: boolean) => {
    if (isAnonymousR18g) {
      setAnonymousR18gEnabled(nextIsOn)
      setR18gHidden(false)
      return
    }
    if (isSensitive) {
      setR18gHidden(!nextIsOn)
      return
    }
    setR15Hidden(!nextIsOn)
  }

  const onToggle = () => {
    const nextIsOn = !isOn
    apply(nextIsOn)
    const message = isSensitive
      ? nextIsOn
        ? t`R18Gの作品を表示します`
        : t`R18Gの作品を隠しました`
      : nextIsOn
        ? t`R-15の作品を表示します`
        : t`R-15の作品を隠しました`
    toast(message, {
      id: TOAST_ID,
      duration: 4000,
      action: {
        label: t`元に戻す`,
        onClick: () => apply(!nextIsOn),
      },
    })
  }

  const divider = <span aria-hidden className="h-5 w-px shrink-0 bg-border" />

  const chipClassName = cn(
    "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border pr-1.5 pl-2.5 font-semibold text-xs tabular-nums transition-colors motion-reduce:transition-none",
    isOn
      ? isSensitive
        ? "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300"
        : "border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-300"
      : "border-border border-dashed bg-background text-muted-foreground hover:text-foreground",
  )

  const trackClassName = cn(
    "relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors motion-reduce:transition-none",
    isOn
      ? isSensitive
        ? "bg-rose-500"
        : "bg-amber-500"
      : "bg-muted-foreground/30",
  )

  const button = isLockedBySetting ? (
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
          className={cn(chipClassName, "pr-2.5 opacity-60", props.className)}
        >
          {label}
          <LockIcon className="size-3" />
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
  ) : (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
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
      className={cn(chipClassName, props.className)}
    >
      {label}
      <span aria-hidden className={trackClassName}>
        <span
          className={cn(
            "size-3 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none",
            isOn ? "translate-x-3.5" : "translate-x-0.5",
          )}
        />
      </span>
    </button>
  )

  if (!props.divider) {
    return button
  }

  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 sm:gap-3">
      {props.divider === "start" && divider}
      {button}
      {props.divider === "end" && divider}
    </span>
  )
}
