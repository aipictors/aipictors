import { Suspense } from "react"
import { useMediaQuery } from "usehooks-ts"
import { AppLoadingPage } from "~/components/app/app-loading-page"
import { MemberThanksBanner } from "~/components/member-thanks-banner"
import {
  NewMemberGuide,
  PlanEndingNotice,
} from "~/components/plus-member-notice"
import { ResizablePanelWithMemory } from "~/components/resizable-panel-with-memory"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "~/components/ui/resizable"
import { GenerationAnnouncementBanner } from "~/routes/($lang).generation._index/components/generation-announcement-banner"
import { GenerationConfigContext } from "~/routes/($lang).generation._index/contexts/generation-config-context"

type Props = {
  header: React.ReactNode
  main: React.ReactNode
  aside: React.ReactNode
  asideHeader: React.ReactNode
  menu: React.ReactNode
  footer: React.ReactNode
  /**
   * PC の左カラム（プロンプトと設定をまとめたもの）。
   * 指定すると PC では「左: 設定 / 右: 結果」の2カラムで表示する（履歴詳細は右カラム）
   */
  settings?: React.ReactNode
  /**
   * スマホ（md 未満）の画面。指定するとアプリの生成タブと同じ構成で出す
   */
  mobile?: React.ReactNode
  /**
   * PC（md 以上）の 3 カラムの画面。指定すると状態に関わらずこれを出す（中の出し分けは GenerationThreeColumnView）
   */
  threeColumn?: React.ReactNode
}

/**
 * メイン領域に履歴詳細を出す状態（2カラムでは右カラムに表示する）
 */
const mainPreviewStates = ["HISTORY_VIEW_ON_MAIN_AND_HEADER"]

/**
 * 画像生成画面
 */
export function GenerationView(props: Props) {
  const state = GenerationConfigContext.useSelector((snap) => {
    return snap.value
  })

  /**
   * スマホの場合リサイザーなし
   */
  if (!useMediaQuery("(min-width: 768px)")) {
    if (props.mobile) return <>{props.mobile}</>
    return (
      <div className="flex flex-col space-y-2 pb-44">
        <GenerationAnnouncementBanner />
        <MemberThanksBanner />
        <PlanEndingNotice variant="banner" />
        <NewMemberGuide />
        <main className="flex flex-col gap-2 overflow-hidden pb-4 md:flex-row">
          <div className="flex flex-col gap-y-2">
            {props.header}
            {props.main}
          </div>
          <div className="flex-1 overflow-hidden">
            <div className="mx-2">{props.asideHeader}</div>
            {props.aside}
          </div>
        </main>
        {props.footer}
      </div>
    )
  }

  if (props.threeColumn) {
    return <>{props.threeColumn}</>
  }

  if (state === "HISTORY_LIST_FULL" || state === "WORK_LIST_FULL") {
    return (
      <div className="flex flex-col space-y-2 md:h-[calc(100vh-72px)]">
        <GenerationAnnouncementBanner />
        <MemberThanksBanner />
        <PlanEndingNotice variant="banner" />
        <NewMemberGuide />
        <main className="flex h-full flex-col gap-4 overflow-hidden md:flex-row">
          <ResizablePanelGroup direction="horizontal">
            <ResizablePanel className="flex flex-col gap-y-2 lg:min-w-80 xl:min-w-80">
              {props.asideHeader}
              {props.aside}
            </ResizablePanel>
          </ResizablePanelGroup>
        </main>
        {props.footer}
      </div>
    )
  }

  if (props.settings) {
    const isMainPreview = mainPreviewStates.includes(String(state))
    return (
      // 上下に少し余白を取り、下のリンクまで画面の高さに収める（main が h-full だとリンクが画面の下にはみ出していた）
      <div className="flex flex-col space-y-2 md:h-[calc(100dvh-72px)] md:pt-4 md:pb-2">
        <GenerationAnnouncementBanner />
        <MemberThanksBanner />
        <PlanEndingNotice variant="banner" />
        <NewMemberGuide />
        <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden md:flex-row">
          <ResizablePanelGroup direction="horizontal">
            <ResizablePanelWithMemory
              id="generation-settings-column"
              className="flex flex-col"
              // 幅は CSS の min-w でなく % で縛る（CSS の最低幅と食い違うと、左メニューぶん狭い画面でつまみが動かなくなる）
              minSize={35}
              maxSize={80}
            >
              <Suspense fallback={<AppLoadingPage />}>
                {props.settings}
              </Suspense>
            </ResizablePanelWithMemory>
            <ResizableHandle
              withHandle
              className="mr-3 ml-3 after:w-6 data-[panel-group-direction=vertical]:after:h-6"
            />
            <ResizablePanelWithMemory
              id="generation-results-column"
              className="flex flex-col gap-y-2"
              minSize={20}
              maxSize={70}
            >
              <Suspense fallback={<AppLoadingPage />}>
                {isMainPreview ? (
                  props.main
                ) : (
                  <>
                    {props.asideHeader}
                    {props.aside}
                  </>
                )}
              </Suspense>
            </ResizablePanelWithMemory>
          </ResizablePanelGroup>
        </main>
        {props.footer}
      </div>
    )
  }

  return (
    <div className="flex flex-col space-y-2 md:h-[calc(100vh-72px)]">
      <GenerationAnnouncementBanner />
      <MemberThanksBanner />
      <PlanEndingNotice variant="banner" />
      <NewMemberGuide />
      <main className="flex h-full flex-col gap-4 overflow-hidden md:flex-row">
        <ResizablePanelGroup defaultValue={1} direction="horizontal">
          <ResizablePanelWithMemory
            id="generation-header-menu"
            className="flex flex-col"
          >
            <Suspense fallback={<AppLoadingPage />}>{props.menu}</Suspense>
          </ResizablePanelWithMemory>
          <ResizableHandle
            withHandle
            className="mr-4 ml-4 after:w-6 data-[panel-group-direction=vertical]:after:h-6"
          />
          <ResizablePanelWithMemory
            id="generation-header-main"
            className="flex flex-col"
          >
            <Suspense fallback={<AppLoadingPage />}>{props.main}</Suspense>
          </ResizablePanelWithMemory>
          <ResizableHandle
            withHandle
            className="mr-4 ml-4 after:w-6 data-[panel-group-direction=vertical]:after:h-6"
          />
          <ResizablePanelWithMemory
            id="generation-aside-header-aside"
            className="flex flex-col gap-y-2 lg:min-w-80 xl:min-w-80"
          >
            <Suspense fallback={<AppLoadingPage />}>
              {props.asideHeader}
              {props.aside}
            </Suspense>
          </ResizablePanelWithMemory>
        </ResizablePanelGroup>
      </main>
      {props.footer}
    </div>
  )
}
