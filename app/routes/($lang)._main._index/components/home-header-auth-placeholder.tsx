import { useLingui } from "@lingui/react/macro"
import { BellIcon } from "lucide-react"
import { Link } from "~/lib/app/locale-router"

/**
 * プロフィールのアイコンの読み込み前の表示（前回のアイコンを CSS 変数で出す）
 * 値は head のスクリプトが描画前に入れる（app/utils/header-user-snapshot.ts）
 */
export function HomeHeaderAvatarPlaceholder() {
  return (
    <div className="aip-auth-avatar size-10 shrink-0 rounded-full bg-gray-200 dark:bg-gray-700" />
  )
}

/**
 * ログインの確認が終わるまでのヘッダー右上
 * ログイン中ならお知らせとアイコン、そうでなければログインボタンを、確認を待たずに出す
 */
export function HomeHeaderAuthPlaceholder() {
  const { t } = useLingui()

  return (
    <>
      <div className="aip-auth-user flex shrink-0 items-center gap-1.5">
        <div className="aip-auth-bell-box flex size-10 items-center max-[359px]:size-9 justify-center rounded-full bg-gray-200 dark:bg-gray-700">
          <BellIcon className="aip-auth-bell size-5" />
        </div>
        <HomeHeaderAvatarPlaceholder />
      </div>
      <div className="aip-auth-guest items-center gap-0.5 md:ml-1 md:gap-1">
        {/* PC の「その他」メニューの場所（スマホでは左のメニューにある） */}
        <div className="hidden md:block md:size-10" />
        <Link
          to="/login"
          // 準備の途中で押されたら、移動せずに準備のあとダイアログを開く（app/lib/defer-hydration.ts）
          data-login-link=""
          className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-md bg-primary px-4 font-medium text-primary-foreground text-sm max-[399px]:px-3"
        >
          {t({ message: `ログイン`, context: "Login" })}
        </Link>
      </div>
    </>
  )
}
