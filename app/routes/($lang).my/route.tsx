import { AppCommonLayout } from "~/components/app/app-common-layout"
import { AppLoadingPage } from "~/components/app/app-loading-page"
import { LoginPage } from "~/components/page/login-page"
import { AuthContext } from "~/contexts/auth-context"
import { OfficialCalendarLink } from "~/routes/($lang).my/components/official-calendar-link"
import { MyContents } from "~/routes/($lang).my/components/my-contents"
import { Outlet, useLocation } from "@remix-run/react"
import { Suspense, useContext } from "react"

export default function MyLayout() {
  const authContext = useContext(AuthContext)
  const location = useLocation()

  if (authContext.isLoading) {
    return null
  }

  // ログインしていないと真っ白だった
  if (authContext.isNotLoggedIn) {
    // 公式のカレンダーはログインなしでも保存できるので、そのページを案内する
    const isCalendar = /\/my\/(?:calendar|perks)\/?$/.test(location.pathname)
    return (
      <AppCommonLayout
        outlet={
          <>
            {isCalendar && <OfficialCalendarLink />}
            <LoginPage />
          </>
        }
      />
    )
  }

  return (
    <Suspense fallback={<AppLoadingPage />}>
      {/* ページ送りとメニューを画面に固定するので、横のはみ出しは clip で止める */}
      <AppCommonLayout
        isStickyEnabled
        outlet={<MyContents outlet={<Outlet />} />}
      />
    </Suspense>
  )
}
