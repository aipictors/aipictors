import { AppAnnouncementBanner } from "~/components/app/app-announcement-banner"
import { MainLandmarkContext } from "~/contexts/main-landmark-context"
import { useSidebar } from "~/contexts/sidebar-context"
import { useIsFooterHidden } from "~/hooks/use-footer-hidden"
import { useLayoutVariant } from "~/hooks/use-layout-variant"

type Props = Readonly<{
  outlet: React.ReactNode
  aside?: React.ReactNode
  header?: React.ReactNode
  footer?: React.ReactNode
  /** overflow-x-hidden だと中の sticky が効かないので clip にする */
  isStickyEnabled?: boolean
}>

/**
 * コンテンツ
 */
export function AppContents(props: Props): React.ReactNode {
  const { sidebarState } = useSidebar()
  const { showDesktop } = useLayoutVariant()
  // 読み足す一覧が続きを持っている間はフッターを出さない（app/hooks/use-footer-hidden.ts）
  const isFooterHidden = useIsFooterHidden()

  // サイドバーの状態に応じてマージンを調整
  const getContentMargin = () => {
    switch (sidebarState) {
      // aip-sidebar-expanded: 描画前にたたんだ状態の余白へ上書きする目印（app/utils/sidebar-state.ts）
      case "expanded":
        return "aip-sidebar-expanded sm:ml-[0px] md:ml-[232px] md:max-w-[calc(100vw-276px)] md:pl-10"
      case "collapsed":
        return "sm:ml-[0px] md:ml-[80px] md:max-w-[calc(100vw-104px)]"
      case "minimal":
        return "sm:ml-[0px] md:ml-[0px] md:max-w-full"
      default:
        return "aip-sidebar-expanded sm:ml-[0px] md:ml-[232px] md:max-w-[calc(100vw-276px)] md:pl-10"
    }
  }

  return (
    <>
      <div
        className={`flex min-w-0 px-2 ${props.isStickyEnabled ? "overflow-x-clip" : "overflow-x-hidden"}`}
      >
        {/* PC だけのサイドバー。スマホでは描画しない */}
        <div className="hidden md:block">{showDesktop && props.aside}</div>
        <div className="pointer-events-none fixed inset-x-0 top-0 z-20 h-24 bg-linear-gradient-top-to-bottom" />
        <div className="absolute top-0">{props.header && props.header}</div>
        <div className="w-full min-w-0 pt-16">
          <div className={`w-full ${getContentMargin()}`}>
            <AppAnnouncementBanner />
          </div>
          {/* 本文をあとから読むページでフッターが押し下げられないよう、最初から 1 画面分の高さを取る（CLS） */}
          <main
            id="main-content"
            className={`min-h-[calc(100svh-4rem)] w-full space-y-4 pb-4 ${getContentMargin()}`}
          >
            <MainLandmarkContext.Provider value={true}>
              {props.outlet}
            </MainLandmarkContext.Provider>
          </main>
          {/* PC では本文を読み終えるまで最初の描画を待つ目印（app/root.tsx の rel="expect"） */}
          <div id="main-content-end" hidden />
          {props.footer && (
            <div
              className={`w-full ${getContentMargin()} ${isFooterHidden ? "hidden" : ""}`}
            >
              {props.footer}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
